import type { VercelRequest, VercelResponse } from '@vercel/node';
import { ensureUserProfile, optionalAuth, requireAuth } from './_lib/auth.js';
import { formatSafeServerError } from './_lib/errorFormatter.js';
import { isServerSupabaseConfigured } from './_lib/supabaseAdmin.js';
import { enforceRateLimit, guardApiOriginAndOptions } from './_lib/security.js';

const KANJI_CHAR_REGEX = /^[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]$/;
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isTableMissingError(err: any): boolean {
  const code = String(err?.code || '');
  const msg = String(err?.message || '').toLowerCase();
  return (
    code === '42P01' ||
    code === 'PGRST205' ||
    code === '42501' ||
    msg.includes('does not exist') ||
    msg.includes('could not find the table') ||
    msg.includes('permission denied')
  );
}

function sanitizePlainText(raw: unknown, maxLen = 400): string {
  if (typeof raw !== 'string') return '';
  return raw
    .replace(/[<>]/g, '')
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

interface MnemonicRow {
  id: string;
  kanji: string;
  story: string;
  source: 'static' | 'ai' | 'community';
  author_id: string | null;
  author_name: string;
  votes_count: number;
  is_featured: boolean;
  created_at: string;
  updated_at: string;
}

function formatMnemonicDto(row: MnemonicRow, votedIds: Set<string>, viewerId?: string | null) {
  return {
    id: row.id,
    kanji: row.kanji,
    story: row.story,
    source: row.source,
    authorId: row.author_id,
    authorName: row.author_name || 'Cộng đồng',
    votesCount: Number(row.votes_count || 0),
    isFeatured: Boolean(row.is_featured),
    viewerVoted: votedIds.has(row.id),
    isMine: Boolean(viewerId && row.author_id && row.author_id === viewerId),
    createdAt: row.created_at,
  };
}

export default async function handler(req: VercelRequest | any, res: VercelResponse | any) {
  if (guardApiOriginAndOptions(req, res) === 'handled') {
    return;
  }

  try {
    if (req.method === 'GET') {
      if (
        !enforceRateLimit(req, res, {
          bucket: 'mnemonics:get',
          max: 60,
          windowMs: 60 * 1000,
        })
      ) {
        return;
      }
      const kanji = typeof req.query?.kanji === 'string' ? req.query.kanji.trim() : '';
      if (!KANJI_CHAR_REGEX.test(kanji)) {
        return res.status(400).json({ error: 'Chữ Kanji không hợp lệ.' });
      }

      if (!isServerSupabaseConfigured()) {
        return res.status(200).json({
          kanji,
          cloudAvailable: false,
          communityStories: [],
          personalStory: null,
        });
      }

      const auth = await optionalAuth(req, res);
      if (!auth) return;

      const { user, supabaseAdmin } = auth;

      const { data: rows, error: listError } = await supabaseAdmin
        .from('kanji_mnemonics')
        .select('*')
        .eq('kanji', kanji)
        .order('votes_count', { ascending: false })
        .order('is_featured', { ascending: false })
        .order('created_at', { ascending: false })
        .limit(30);

      if (listError) {
        if (isTableMissingError(listError)) {
          return res.status(200).json({
            kanji,
            cloudAvailable: false,
            communityStories: [],
            personalStory: null,
          });
        }
        throw listError;
      }

      const typedRows = (rows || []) as MnemonicRow[];
      const votedIds = new Set<string>();
      let personalStory: string | null = null;

      if (user) {
        if (typedRows.length > 0) {
          const { data: votes } = await supabaseAdmin
            .from('kanji_mnemonic_votes')
            .select('mnemonic_id')
            .eq('user_id', user.id)
            .in(
              'mnemonic_id',
              typedRows.map((r) => r.id)
            );
          for (const v of votes || []) {
            if (v?.mnemonic_id) votedIds.add(String(v.mnemonic_id));
          }
        }

        const { data: personalRow, error: personalErr } = await supabaseAdmin
          .from('user_kanji_mnemonics')
          .select('story')
          .eq('user_id', user.id)
          .eq('kanji', kanji)
          .maybeSingle();

        if (!personalErr && personalRow?.story) {
          personalStory = personalRow.story;
        }
      }

      return res.status(200).json({
        kanji,
        cloudAvailable: true,
        communityStories: typedRows.map((row) => formatMnemonicDto(row, votedIds, user?.id)),
        personalStory,
      });
    }

    if (req.method === 'POST') {
      if (
        !enforceRateLimit(req, res, {
          bucket: 'mnemonics:post',
          max: 25,
          windowMs: 60 * 1000,
        })
      ) {
        return;
      }
      const action = typeof req.body?.action === 'string' ? req.body.action.trim() : '';

      // 1. SAVE OR RESET PERSONAL MNEMONIC (Authenticated)
      if (action === 'save_personal') {
        const auth = await requireAuth(req, res);
        if (!auth) return;

        const kanji = typeof req.body?.kanji === 'string' ? req.body.kanji.trim() : '';
        if (!KANJI_CHAR_REGEX.test(kanji)) {
          return res.status(400).json({ error: 'Chữ Kanji không hợp lệ.' });
        }

        const reset = Boolean(req.body?.reset);
        if (reset) {
          const { error: delErr } = await auth.supabaseAdmin
            .from('user_kanji_mnemonics')
            .delete()
            .eq('user_id', auth.user.id)
            .eq('kanji', kanji);

          if (delErr && !isTableMissingError(delErr)) {
            throw delErr;
          }
          return res.status(200).json({ ok: true, personalStory: null, cloudSaved: !delErr });
        }

        const story = sanitizePlainText(req.body?.story, 400);
        if (story.length < 5) {
          return res.status(400).json({ error: 'Mẹo nhớ cần có ít nhất 5 ký tự.' });
        }

        const { error: upsertErr } = await auth.supabaseAdmin
          .from('user_kanji_mnemonics')
          .upsert(
            {
              user_id: auth.user.id,
              kanji,
              story,
              updated_at: new Date().toISOString(),
            },
            { onConflict: 'user_id,kanji' }
          );

        if (upsertErr) {
          if (isTableMissingError(upsertErr)) {
            return res.status(200).json({
              ok: true,
              personalStory: story,
              cloudSaved: false,
              notice: 'Đã lưu trên thiết bị (bảng Cloud chưa được khởi tạo).',
            });
          }
          throw upsertErr;
        }

        return res.status(200).json({ ok: true, personalStory: story, cloudSaved: true });
      }

      // 2. PUBLISH / SHARE TO COMMUNITY (Authenticated)
      if (action === 'share_community') {
        const auth = await requireAuth(req, res);
        if (!auth) return;

        const kanji = typeof req.body?.kanji === 'string' ? req.body.kanji.trim() : '';
        if (!KANJI_CHAR_REGEX.test(kanji)) {
          return res.status(400).json({ error: 'Chữ Kanji không hợp lệ.' });
        }

        const story = sanitizePlainText(req.body?.story, 400);
        if (story.length < 10) {
          return res.status(400).json({
            error: 'Câu chuyện chia sẻ cộng đồng cần dài tối thiểu 10 ký tự để người khác dễ hiểu.',
          });
        }

        const profile = await ensureUserProfile(auth.supabaseAdmin, auth.user);
        const authorName = sanitizePlainText(profile.display_name || 'Người học Kanji', 60);

        const { data: existingDup, error: dupErr } = await auth.supabaseAdmin
          .from('kanji_mnemonics')
          .select('*')
          .eq('kanji', kanji)
          .eq('author_id', auth.user.id)
          .eq('story', story)
          .maybeSingle();

        if (dupErr) {
          if (isTableMissingError(dupErr)) {
            return res.status(503).json({
              error: 'Kho cộng đồng chưa được khởi tạo trên máy chủ. Vui lòng thử lại sau.',
            });
          }
          throw dupErr;
        }

        if (existingDup) {
          return res.status(200).json({
            ok: true,
            duplicate: true,
            mnemonic: formatMnemonicDto(existingDup as MnemonicRow, new Set([existingDup.id]), auth.user.id),
          });
        }

        const { data: inserted, error: insertErr } = await auth.supabaseAdmin
          .from('kanji_mnemonics')
          .insert({
            kanji,
            story,
            source: 'community',
            author_id: auth.user.id,
            author_name: authorName,
            votes_count: 1,
            is_featured: false,
          })
          .select('*')
          .single();

        if (insertErr) {
          throw insertErr;
        }

        await auth.supabaseAdmin
          .from('kanji_mnemonic_votes')
          .upsert(
            {
              mnemonic_id: inserted.id,
              user_id: auth.user.id,
            },
            { onConflict: 'mnemonic_id,user_id' }
          );

        return res.status(201).json({
          ok: true,
          mnemonic: formatMnemonicDto(inserted as MnemonicRow, new Set([inserted.id]), auth.user.id),
        });
      }

      // 3. TOGGLE COMMUNITY UPVOTE (Authenticated)
      if (action === 'vote') {
        const auth = await requireAuth(req, res);
        if (!auth) return;

        const mnemonicId = typeof req.body?.mnemonicId === 'string' ? req.body.mnemonicId.trim() : '';
        if (!UUID_REGEX.test(mnemonicId)) {
          return res.status(400).json({ error: 'Yêu cầu bình chọn không hợp lệ.' });
        }

        const { data: existingVote, error: checkErr } = await auth.supabaseAdmin
          .from('kanji_mnemonic_votes')
          .select('mnemonic_id')
          .eq('mnemonic_id', mnemonicId)
          .eq('user_id', auth.user.id)
          .maybeSingle();

        if (checkErr) {
          if (isTableMissingError(checkErr)) {
            return res.status(503).json({
              error: 'Hệ thống bình chọn hiện chưa sẵn sàng. Vui lòng thử lại sau.',
            });
          }
          throw checkErr;
        }

        let voted = false;
        if (existingVote) {
          const { error: delVoteErr } = await auth.supabaseAdmin
            .from('kanji_mnemonic_votes')
            .delete()
            .eq('mnemonic_id', mnemonicId)
            .eq('user_id', auth.user.id);
          if (delVoteErr) throw delVoteErr;
          voted = false;
        } else {
          const { error: insVoteErr } = await auth.supabaseAdmin
            .from('kanji_mnemonic_votes')
            .insert({
              mnemonic_id: mnemonicId,
              user_id: auth.user.id,
            });
          if (insVoteErr) throw insVoteErr;
          voted = true;
        }

        const { count } = await auth.supabaseAdmin
          .from('kanji_mnemonic_votes')
          .select('user_id', { count: 'exact', head: true })
          .eq('mnemonic_id', mnemonicId);

        const nextCount = Math.max(0, Number(count || 0));
        await auth.supabaseAdmin
          .from('kanji_mnemonics')
          .update({ votes_count: nextCount, updated_at: new Date().toISOString() })
          .eq('id', mnemonicId);

        return res.status(200).json({
          ok: true,
          mnemonicId,
          voted,
          votesCount: nextCount,
        });
      }

      return res.status(400).json({ error: 'Hành động không được hỗ trợ.' });
    }

    return res.status(405).json({ error: 'Phương thức không được hỗ trợ.' });
  } catch (err: unknown) {
    console.error('Lỗi /api/mnemonics:', err);
    return res.status(500).json({
      error: formatSafeServerError(err, 'Không thể xử lý mẹo nhớ lúc này. Vui lòng thử lại sau.'),
    });
  }
}
