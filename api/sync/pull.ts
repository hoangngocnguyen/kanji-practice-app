import type { VercelRequest, VercelResponse } from '@vercel/node';
import { ensureUserProfile, requireAuth } from '../_lib/auth.js';
import { formatSafeServerError } from '../_lib/errorFormatter.js';
import {
  computeServerDeckHash,
  dbCardRowToKanjiItem,
  dbDeckRowToFolder,
  dbRowToVocabCard,
  dbRowToVocabFolder,
  fetchActiveExamplesByCard,
  isMissingVocabTableError,
} from '../_lib/hash.js';
import { enforceRateLimit, guardApiOriginAndOptions } from '../_lib/security.js';

export default async function handler(req: VercelRequest | any, res: VercelResponse | any) {
  if (guardApiOriginAndOptions(req, res) === 'handled') {
    return;
  }

  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Chỉ chấp nhận phương thức GET.' });
  }

  if (
    !enforceRateLimit(req, res, {
      bucket: 'sync:pull',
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

    const [
      { data: deckRows, error: deckErr },
      { data: cardRows, error: cardErr },
      examplesByCard,
      vocabFolderRes,
      vocabCardRes,
    ] = await Promise.all([
      supabaseAdmin
        .from('flashcard_decks')
        .select('*')
        .eq('user_id', user.id)
        .is('deleted_at', null)
        .order('sort_order', { ascending: true }),
      supabaseAdmin
        .from('flashcards')
        .select('*')
        .eq('user_id', user.id)
        .is('deleted_at', null)
        .order('created_at', { ascending: true }),
      fetchActiveExamplesByCard(supabaseAdmin, user.id),
      supabaseAdmin
        .from('vocab_folders')
        .select('*')
        .eq('user_id', user.id)
        .is('deleted_at', null)
        .order('sort_order', { ascending: true }),
      supabaseAdmin
        .from('vocab_cards')
        .select('*')
        .eq('user_id', user.id)
        .is('deleted_at', null)
        .order('created_at', { ascending: true }),
    ]);

    if (deckErr) throw deckErr;
    if (cardErr) throw cardErr;
    if (vocabFolderRes.error && !isMissingVocabTableError(vocabFolderRes.error)) {
      throw vocabFolderRes.error;
    }
    if (vocabCardRes.error && !isMissingVocabTableError(vocabCardRes.error)) {
      throw vocabCardRes.error;
    }

    const folders = (deckRows || []).map(dbDeckRowToFolder);
    const items = (cardRows || []).map((row: any) =>
      dbCardRowToKanjiItem(row, examplesByCard.get(row.id))
    );
    const vocabFolders = vocabFolderRes.error
      ? []
      : (vocabFolderRes.data || []).map(dbRowToVocabFolder);
    const vocabCards = vocabCardRes.error
      ? []
      : (vocabCardRes.data || []).map(dbRowToVocabCard);

    const dataHash = computeServerDeckHash(folders, items, vocabFolders, vocabCards);

    return res.status(200).json({
      syncVersion: Number(profile.sync_version || 0),
      syncedAt: profile.last_sync_at
        ? new Date(profile.last_sync_at).getTime()
        : Date.now(),
      dataHash,
      folders,
      items,
      vocabFolders,
      vocabCards,
    });
  } catch (err: any) {
    console.error('Lỗi /api/sync/pull:', err);
    return res.status(500).json({
      error: formatSafeServerError(err, 'Không thể tải dữ liệu từ Cloud lúc này.'),
    });
  }
}
