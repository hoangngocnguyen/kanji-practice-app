import type { VercelRequest, VercelResponse } from '@vercel/node';
import { ensureUserProfile, requireAuth } from '../_lib/auth.js';
import { formatSafeServerError } from '../_lib/errorFormatter.js';
import {
  computeServerDeckHash,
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

export default async function handler(req: VercelRequest | any, res: VercelResponse | any) {
  if (guardApiOriginAndOptions(req, res) === 'handled') {
    return;
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Chỉ chấp nhận phương thức POST.' });
  }

  if (
    !enforceRateLimit(req, res, {
      bucket: 'sync:push',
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
    const nextVersion = Number(profile.sync_version || 0) + 1;
    const nowIso = new Date().toISOString();

    const {
      folders = [],
      items = [],
      vocabFolders = [],
      vocabCards = [],
    } = req.body || {};

    if (
      !Array.isArray(folders) ||
      !Array.isArray(items) ||
      !Array.isArray(vocabFolders) ||
      !Array.isArray(vocabCards)
    ) {
      return res.status(400).json({ error: 'Payload đồng bộ không hợp lệ.' });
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

    // 1. Sanitize Kanji folders & items
    const incomingFolders: SyncFolder[] = folders;
    const validFolderIds = new Set(incomingFolders.map((f) => f.id));
    const sanitizedFolders = incomingFolders.map((f) => ({
      ...f,
      parentId:
        f.parentId && f.parentId !== f.id && validFolderIds.has(f.parentId)
          ? f.parentId
          : null,
    }));

    const sanitizedItems: SyncKanjiItem[] = (items as SyncKanjiItem[]).filter((it) =>
      validFolderIds.has(it.folderId)
    );
    const incomingItemIds = new Set(sanitizedItems.map((it) => it.id));

    // 2. Sanitize Vocab folders & cards
    const incomingVocabFolders: SyncVocabFolder[] = vocabFolders;
    const validVocabFolderIds = new Set(incomingVocabFolders.map((f) => f.id));
    const sanitizedVocabFolders: SyncVocabFolder[] = incomingVocabFolders.map((f) => ({
      ...f,
      parentId:
        f.parentId && f.parentId !== f.id && validVocabFolderIds.has(f.parentId)
          ? f.parentId
          : null,
      linkedKanjiFolderId:
        f.linkedKanjiFolderId && validFolderIds.has(f.linkedKanjiFolderId)
          ? f.linkedKanjiFolderId
          : f.linkedKanjiFolderId || null,
    }));

    const sanitizedVocabCards: SyncVocabCard[] = (vocabCards as SyncVocabCard[]).filter(
      (c) =>
        validVocabFolderIds.has(c.folderId) &&
        String(c.word || '').trim() &&
        String(c.meaning || '').trim()
    );
    const incomingVocabCardIds = new Set(sanitizedVocabCards.map((c) => c.id));

    // 3. Soft-delete removed Kanji decks/cards
    const [{ data: existingDecks, error: eDeckErr }, { data: existingCards, error: eCardErr }] =
      await Promise.all([
        supabaseAdmin
          .from('flashcard_decks')
          .select('id')
          .eq('user_id', user.id)
          .is('deleted_at', null),
        supabaseAdmin
          .from('flashcards')
          .select('id')
          .eq('user_id', user.id)
          .is('deleted_at', null),
      ]);

    if (eDeckErr) throw eDeckErr;
    if (eCardErr) throw eCardErr;

    const removedCardIds = (existingCards || [])
      .map((c: any) => c.id as string)
      .filter((id) => !incomingItemIds.has(id));

    const removedDeckIds = (existingDecks || [])
      .map((d: any) => d.id as string)
      .filter((id) => !validFolderIds.has(id));

    if (removedCardIds.length > 0) {
      const { error: delCardErr } = await supabaseAdmin
        .from('flashcards')
        .update({
          deleted_at: nowIso,
          updated_at: nowIso,
          sync_version: nextVersion,
        })
        .eq('user_id', user.id)
        .in('id', removedCardIds);
      if (delCardErr) throw delCardErr;
    }

    if (removedDeckIds.length > 0) {
      const { error: delDeckErr } = await supabaseAdmin
        .from('flashcard_decks')
        .update({
          deleted_at: nowIso,
          updated_at: nowIso,
          sync_version: nextVersion,
        })
        .eq('user_id', user.id)
        .in('id', removedDeckIds);
      if (delDeckErr) throw delDeckErr;
    }

    // 4. Upsert active Kanji folders & cards
    if (sanitizedFolders.length > 0) {
      const deckRows = sanitizedFolders.map((f) =>
        folderToDbRow(f, user.id, nextVersion, nowIso)
      );
      const { error: upsertDeckErr } = await supabaseAdmin
        .from('flashcard_decks')
        .upsert(deckRows, { onConflict: 'user_id,id' });
      if (upsertDeckErr) throw upsertDeckErr;
    }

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

    await syncFlashcardExamplesToDb(
      supabaseAdmin,
      user.id,
      sanitizedItems,
      nextVersion,
      nowIso
    );

    // 5. Soft-delete removed Vocab folders/cards & upsert active Vocab records
    const [eVocabFolderRes, eVocabCardRes] = await Promise.all([
      supabaseAdmin
        .from('vocab_folders')
        .select('id')
        .eq('user_id', user.id)
        .is('deleted_at', null),
      supabaseAdmin
        .from('vocab_cards')
        .select('id')
        .eq('user_id', user.id)
        .is('deleted_at', null),
    ]);

    const vocabTableMissing =
      isMissingVocabTableError(eVocabFolderRes.error) ||
      isMissingVocabTableError(eVocabCardRes.error);

    if (vocabTableMissing) {
      if (sanitizedVocabFolders.length > 0 || sanitizedVocabCards.length > 0) {
        return res.status(503).json({ error: MISSING_VOCAB_TABLES_USER_ERROR });
      }
    } else {
      if (eVocabFolderRes.error) throw eVocabFolderRes.error;
      if (eVocabCardRes.error) throw eVocabCardRes.error;

      const removedVocabCardIds = (eVocabCardRes.data || [])
        .map((c: any) => c.id as string)
        .filter((id) => !incomingVocabCardIds.has(id));

      const removedVocabFolderIds = (eVocabFolderRes.data || [])
        .map((d: any) => d.id as string)
        .filter((id) => !validVocabFolderIds.has(id));

      if (removedVocabCardIds.length > 0) {
        const { error: delVCardErr } = await supabaseAdmin
          .from('vocab_cards')
          .update({
            deleted_at: nowIso,
            updated_at: nowIso,
            sync_version: nextVersion,
          })
          .eq('user_id', user.id)
          .in('id', removedVocabCardIds);
        if (delVCardErr) throw delVCardErr;
      }

      if (removedVocabFolderIds.length > 0) {
        const { error: delVFolderErr } = await supabaseAdmin
          .from('vocab_folders')
          .update({
            deleted_at: nowIso,
            updated_at: nowIso,
            sync_version: nextVersion,
          })
          .eq('user_id', user.id)
          .in('id', removedVocabFolderIds);
        if (delVFolderErr) throw delVFolderErr;
      }

      if (sanitizedVocabFolders.length > 0) {
        const vFolderRows = sanitizedVocabFolders.map((f) =>
          vocabFolderToDbRow(f, user.id, nextVersion, nowIso)
        );
        const { error: upsertVFolderErr } = await supabaseAdmin
          .from('vocab_folders')
          .upsert(vFolderRows, { onConflict: 'user_id,id' });
        if (upsertVFolderErr) throw upsertVFolderErr;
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
          if (upsertVCardErr) throw upsertVCardErr;
        }
      }
    }

    const dataHash = computeServerDeckHash(
      sanitizedFolders,
      sanitizedItems,
      sanitizedVocabFolders,
      sanitizedVocabCards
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
      deckCount: sanitizedFolders.length,
      cardCount: sanitizedItems.length,
      vocabDeckCount: sanitizedVocabFolders.length,
      vocabCardCount: sanitizedVocabCards.length,
    });
  } catch (err: any) {
    console.error('Lỗi /api/sync/push:', err);
    return res.status(500).json({
      error: formatSafeServerError(err, 'Không thể tải dữ liệu lên Cloud lúc này.'),
    });
  }
}
