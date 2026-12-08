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
  folderToDbRow,
  isMissingVocabTableError,
  kanjiItemToDbRow,
  MISSING_VOCAB_TABLES_USER_ERROR,
  SyncFolder,
  SyncKanjiItem,
  SyncVocabCard,
  SyncVocabFolder,
  syncFlashcardExamplesToDb,
  vocabCardToDbRow,
  vocabFolderToDbRow,
} from '../_lib/hash.js';
import { enforceRateLimit, guardApiOriginAndOptions } from '../_lib/security.js';

function extractTombstoneIds(list: any): string[] {
  return (Array.isArray(list) ? list : [])
    .map((entry: any) => (typeof entry === 'string' ? entry : entry?.id))
    .filter((id): id is string => typeof id === 'string' && id.trim().length > 0);
}

export default async function handler(req: VercelRequest | any, res: VercelResponse | any) {
  if (guardApiOriginAndOptions(req, res) === 'handled') {
    return;
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Chỉ chấp nhận phương thức POST.' });
  }

  if (
    !enforceRateLimit(req, res, {
      bucket: 'sync:merge',
      max: 25,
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
    const currentServerVersion = Number(profile.sync_version || 0);

    const {
      baseVersion = 0,
      folders = [],
      items = [],
      deletedFolderIds = [],
      deletedItemIds = [],
      vocabFolders = [],
      vocabCards = [],
      deletedVocabFolderIds = [],
      deletedVocabCardIds = [],
    } = req.body || {};

    if (
      !Array.isArray(folders) ||
      !Array.isArray(items) ||
      !Array.isArray(vocabFolders) ||
      !Array.isArray(vocabCards)
    ) {
      return res.status(400).json({ error: 'Dữ liệu đồng bộ không hợp lệ.' });
    }

    if (
      folders.length > 500 ||
      vocabFolders.length > 500 ||
      items.length > 10000 ||
      vocabCards.length > 10000
    ) {
      return res.status(413).json({
        error: 'Số lượng thẻ hoặc thư mục đồng bộ vượt quá giới hạn an toàn cho phép.',
      });
    }

    // Race-condition / optimistic lock guard
    if (currentServerVersion > 0 && Number(baseVersion || 0) !== currentServerVersion) {
      return res.status(409).json({
        error: 'Phát hiện dữ liệu trên Cloud vừa được cập nhật từ thiết bị khác.',
        code: 'SYNC_CONFLICT',
        serverVersion: currentServerVersion,
      });
    }

    const nowIso = new Date().toISOString();
    const nextVersion = currentServerVersion + 1;

    // 1. Apply tombstones for deleted Kanji folders & cards
    const deletedFolderIdList = extractTombstoneIds(deletedFolderIds);
    const deletedItemIdList = extractTombstoneIds(deletedItemIds);

    if (deletedFolderIdList.length > 0) {
      await supabaseAdmin
        .from('flashcards')
        .update({
          deleted_at: nowIso,
          updated_at: nowIso,
          sync_version: nextVersion,
        })
        .eq('user_id', user.id)
        .in('deck_id', deletedFolderIdList);

      await supabaseAdmin
        .from('flashcard_decks')
        .update({
          deleted_at: nowIso,
          updated_at: nowIso,
          sync_version: nextVersion,
        })
        .eq('user_id', user.id)
        .in('id', deletedFolderIdList);
    }

    if (deletedItemIdList.length > 0) {
      await supabaseAdmin
        .from('flashcards')
        .update({
          deleted_at: nowIso,
          updated_at: nowIso,
          sync_version: nextVersion,
        })
        .eq('user_id', user.id)
        .in('id', deletedItemIdList);
    }

    // 2. Sanitize and upsert incoming active Kanji folders & cards
    const incomingFolders: SyncFolder[] = folders;
    const validFolderIds = new Set(incomingFolders.map((f) => f.id));

    const sanitizedFolders = incomingFolders.map((f) => ({
      ...f,
      parentId:
        f.parentId && f.parentId !== f.id && validFolderIds.has(f.parentId)
          ? f.parentId
          : null,
    }));

    if (sanitizedFolders.length > 0) {
      const deckRows = sanitizedFolders.map((f) =>
        folderToDbRow(f, user.id, nextVersion, nowIso)
      );
      const { error: upsertDeckErr } = await supabaseAdmin
        .from('flashcard_decks')
        .upsert(deckRows, { onConflict: 'user_id,id' });
      if (upsertDeckErr) throw upsertDeckErr;
    }

    const sanitizedItems: SyncKanjiItem[] = (items as SyncKanjiItem[]).filter((it) =>
      validFolderIds.has(it.folderId)
    );

    if (sanitizedItems.length > 0) {
      const cardRows = sanitizedItems.map((it) =>
        kanjiItemToDbRow(it, user.id, nextVersion, nowIso)
      );
      const chunkSize = 200;
      for (let i = 0; i < cardRows.length; i += chunkSize) {
        const { error: upsertCardErr } = await supabaseAdmin
          .from('flashcards')
          .upsert(cardRows.slice(i, i + chunkSize), { onConflict: 'user_id,id' });
        if (upsertCardErr) throw upsertCardErr;
      }
    }

    // 3. Apply tombstones & upserts for Vocab folders & cards
    const deletedVocabFolderIdList = extractTombstoneIds(deletedVocabFolderIds);
    const deletedVocabCardIdList = extractTombstoneIds(deletedVocabCardIds);

    const incomingVocabFolders: SyncVocabFolder[] = vocabFolders;
    const validVocabFolderIds = new Set(incomingVocabFolders.map((f) => f.id));
    const sanitizedVocabFolders: SyncVocabFolder[] = incomingVocabFolders.map((f) => ({
      ...f,
      parentId:
        f.parentId && f.parentId !== f.id && validVocabFolderIds.has(f.parentId)
          ? f.parentId
          : null,
      linkedKanjiFolderId: f.linkedKanjiFolderId || null,
    }));
    const sanitizedVocabCards: SyncVocabCard[] = (vocabCards as SyncVocabCard[]).filter(
      (c) =>
        validVocabFolderIds.has(c.folderId) &&
        String(c.word || '').trim() &&
        String(c.meaning || '').trim()
    );

    if (deletedVocabFolderIdList.length > 0) {
      const { error: delVCardsByFolderErr } = await supabaseAdmin
        .from('vocab_cards')
        .update({
          deleted_at: nowIso,
          updated_at: nowIso,
          sync_version: nextVersion,
        })
        .eq('user_id', user.id)
        .in('folder_id', deletedVocabFolderIdList);
      if (delVCardsByFolderErr && !isMissingVocabTableError(delVCardsByFolderErr)) {
        throw delVCardsByFolderErr;
      }
      if (delVCardsByFolderErr && isMissingVocabTableError(delVCardsByFolderErr)) {
        return res.status(503).json({ error: MISSING_VOCAB_TABLES_USER_ERROR });
      }

      const { error: delVFoldersErr } = await supabaseAdmin
        .from('vocab_folders')
        .update({
          deleted_at: nowIso,
          updated_at: nowIso,
          sync_version: nextVersion,
        })
        .eq('user_id', user.id)
        .in('id', deletedVocabFolderIdList);
      if (delVFoldersErr) {
        if (isMissingVocabTableError(delVFoldersErr)) {
          return res.status(503).json({ error: MISSING_VOCAB_TABLES_USER_ERROR });
        }
        throw delVFoldersErr;
      }
    }

    if (deletedVocabCardIdList.length > 0) {
      const { error: delVCardsErr } = await supabaseAdmin
        .from('vocab_cards')
        .update({
          deleted_at: nowIso,
          updated_at: nowIso,
          sync_version: nextVersion,
        })
        .eq('user_id', user.id)
        .in('id', deletedVocabCardIdList);
      if (delVCardsErr) {
        if (isMissingVocabTableError(delVCardsErr)) {
          return res.status(503).json({ error: MISSING_VOCAB_TABLES_USER_ERROR });
        }
        throw delVCardsErr;
      }
    }

    if (sanitizedVocabFolders.length > 0) {
      const vFolderRows = sanitizedVocabFolders.map((f) =>
        vocabFolderToDbRow(f, user.id, nextVersion, nowIso)
      );
      const { error: upsertVFolderErr } = await supabaseAdmin
        .from('vocab_folders')
        .upsert(vFolderRows, { onConflict: 'user_id,id' });
      if (upsertVFolderErr) {
        if (isMissingVocabTableError(upsertVFolderErr)) {
          return res.status(503).json({ error: MISSING_VOCAB_TABLES_USER_ERROR });
        }
        throw upsertVFolderErr;
      }
    }

    if (sanitizedVocabCards.length > 0) {
      const vCardRows = sanitizedVocabCards.map((c) =>
        vocabCardToDbRow(c, user.id, nextVersion, nowIso)
      );
      const chunkSize = 200;
      for (let i = 0; i < vCardRows.length; i += chunkSize) {
        const { error: upsertVCardErr } = await supabaseAdmin
          .from('vocab_cards')
          .upsert(vCardRows.slice(i, i + chunkSize), { onConflict: 'user_id,id' });
        if (upsertVCardErr) {
          if (isMissingVocabTableError(upsertVCardErr)) {
            return res.status(503).json({ error: MISSING_VOCAB_TABLES_USER_ERROR });
          }
          throw upsertVCardErr;
        }
      }
    }

    // 4. Read all surviving active records across both Kanji & Vocab
    const [
      { data: finalDeckRows, error: fDeckErr },
      { data: finalCardRows, error: fCardErr },
      finalVFolderRes,
      finalVCardRes,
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

    if (fDeckErr) throw fDeckErr;
    if (fCardErr) throw fCardErr;
    if (finalVFolderRes.error && !isMissingVocabTableError(finalVFolderRes.error)) {
      throw finalVFolderRes.error;
    }
    if (finalVCardRes.error && !isMissingVocabTableError(finalVCardRes.error)) {
      throw finalVCardRes.error;
    }

    // Sync flashcard_examples against surviving active Kanji items
    const activeItemById = new Map<string, SyncKanjiItem>();
    for (const row of finalCardRows || []) {
      const incomingMatch = sanitizedItems.find((s) => s.id === row.id);
      if (incomingMatch) {
        activeItemById.set(row.id, incomingMatch);
      } else {
        activeItemById.set(row.id, dbCardRowToKanjiItem(row));
      }
    }

    await syncFlashcardExamplesToDb(
      supabaseAdmin,
      user.id,
      Array.from(activeItemById.values()),
      nextVersion,
      nowIso
    );

    const examplesByCard = await fetchActiveExamplesByCard(supabaseAdmin, user.id);

    const canonicalFolders = (finalDeckRows || []).map(dbDeckRowToFolder);
    const canonicalItems = (finalCardRows || []).map((row: any) =>
      dbCardRowToKanjiItem(row, examplesByCard.get(row.id))
    );
    const canonicalVocabFolders = finalVFolderRes.error
      ? []
      : (finalVFolderRes.data || []).map(dbRowToVocabFolder);
    const canonicalVocabCards = finalVCardRes.error
      ? []
      : (finalVCardRes.data || []).map(dbRowToVocabCard);

    const dataHash = computeServerDeckHash(
      canonicalFolders,
      canonicalItems,
      canonicalVocabFolders,
      canonicalVocabCards
    );

    const { error: profileErr } = await supabaseAdmin
      .from('profiles')
      .update({
        sync_version: nextVersion,
        data_hash: dataHash,
        last_sync_at: nowIso,
        updated_at: nowIso,
      })
      .eq('id', user.id);

    if (profileErr) throw profileErr;

    return res.status(200).json({
      ok: true,
      syncVersion: nextVersion,
      syncedAt: new Date(nowIso).getTime(),
      dataHash,
      folders: canonicalFolders,
      items: canonicalItems,
      vocabFolders: canonicalVocabFolders,
      vocabCards: canonicalVocabCards,
    });
  } catch (err: any) {
    console.error('Lỗi /api/sync/merge:', err);
    return res.status(500).json({
      error: formatSafeServerError(err, 'Không thể gộp dữ liệu lên Cloud lúc này.'),
    });
  }
}
