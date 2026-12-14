import type { VercelRequest, VercelResponse } from '@vercel/node';
import { ensureUserProfile, requireAuth } from '../_lib/auth.js';
import { formatSafeServerError } from '../_lib/errorFormatter.js';
import { isMissingVocabTableError } from '../_lib/hash.js';
import { enforceRateLimit, guardApiOriginAndOptions } from '../_lib/security.js';

export type SyncCheckDecision = 'up_to_date' | 'auto_push' | 'auto_pull' | 'conflict';

export default async function handler(req: VercelRequest | any, res: VercelResponse | any) {
  if (guardApiOriginAndOptions(req, res) === 'handled') {
    return;
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Chỉ chấp nhận phương thức POST.' });
  }

  if (
    !enforceRateLimit(req, res, {
      bucket: 'sync:check',
      max: 60,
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

    const {
      lastSyncedVersion = 0,
      lastSyncedUserId = null,
      localHasChanges = false,
      localDataHash = '',
      localStats = {},
    } = req.body || {};

    const [
      { data: activeDecks, error: deckErr },
      { data: activeCards, error: cardErr },
      vocabFolderRes,
      vocabCardRes,
    ] = await Promise.all([
      supabaseAdmin
        .from('flashcard_decks')
        .select('id, updated_at')
        .eq('user_id', user.id)
        .is('deleted_at', null),
      supabaseAdmin
        .from('flashcards')
        .select('id, compound_words, updated_at')
        .eq('user_id', user.id)
        .is('deleted_at', null),
      supabaseAdmin
        .from('vocab_folders')
        .select('id, updated_at')
        .eq('user_id', user.id)
        .is('deleted_at', null),
      supabaseAdmin
        .from('vocab_cards')
        .select('id, updated_at')
        .eq('user_id', user.id)
        .is('deleted_at', null),
    ]);

    if (deckErr) throw deckErr;
    if (cardErr) throw cardErr;
    if (vocabFolderRes.error && !isMissingVocabTableError(vocabFolderRes.error)) {
      throw vocabFolderRes.error;
    }
    if (vocabCardRes.error && !isMissingVocabTableError(vocabCardRes.error)) {
      throw vocabCardRes.error;
    }

    const deckCount = activeDecks?.length || 0;
    const cardCount = activeCards?.length || 0;
    const compoundCount = (activeCards || []).reduce((sum, row: any) => {
      return sum + (Array.isArray(row.compound_words) ? row.compound_words.length : 0);
    }, 0);
    const vocabDeckCount = vocabFolderRes.error ? 0 : vocabFolderRes.data?.length || 0;
    const vocabCardCount = vocabCardRes.error ? 0 : vocabCardRes.data?.length || 0;

    const serverVersion = Number(profile.sync_version || 0);
    const serverHash = profile.data_hash || '';
    const serverChanged = serverVersion !== Number(lastSyncedVersion || 0);

    const hasUserModifiedLocalData = Boolean(localStats?.hasUserModifiedData);
    const isUntouchedStarter = Boolean(localStats?.isUntouchedStarter);
    const localDeckCount = Number(localStats?.deckCount || 0);
    const localCardCount = Number(localStats?.cardCount || 0);
    const localVocabDeckCount = Number(localStats?.vocabDeckCount || 0);
    const localVocabCardCount = Number(localStats?.vocabCardCount || 0);
    const hasPendingDeletions =
      Number(localStats?.deletedDeckCount || 0) > 0 ||
      Number(localStats?.deletedCardCount || 0) > 0 ||
      Number(localStats?.deletedVocabDeckCount || 0) > 0 ||
      Number(localStats?.deletedVocabCardCount || 0) > 0;

    const cloudHasCards =
      deckCount > 0 || cardCount > 0 || vocabDeckCount > 0 || vocabCardCount > 0;
    const cloudBrandNew = serverVersion === 0 && !cloudHasCards;

    const localIsEmpty =
      localDeckCount === 0 &&
      localCardCount === 0 &&
      localVocabDeckCount === 0 &&
      localVocabCardCount === 0;
    const localCanAutoPull =
      localIsEmpty ||
      (isUntouchedStarter && !hasUserModifiedLocalData && !hasPendingDeletions);
    const localHasRealData = !localIsEmpty && !localCanAutoPull;

    const effectiveLocalChanges = Boolean(localHasChanges) || hasPendingDeletions;
    const sameHash = Boolean(localDataHash && serverHash && localDataHash === serverHash);
    const accountMismatch = Boolean(
      lastSyncedUserId && lastSyncedUserId !== user.id && localHasRealData
    );

    const isLegacyVocabUpgrade =
      serverVersion > 0 &&
      !serverChanged &&
      !accountMismatch &&
      vocabDeckCount === 0 &&
      vocabCardCount === 0 &&
      (localVocabDeckCount > 0 || localVocabCardCount > 0);

    let decision: SyncCheckDecision = 'up_to_date';
    let reason = 'Dữ liệu Kanji và Từ vựng trên máy và Cloud hoàn toàn giống nhau.';

    if (sameHash && !hasPendingDeletions) {
      decision = 'up_to_date';
      reason = 'Dữ liệu đã được đồng bộ mới nhất.';
    } else if (cloudBrandNew) {
      if (!localIsEmpty) {
        decision = 'auto_push';
        reason =
          'Cloud chưa có dữ liệu nào, tự động sao lưu toàn bộ bộ thẻ Kanji và Từ vựng từ máy lên Cloud.';
      } else {
        decision = 'up_to_date';
        reason = 'Cả thiết bị này và Cloud đều chưa có dữ liệu.';
      }
    } else if (accountMismatch) {
      if (localCanAutoPull && cloudHasCards) {
        decision = 'auto_pull';
        reason = 'Thiết bị chưa có bộ thẻ cá nhân, tự động tải dữ liệu từ tài khoản Cloud.';
      } else {
        decision = 'conflict';
        reason = 'Tài khoản vừa đăng nhập khác với phiên đồng bộ trước đó trên thiết bị này.';
      }
    } else if (Number(lastSyncedVersion || 0) === 0) {
      if (localIsEmpty) {
        if (cloudHasCards) {
          decision = 'auto_pull';
          reason = 'Thiết bị mới chưa có thẻ nào, tự động tải dữ liệu từ Cloud.';
        } else {
          decision = 'up_to_date';
          reason = 'Thiết bị và Cloud hiện đều chưa có thẻ.';
        }
      } else if (localCanAutoPull && cloudHasCards) {
        decision = 'auto_pull';
        reason = 'Thiết bị chỉ có bộ dữ liệu mẫu khởi tạo, tự động tải bộ thẻ của bạn từ Cloud.';
      } else if (!cloudHasCards && localHasRealData) {
        decision = 'conflict';
        reason =
          'Cloud đang trống (0 thẻ) từ lần đồng bộ trước trong khi máy này đang có bộ thẻ riêng. Hãy chọn Tải lên Cloud hoặc Tải về máy.';
      } else {
        decision = 'conflict';
        reason =
          'Cả thiết bị này và Cloud đều đang có dữ liệu riêng chưa ghép đôi. Hãy kiểm tra khác biệt và chọn chiều đồng bộ.';
      }
    } else if (effectiveLocalChanges && serverChanged) {
      decision = 'conflict';
      reason = 'Cả máy này và Cloud đều có thay đổi kể từ lần đồng bộ gần nhất.';
    } else if (!effectiveLocalChanges && serverChanged) {
      decision = 'auto_pull';
      reason = 'Cloud có bản cập nhật mới hơn từ thiết bị khác.';
    } else if ((effectiveLocalChanges || isLegacyVocabUpgrade) && !serverChanged) {
      decision = 'auto_push';
      reason = 'Thiết bị này có thay đổi mới, sẵn sàng tải lên Cloud.';
    } else if (!sameHash && (localHasRealData || cloudHasCards)) {
      decision = 'conflict';
      reason =
        'Phát hiện chênh lệch dữ liệu giữa máy và Cloud. Vui lòng xem chi tiết và chọn chiều đồng bộ.';
    }

    return res.status(200).json({
      decision,
      reason,
      serverSummary: {
        syncVersion: serverVersion,
        dataHash: serverHash,
        lastSyncAt: profile.last_sync_at,
        deckCount,
        cardCount,
        compoundCount,
        vocabDeckCount,
        vocabCardCount,
      },
    });
  } catch (err: any) {
    console.error('Lỗi /api/sync/check:', err);
    return res.status(500).json({
      error: formatSafeServerError(err, 'Không thể kiểm tra trạng thái đồng bộ lúc này.'),
    });
  }
}
