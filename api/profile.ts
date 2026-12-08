import type { VercelRequest, VercelResponse } from '@vercel/node';
import {
  ensureUserProfile,
  requireAuth,
  resolveUserIdentity,
  sanitizeHttpAvatarUrl,
} from './_lib/auth.js';
import { formatSafeServerError } from './_lib/errorFormatter.js';
import { enforceRateLimit, guardApiOriginAndOptions } from './_lib/security.js';

function sanitizeSrsConfig(raw: unknown): Record<string, number> | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const clamp = (val: unknown, min: number, max: number, fallback: number, isFloat = false) => {
    const n = Number(val);
    if (!Number.isFinite(n)) return fallback;
    const clamped = Math.max(min, Math.min(max, n));
    return isFloat ? Math.round(clamped * 100) / 100 : Math.floor(clamped);
  };
  return {
    hardMinutes: clamp(obj.hardMinutes, 1, 1440, 10),
    goodDays: clamp(obj.goodDays, 1, 30, 1),
    easyDays: clamp(obj.easyDays, 1, 60, 4),
    goodMultiplier: clamp(obj.goodMultiplier, 1.1, 5, 2.0, true),
    easyMultiplier: clamp(obj.easyMultiplier, 1.2, 6, 2.5, true),
    hardMultiplier: clamp(obj.hardMultiplier, 0.2, 1.5, 0.8, true),
    dailyNewLimit: clamp(obj.dailyNewLimit, 1, 200, 20),
    dailyReviewLimit: clamp(obj.dailyReviewLimit, 1, 1000, 100),
  };
}

export default async function handler(req: VercelRequest | any, res: VercelResponse | any) {
  if (guardApiOriginAndOptions(req, res) === 'handled') {
    return;
  }

  if (
    !enforceRateLimit(req, res, {
      bucket: 'profile:ip',
      max: 45,
      windowMs: 60 * 1000,
    })
  ) {
    return;
  }

  const auth = await requireAuth(req, res);
  if (!auth) return;

  const { user, supabaseAdmin } = auth;

  try {
    const profile = await ensureUserProfile(supabaseAdmin, user);
    const identity = resolveUserIdentity(user);

    if (req.method === 'GET') {
      const [{ count: deckCount }, { count: cardCount }] = await Promise.all([
        supabaseAdmin
          .from('flashcard_decks')
          .select('id', { count: 'exact', head: true })
          .eq('user_id', user.id)
          .is('deleted_at', null),
        supabaseAdmin
          .from('flashcards')
          .select('id', { count: 'exact', head: true })
          .eq('user_id', user.id)
          .is('deleted_at', null),
      ]);

      return res.status(200).json({
        id: profile.id,
        email: profile.email || user.email || '',
        displayName: (profile.display_name || '').trim() || identity.preferredDisplayName,
        avatarUrl: sanitizeHttpAvatarUrl(profile.avatar_url) || identity.metaAvatar,
        role: profile.role || 'user',
        createdAt: user.created_at || profile.created_at,
        syncVersion: Number(profile.sync_version || 0),
        lastSyncAt: profile.last_sync_at,
        dataHash: profile.data_hash || '',
        srsConfig: sanitizeSrsConfig(profile.srs_config),
        stats: {
          deckCount: deckCount || 0,
          cardCount: cardCount || 0,
        },
      });
    }

    if (req.method === 'PUT') {
      const rawName = req.body?.displayName;
      const hasDisplayName = rawName !== undefined;
      const sanitizedSrs =
        req.body?.srsConfig !== undefined ? sanitizeSrsConfig(req.body.srsConfig) : null;

      if (hasDisplayName && (typeof rawName !== 'string' || !rawName.trim())) {
        return res.status(400).json({ error: 'Vui lòng nhập tên hiển thị hợp lệ.' });
      }

      if (!hasDisplayName && !sanitizedSrs) {
        return res.status(400).json({ error: 'Không có dữ liệu cập nhật hợp lệ.' });
      }

      const displayName = hasDisplayName
        ? String(rawName).trim().slice(0, 60)
        : (profile.display_name || '').trim() || identity.preferredDisplayName;
      const nowIso = new Date().toISOString();

      const updatePayload: Record<string, any> = {
        updated_at: nowIso,
      };
      if (hasDisplayName) {
        updatePayload.display_name = displayName;
      }
      if (sanitizedSrs) {
        updatePayload.srs_config = sanitizedSrs;
      }

      let { data: updated, error: updateError } = await supabaseAdmin
        .from('profiles')
        .update(updatePayload)
        .eq('id', user.id)
        .select('*')
        .single();

      // Safe fallback if srs_config column has not been migrated yet
      if (
        updateError &&
        sanitizedSrs &&
        (String((updateError as any)?.code || '') === '42703' ||
          String(updateError.message || '').toLowerCase().includes('srs_config'))
      ) {
        if (!hasDisplayName) {
          return res.status(200).json({
            id: profile.id,
            email: profile.email,
            displayName,
            avatarUrl: sanitizeHttpAvatarUrl(profile.avatar_url) || identity.metaAvatar,
            createdAt: user.created_at || profile.created_at,
            updatedAt: profile.updated_at,
            syncVersion: Number(profile.sync_version || 0),
            lastSyncAt: profile.last_sync_at,
            srsConfig: sanitizedSrs,
            srsColumnPendingMigration: true,
          });
        }
        const fallbackUpdate = await supabaseAdmin
          .from('profiles')
          .update({
            display_name: displayName,
            updated_at: nowIso,
          })
          .eq('id', user.id)
          .select('*')
          .single();
        updated = fallbackUpdate.data;
        updateError = fallbackUpdate.error;
      }

      if (updateError) {
        throw updateError;
      }

      if (hasDisplayName) {
        // Mark custom_display_name so subsequent Google OAuth logins preserve user edits
        await Promise.all([
          supabaseAdmin.auth.admin.updateUserById(user.id, {
            user_metadata: {
              ...(user.user_metadata || {}),
              display_name: displayName,
              custom_display_name: true,
            },
          }),
          supabaseAdmin
            .from('public_shared_decks')
            .update({ author_name: displayName })
            .eq('owner_id', user.id),
        ]);
      }

      return res.status(200).json({
        id: updated.id,
        email: updated.email,
        displayName: updated.display_name,
        avatarUrl: sanitizeHttpAvatarUrl(updated.avatar_url) || identity.metaAvatar,
        createdAt: user.created_at || updated.created_at,
        updatedAt: updated.updated_at,
        syncVersion: Number(updated.sync_version || 0),
        lastSyncAt: updated.last_sync_at,
        srsConfig: sanitizeSrsConfig(updated.srs_config) || sanitizedSrs || null,
      });
    }

    return res.status(405).json({ error: 'Phương thức không được hỗ trợ.' });
  } catch (err: any) {
    console.error('Lỗi /api/profile:', err);
    return res.status(500).json({
      error: formatSafeServerError(err, 'Không thể xử lý thông tin tài khoản lúc này.'),
    });
  }
}
