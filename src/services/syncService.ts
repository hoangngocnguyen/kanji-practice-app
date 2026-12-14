import {
  CardExampleSentence,
  FolderKanjiItem,
  SrsState,
  StudyFolder,
} from '../types/deck';
import { VocabCard, VocabExampleSentence, VocabFolder } from '../types/vocab';
import { getSupabaseAccessToken } from '../utils/supabaseClient';
import { formatUserError } from '../utils/errorFormatter';

export const STORAGE_SYNC_META_KEY = 'kanji_sync_meta_v1';
export const STORAGE_SYNC_BASELINE_KEY = 'kanji_sync_baseline_v1';

export interface DeletedTombstone {
  id: string;
  deletedAt: number;
}

export interface DeletedCompoundTombstone {
  itemId: string;
  wordId: string;
  word: string;
  deletedAt: number;
}

export interface SyncBaselineSnapshot {
  userId: string;
  version: number;
  folders: StudyFolder[];
  items: FolderKanjiItem[];
  vocabFolders?: VocabFolder[];
  vocabCards?: VocabCard[];
}

export interface LocalSyncMeta {
  lastSyncedUserId: string | null;
  lastSyncedVersion: number;
  lastSyncedAt: number | null;
  lastSyncedHash: string;
  dirtySinceLastSync: boolean;
  lastLocalModifiedAt: number;
  hasUserModifiedData: boolean;
  hasUserModifiedVocab: boolean;
  deletedFolderIds: DeletedTombstone[];
  deletedItemIds: DeletedTombstone[];
  deletedCompoundKeys: DeletedCompoundTombstone[];
  deletedVocabFolderIds: DeletedTombstone[];
  deletedVocabCardIds: DeletedTombstone[];
}

export const DEFAULT_SYNC_META: LocalSyncMeta = {
  lastSyncedUserId: null,
  lastSyncedVersion: 0,
  lastSyncedAt: null,
  lastSyncedHash: '',
  dirtySinceLastSync: false,
  lastLocalModifiedAt: 0,
  hasUserModifiedData: false,
  hasUserModifiedVocab: false,
  deletedFolderIds: [],
  deletedItemIds: [],
  deletedCompoundKeys: [],
  deletedVocabFolderIds: [],
  deletedVocabCardIds: [],
};

export function loadLocalSyncMeta(): LocalSyncMeta {
  try {
    const raw = localStorage.getItem(STORAGE_SYNC_META_KEY);
    if (!raw) return { ...DEFAULT_SYNC_META };
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_SYNC_META,
      ...parsed,
      hasUserModifiedVocab: Boolean(parsed.hasUserModifiedVocab),
      deletedFolderIds: Array.isArray(parsed.deletedFolderIds)
        ? parsed.deletedFolderIds
        : [],
      deletedItemIds: Array.isArray(parsed.deletedItemIds) ? parsed.deletedItemIds : [],
      deletedCompoundKeys: Array.isArray(parsed.deletedCompoundKeys)
        ? parsed.deletedCompoundKeys
        : [],
      deletedVocabFolderIds: Array.isArray(parsed.deletedVocabFolderIds)
        ? parsed.deletedVocabFolderIds
        : [],
      deletedVocabCardIds: Array.isArray(parsed.deletedVocabCardIds)
        ? parsed.deletedVocabCardIds
        : [],
    };
  } catch {
    return { ...DEFAULT_SYNC_META };
  }
}

export function saveLocalSyncMeta(meta: LocalSyncMeta): void {
  try {
    localStorage.setItem(STORAGE_SYNC_META_KEY, JSON.stringify(meta));
  } catch {}
}

export function loadSyncBaselineSnapshot(): SyncBaselineSnapshot | null {
  try {
    const raw = localStorage.getItem(STORAGE_SYNC_BASELINE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (
      parsed &&
      typeof parsed.userId === 'string' &&
      Array.isArray(parsed.folders) &&
      Array.isArray(parsed.items)
    ) {
      return {
        ...parsed,
        vocabFolders: Array.isArray(parsed.vocabFolders) ? parsed.vocabFolders : [],
        vocabCards: Array.isArray(parsed.vocabCards) ? parsed.vocabCards : [],
      } as SyncBaselineSnapshot;
    }
    return null;
  } catch {
    return null;
  }
}

export function saveSyncBaselineSnapshot(snapshot: SyncBaselineSnapshot): void {
  try {
    localStorage.setItem(STORAGE_SYNC_BASELINE_KEY, JSON.stringify(snapshot));
  } catch {}
}

export function clearSyncBaselineSnapshot(): void {
  try {
    localStorage.removeItem(STORAGE_SYNC_BASELINE_KEY);
  } catch {}
}

function normalizeSrsState(srs: Partial<SrsState> | undefined) {
  return {
    dueAt: Number(srs?.dueAt || 0),
    intervalMinutes: Number(srs?.intervalMinutes || 0),
    easeFactor: Number(srs?.easeFactor ?? 2.5),
    repetitions: Number(srs?.repetitions || 0),
    lastRating: srs?.lastRating || null,
    lastReviewedAt: srs?.lastReviewedAt ? Number(srs.lastReviewedAt) : null,
  };
}

function normalizeCanonicalExamples(
  examples: Array<CardExampleSentence | VocabExampleSentence> | undefined
) {
  if (!Array.isArray(examples)) return [];
  return examples
    .map((ex) => ({
      jp: String(ex?.jp || '').trim(),
      kana: String(ex?.kana || '').trim(),
      vi: String(ex?.vi || '').trim(),
    }))
    .filter((ex) => ex.jp && ex.vi);
}

export function buildClientCanonicalPayload(
  folders: StudyFolder[],
  items: FolderKanjiItem[],
  vocabFolders: VocabFolder[] = [],
  vocabCards: VocabCard[] = []
): string {
  const normalizedFolders = [...folders]
    .sort((a, b) => a.id.localeCompare(b.id))
    .map((f) => ({
      id: f.id,
      parentId: f.parentId ?? null,
      name: f.name,
      description: f.description || '',
      sortOrder: Number(f.sortOrder || 0),
      isPublic: Boolean(f.isPublic),
      shareSlug: f.shareSlug || null,
    }));

  const normalizedItems = [...items]
    .sort((a, b) => a.id.localeCompare(b.id))
    .map((it) => {
      const itemExamples = normalizeCanonicalExamples(it.examples);
      const baseObj: Record<string, any> = {
        id: it.id,
        folderId: it.folderId,
        kanji: it.kanji,
        hanViet: it.hanViet || '',
        onReadings: Array.isArray(it.onReadings) ? it.onReadings : [],
        kunReadings: Array.isArray(it.kunReadings) ? it.kunReadings : [],
        meanings: Array.isArray(it.meanings) ? it.meanings : [],
        strokeCount: it.strokeCount ?? null,
        srsState: normalizeSrsState(it.srsState),
        compoundWords: [...(Array.isArray(it.compoundWords) ? it.compoundWords : [])]
          .sort((a, b) => a.id.localeCompare(b.id))
          .map((cw) => {
            const cwExamples = normalizeCanonicalExamples(cw.examples);
            const cwObj: Record<string, any> = {
              id: cw.id,
              word: cw.word,
              reading: cw.reading || '',
              hanViet: cw.hanViet || '',
              meaning: cw.meaning || '',
              srsState: normalizeSrsState(cw.srsState),
            };
            if (cw.cardMode === 'both') {
              cwObj.cardMode = 'both';
            }
            if (cw.reverseSrsState) {
              cwObj.reverseSrsState = normalizeSrsState(cw.reverseSrsState);
            }
            if (cwExamples.length > 0) {
              cwObj.examples = cwExamples;
            }
            return cwObj;
          }),
      };
      if (it.cardMode === 'both') {
        baseObj.cardMode = 'both';
      }
      if (it.reverseSrsState) {
        baseObj.reverseSrsState = normalizeSrsState(it.reverseSrsState);
      }
      if (itemExamples.length > 0) {
        baseObj.examples = itemExamples;
      }
      return baseObj;
    });

  const normalizedVocabFolders = [...vocabFolders]
    .sort((a, b) => a.id.localeCompare(b.id))
    .map((f) => ({
      id: String(f.id),
      parentId: f.parentId ?? null,
      name: String(f.name || ''),
      description: String(f.description || ''),
      linkedKanjiFolderId: f.linkedKanjiFolderId ?? null,
      sortOrder: Number(f.sortOrder || 0),
    }));

  const normalizedVocabCards = [...vocabCards]
    .sort((a, b) => a.id.localeCompare(b.id))
    .map((c) => {
      const cardObj: Record<string, any> = {
        id: String(c.id),
        folderId: String(c.folderId),
        word: String(c.word || ''),
        reading: String(c.reading || ''),
        meaning: String(c.meaning || ''),
        partOfSpeech: String(c.partOfSpeech || ''),
        hanViet: String(c.hanViet || ''),
        note: String(c.note || ''),
        examples: normalizeCanonicalExamples(c.examples),
        srsState: normalizeSrsState(c.srsState),
      };
      if (c.cardMode === 'both') {
        cardObj.cardMode = 'both';
      }
      if (c.reverseSrsState) {
        cardObj.reverseSrsState = normalizeSrsState(c.reverseSrsState);
      }
      return cardObj;
    });

  return JSON.stringify({
    folders: normalizedFolders,
    items: normalizedItems,
    vocabFolders: normalizedVocabFolders,
    vocabCards: normalizedVocabCards,
  });
}

export async function computeClientDeckHash(
  folders: StudyFolder[],
  items: FolderKanjiItem[],
  vocabFolders: VocabFolder[] = [],
  vocabCards: VocabCard[] = []
): Promise<string> {
  const canonical = buildClientCanonicalPayload(
    folders,
    items,
    vocabFolders,
    vocabCards
  );
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const encoded = new TextEncoder().encode(canonical);
    const buffer = await crypto.subtle.digest('SHA-256', encoded);
    return Array.from(new Uint8Array(buffer))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  return '';
}

export type SyncDecision = 'up_to_date' | 'auto_push' | 'auto_pull' | 'conflict';

export interface SyncSideSummary {
  deckCount: number;
  cardCount: number;
  compoundCount: number;
  vocabDeckCount: number;
  vocabCardCount: number;
  lastModifiedAt: number | null;
  syncVersion?: number;
}

export interface SyncCheckResponse {
  decision: SyncDecision;
  reason: string;
  serverSummary: {
    syncVersion: number;
    dataHash: string;
    lastSyncAt: string | null;
    deckCount: number;
    cardCount: number;
    compoundCount: number;
    vocabDeckCount: number;
    vocabCardCount: number;
  };
}

export interface SyncCollisionItem {
  key: string;
  entityType: 'folder' | 'kanji' | 'vocab_folder' | 'vocab_card';
  id: string;
  label: string;
  subLabel?: string;
  collisionType: 'deleted_locally_modified_cloud' | 'deleted_cloud_modified_locally';
  localDescription: string;
  cloudDescription: string;
  keepCandidateFolder?: StudyFolder;
  keepCandidateItem?: FolderKanjiItem;
  keepCandidateVocabFolder?: VocabFolder;
  keepCandidateVocabCard?: VocabCard;
}

export interface MergeSummaryStats {
  addedFromCloud: number;
  addedFromLocal: number;
  srsUpdatedFromCloud: number;
  srsKeptFromLocal: number;
  deletedCleanly: number;
}

export interface PendingMergeDraft {
  baseVersion: number;
  folders: StudyFolder[];
  items: FolderKanjiItem[];
  vocabFolders: VocabFolder[];
  vocabCards: VocabCard[];
  deletedFolderIds: DeletedTombstone[];
  deletedItemIds: DeletedTombstone[];
  deletedVocabFolderIds: DeletedTombstone[];
  deletedVocabCardIds: DeletedTombstone[];
  summaryStats: MergeSummaryStats;
}

export interface SyncConflictInfo {
  reason: string;
  localSummary: SyncSideSummary;
  serverSummary: SyncSideSummary;
  isAccountMismatch?: boolean;
  collisions?: SyncCollisionItem[];
  pendingMergeDraft?: PendingMergeDraft;
}

async function authorizedFetch(url: string, init: RequestInit = {}) {
  const token = await getSupabaseAccessToken();
  if (!token) {
    throw new Error('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.');
  }

  const headers = new Headers(init.headers || {});
  headers.set('Authorization', `Bearer ${token}`);
  if (init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(url, { ...init, cache: 'no-store', headers });
  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    const err: any = new Error(
      formatUserError(data?.error, 'Không thể đồng bộ dữ liệu Cloud lúc này.')
    );
    err.status = res.status;
    err.code = data?.code;
    throw err;
  }

  return data;
}

export async function apiCheckSyncStatus(payload: {
  lastSyncedVersion: number;
  lastSyncedUserId: string | null;
  localHasChanges: boolean;
  localDataHash: string;
  localStats: {
    deckCount: number;
    cardCount: number;
    compoundCount: number;
    vocabDeckCount: number;
    vocabCardCount: number;
    lastModifiedAt: number;
    deletedDeckCount: number;
    deletedCardCount: number;
    deletedVocabDeckCount: number;
    deletedVocabCardCount: number;
    hasUserModifiedData: boolean;
    isUntouchedStarter: boolean;
  };
}): Promise<SyncCheckResponse> {
  // Unified endpoint for Vercel Hobby function cap (legacy: '/api/sync/check')
  return authorizedFetch('/api/sync?action=check', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

const STARTER_FOLDER_IDS = new Set([
  'starter-n5',
  'starter-n5-b1',
  'starter-n5-b2',
]);
const STARTER_ITEM_IDS = new Set(['item-nichi', 'item-getsu', 'item-ken']);

export function isUntouchedStarterDeck(
  folders: StudyFolder[],
  items: FolderKanjiItem[],
  hasUserModifiedData: boolean
): boolean {
  if (hasUserModifiedData) return false;
  if (folders.length !== 3 || items.length !== 3) return false;
  const allFoldersAreStarter = folders.every((f) => STARTER_FOLDER_IDS.has(f.id));
  const allItemsAreStarter = items.every(
    (it) =>
      STARTER_ITEM_IDS.has(it.id) &&
      (it.srsState?.repetitions || 0) === 0
  );
  return allFoldersAreStarter && allItemsAreStarter;
}

const STARTER_VOCAB_FOLDER_IDS = new Set([
  'vocab-starter-topic-life',
  'vocab-starter-places',
  'vocab-starter-actions',
]);
const STARTER_VOCAB_WORDS = new Set([
  '図書館',
  '新幹線',
  '空港',
  '案内所',
  '予約する',
  '便利',
  '準備する',
  '約束',
]);

export function isUntouchedStarterVocab(
  vocabFolders: VocabFolder[],
  vocabCards: VocabCard[],
  hasUserModifiedVocab: boolean
): boolean {
  if (hasUserModifiedVocab) return false;
  if (vocabFolders.length === 0 && vocabCards.length === 0) return true;
  if (vocabFolders.length !== 3 || vocabCards.length !== 8) return false;
  const allFoldersAreStarter = vocabFolders.every((f) =>
    STARTER_VOCAB_FOLDER_IDS.has(f.id)
  );
  const allCardsAreStarter = vocabCards.every(
    (c) =>
      STARTER_VOCAB_FOLDER_IDS.has(c.folderId) &&
      STARTER_VOCAB_WORDS.has(c.word) &&
      (c.srsState?.repetitions || 0) === 0
  );
  return allFoldersAreStarter && allCardsAreStarter;
}

export interface CloudSnapshot {
  syncVersion: number;
  syncedAt: number;
  dataHash: string;
  folders: StudyFolder[];
  items: FolderKanjiItem[];
  vocabFolders: VocabFolder[];
  vocabCards: VocabCard[];
}

export type DiffStatus = 'matched' | 'local_only' | 'cloud_only' | 'modified';

export interface DiffCardEntry {
  id: string;
  kanji: string;
  hanViet: string;
  status: DiffStatus;
  changeDetails: string[];
  localCompoundCount: number;
  cloudCompoundCount: number;
  localReps: number;
  cloudReps: number;
}

export interface DiffFolderEntry {
  id: string;
  name: string;
  pathLabel: string;
  status: DiffStatus;
  nameConflictHint?: string;
  localFolder?: StudyFolder;
  cloudFolder?: StudyFolder;
  localCardCount: number;
  cloudCardCount: number;
  localCompoundCount: number;
  cloudCompoundCount: number;
  cardDiffs: DiffCardEntry[];
}

export interface DiffVocabCardEntry {
  id: string;
  word: string;
  reading: string;
  meaning: string;
  status: DiffStatus;
  changeDetails: string[];
  localExampleCount: number;
  cloudExampleCount: number;
  localReps: number;
  cloudReps: number;
}

export interface DiffVocabFolderEntry {
  id: string;
  name: string;
  pathLabel: string;
  status: DiffStatus;
  nameConflictHint?: string;
  localFolder?: VocabFolder;
  cloudFolder?: VocabFolder;
  localCardCount: number;
  cloudCardCount: number;
  cardDiffs: DiffVocabCardEntry[];
}

export interface SyncDiffReport {
  isExactMatch: boolean;
  folderStats: {
    total: number;
    matched: number;
    localOnly: number;
    cloudOnly: number;
    modified: number;
  };
  cardStats: {
    total: number;
    matched: number;
    localOnly: number;
    cloudOnly: number;
    modified: number;
  };
  folderDiffs: DiffFolderEntry[];
  vocabFolderStats: {
    total: number;
    matched: number;
    localOnly: number;
    cloudOnly: number;
    modified: number;
  };
  vocabCardStats: {
    total: number;
    matched: number;
    localOnly: number;
    cloudOnly: number;
    modified: number;
  };
  vocabFolderDiffs: DiffVocabFolderEntry[];
}

function buildFolderPathLabel<T extends { id: string; parentId: string | null; name: string }>(
  folderId: string,
  folderMap: Map<string, T>
): string {
  const parts: string[] = [];
  let curr = folderMap.get(folderId);
  const seen = new Set<string>();
  while (curr && !seen.has(curr.id)) {
    seen.add(curr.id);
    parts.unshift(curr.name);
    curr = curr.parentId ? folderMap.get(curr.parentId) : undefined;
  }
  return parts.join(' / ');
}

function canonicalItemFingerprint(item: FolderKanjiItem): string {
  return JSON.stringify({
    folderId: item.folderId,
    kanji: item.kanji,
    hanViet: item.hanViet || '',
    onReadings: Array.isArray(item.onReadings) ? item.onReadings : [],
    kunReadings: Array.isArray(item.kunReadings) ? item.kunReadings : [],
    meanings: Array.isArray(item.meanings) ? item.meanings : [],
    strokeCount: item.strokeCount ?? null,
    ...(item.cardMode === 'both' ? { cardMode: 'both' } : {}),
    srsState: normalizeSrsState(item.srsState),
    ...(item.reverseSrsState
      ? { reverseSrsState: normalizeSrsState(item.reverseSrsState) }
      : {}),
    compoundWords: [...(Array.isArray(item.compoundWords) ? item.compoundWords : [])]
      .sort((a, b) => a.id.localeCompare(b.id))
      .map((cw) => ({
        id: cw.id,
        word: cw.word,
        reading: cw.reading || '',
        hanViet: cw.hanViet || '',
        meaning: cw.meaning || '',
        ...(cw.cardMode === 'both' ? { cardMode: 'both' } : {}),
        srsState: normalizeSrsState(cw.srsState),
        ...(cw.reverseSrsState
          ? { reverseSrsState: normalizeSrsState(cw.reverseSrsState) }
          : {}),
      })),
  });
}

function canonicalVocabCardFingerprint(card: VocabCard): string {
  return JSON.stringify({
    folderId: card.folderId,
    word: card.word,
    reading: card.reading || '',
    meaning: card.meaning || '',
    partOfSpeech: card.partOfSpeech || '',
    hanViet: card.hanViet || '',
    note: card.note || '',
    examples: normalizeCanonicalExamples(card.examples),
    ...(card.cardMode === 'both' ? { cardMode: 'both' } : {}),
    srsState: normalizeSrsState(card.srsState),
    ...(card.reverseSrsState
      ? { reverseSrsState: normalizeSrsState(card.reverseSrsState) }
      : {}),
  });
}

export function computeSyncDiff(
  localFolders: StudyFolder[],
  localItems: FolderKanjiItem[],
  cloudFolders: StudyFolder[],
  cloudItems: FolderKanjiItem[],
  localVocabFolders: VocabFolder[] = [],
  localVocabCards: VocabCard[] = [],
  cloudVocabFolders: VocabFolder[] = [],
  cloudVocabCards: VocabCard[] = []
): SyncDiffReport {
  const localFolderMap = new Map(localFolders.map((f) => [f.id, f]));
  const cloudFolderMap = new Map(cloudFolders.map((f) => [f.id, f]));

  const localPathSet = new Map<string, string>();
  localFolders.forEach((f) => {
    localPathSet.set(buildFolderPathLabel(f.id, localFolderMap).toLowerCase(), f.id);
  });
  const cloudPathSet = new Map<string, string>();
  cloudFolders.forEach((f) => {
    cloudPathSet.set(buildFolderPathLabel(f.id, cloudFolderMap).toLowerCase(), f.id);
  });

  const allFolderIds = Array.from(
    new Set([...localFolders.map((f) => f.id), ...cloudFolders.map((f) => f.id)])
  );

  const folderDiffs: DiffFolderEntry[] = [];
  const folderStats = { total: 0, matched: 0, localOnly: 0, cloudOnly: 0, modified: 0 };
  const cardStats = { total: 0, matched: 0, localOnly: 0, cloudOnly: 0, modified: 0 };

  for (const folderId of allFolderIds) {
    const lf = localFolderMap.get(folderId);
    const cf = cloudFolderMap.get(folderId);

    const lItems = localItems.filter((it) => it.folderId === folderId);
    const cItems = cloudItems.filter((it) => it.folderId === folderId);

    const lItemMap = new Map(lItems.map((it) => [it.id, it]));
    const cItemMap = new Map(cItems.map((it) => [it.id, it]));
    const allItemIds = Array.from(new Set([...lItemMap.keys(), ...cItemMap.keys()]));

    const cardDiffs: DiffCardEntry[] = [];
    let hasCardDiff = false;

    for (const itemId of allItemIds) {
      const li = lItemMap.get(itemId);
      const ci = cItemMap.get(itemId);
      cardStats.total += 1;

      if (li && !ci) {
        hasCardDiff = true;
        cardStats.localOnly += 1;
        cardDiffs.push({
          id: itemId,
          kanji: li.kanji,
          hanViet: li.hanViet || '',
          status: 'local_only',
          changeDetails: ['Chỉ tồn tại trên máy này'],
          localCompoundCount: li.compoundWords?.length || 0,
          cloudCompoundCount: 0,
          localReps: li.srsState?.repetitions || 0,
          cloudReps: 0,
        });
      } else if (!li && ci) {
        hasCardDiff = true;
        cardStats.cloudOnly += 1;
        cardDiffs.push({
          id: itemId,
          kanji: ci.kanji,
          hanViet: ci.hanViet || '',
          status: 'cloud_only',
          changeDetails: ['Chỉ tồn tại trên Cloud'],
          localCompoundCount: 0,
          cloudCompoundCount: ci.compoundWords?.length || 0,
          localReps: 0,
          cloudReps: ci.srsState?.repetitions || 0,
        });
      } else if (li && ci) {
        const lFp = canonicalItemFingerprint(li);
        const cFp = canonicalItemFingerprint(ci);
        const lCompCount = li.compoundWords?.length || 0;
        const cCompCount = ci.compoundWords?.length || 0;
        const lReps = li.srsState?.repetitions || 0;
        const cReps = ci.srsState?.repetitions || 0;

        if (lFp === cFp) {
          cardStats.matched += 1;
          cardDiffs.push({
            id: itemId,
            kanji: li.kanji,
            hanViet: li.hanViet || '',
            status: 'matched',
            changeDetails: [],
            localCompoundCount: lCompCount,
            cloudCompoundCount: cCompCount,
            localReps: lReps,
            cloudReps: cReps,
          });
        } else {
          hasCardDiff = true;
          cardStats.modified += 1;
          const details: string[] = [];
          if (lCompCount !== cCompCount) {
            details.push(`Từ ghép: Máy ${lCompCount} / Cloud ${cCompCount}`);
          }
          if (
            JSON.stringify(normalizeSrsState(li.srsState)) !==
            JSON.stringify(normalizeSrsState(ci.srsState))
          ) {
            details.push(`Tiến độ SRS khác (Ôn: Máy ${lReps} / Cloud ${cReps})`);
          }
          if (details.length === 0) {
            details.push('Thông tin thẻ hoặc danh sách từ ghép khác nhau');
          }
          cardDiffs.push({
            id: itemId,
            kanji: li.kanji,
            hanViet: li.hanViet || '',
            status: 'modified',
            changeDetails: details,
            localCompoundCount: lCompCount,
            cloudCompoundCount: cCompCount,
            localReps: lReps,
            cloudReps: cReps,
          });
        }
      }
    }

    const localCompoundCount = lItems.reduce(
      (s, it) => s + (it.compoundWords?.length || 0),
      0
    );
    const cloudCompoundCount = cItems.reduce(
      (s, it) => s + (it.compoundWords?.length || 0),
      0
    );

    const pathLabel = lf
      ? buildFolderPathLabel(lf.id, localFolderMap)
      : buildFolderPathLabel(cf!.id, cloudFolderMap);

    let folderStatus: DiffStatus = 'matched';
    let nameConflictHint: string | undefined;

    if (lf && !cf) {
      folderStatus = 'local_only';
      folderStats.localOnly += 1;
      const otherId = cloudPathSet.get(pathLabel.toLowerCase());
      if (otherId && otherId !== lf.id) {
        nameConflictHint = 'Cloud cũng có thư mục cùng tên nhưng khác ID nội bộ';
      }
    } else if (!lf && cf) {
      folderStatus = 'cloud_only';
      folderStats.cloudOnly += 1;
      const otherId = localPathSet.get(pathLabel.toLowerCase());
      if (otherId && otherId !== cf.id) {
        nameConflictHint = 'Máy cũng có thư mục cùng tên nhưng khác ID nội bộ';
      }
    } else if (lf && cf) {
      const folderMetaDiff =
        lf.name !== cf.name ||
        (lf.description || '') !== (cf.description || '') ||
        (lf.parentId ?? null) !== (cf.parentId ?? null) ||
        Number(lf.sortOrder || 0) !== Number(cf.sortOrder || 0);
      if (folderMetaDiff || hasCardDiff) {
        folderStatus = 'modified';
        folderStats.modified += 1;
      } else {
        folderStatus = 'matched';
        folderStats.matched += 1;
      }
    }

    folderStats.total += 1;
    folderDiffs.push({
      id: folderId,
      name: (lf || cf)!.name,
      pathLabel,
      status: folderStatus,
      nameConflictHint,
      localFolder: lf,
      cloudFolder: cf,
      localCardCount: lItems.length,
      cloudCardCount: cItems.length,
      localCompoundCount,
      cloudCompoundCount,
      cardDiffs,
    });
  }

  // Vocab Diffs
  const localVocabFolderMap = new Map(localVocabFolders.map((f) => [f.id, f]));
  const cloudVocabFolderMap = new Map(cloudVocabFolders.map((f) => [f.id, f]));

  const localVocabPathSet = new Map<string, string>();
  localVocabFolders.forEach((f) => {
    localVocabPathSet.set(
      buildFolderPathLabel(f.id, localVocabFolderMap).toLowerCase(),
      f.id
    );
  });
  const cloudVocabPathSet = new Map<string, string>();
  cloudVocabFolders.forEach((f) => {
    cloudVocabPathSet.set(
      buildFolderPathLabel(f.id, cloudVocabFolderMap).toLowerCase(),
      f.id
    );
  });

  const allVocabFolderIds = Array.from(
    new Set([
      ...localVocabFolders.map((f) => f.id),
      ...cloudVocabFolders.map((f) => f.id),
    ])
  );

  const vocabFolderDiffs: DiffVocabFolderEntry[] = [];
  const vocabFolderStats = { total: 0, matched: 0, localOnly: 0, cloudOnly: 0, modified: 0 };
  const vocabCardStats = { total: 0, matched: 0, localOnly: 0, cloudOnly: 0, modified: 0 };

  for (const folderId of allVocabFolderIds) {
    const lf = localVocabFolderMap.get(folderId);
    const cf = cloudVocabFolderMap.get(folderId);

    const lCards = localVocabCards.filter((c) => c.folderId === folderId);
    const cCards = cloudVocabCards.filter((c) => c.folderId === folderId);

    const lCardMap = new Map(lCards.map((c) => [c.id, c]));
    const cCardMap = new Map(cCards.map((c) => [c.id, c]));
    const allCardIds = Array.from(new Set([...lCardMap.keys(), ...cCardMap.keys()]));

    const cardDiffs: DiffVocabCardEntry[] = [];
    let hasCardDiff = false;

    for (const cardId of allCardIds) {
      const lc = lCardMap.get(cardId);
      const cc = cCardMap.get(cardId);
      vocabCardStats.total += 1;

      if (lc && !cc) {
        hasCardDiff = true;
        vocabCardStats.localOnly += 1;
        cardDiffs.push({
          id: cardId,
          word: lc.word,
          reading: lc.reading || '',
          meaning: lc.meaning || '',
          status: 'local_only',
          changeDetails: ['Chỉ tồn tại trên máy này'],
          localExampleCount: lc.examples?.length || 0,
          cloudExampleCount: 0,
          localReps: lc.srsState?.repetitions || 0,
          cloudReps: 0,
        });
      } else if (!lc && cc) {
        hasCardDiff = true;
        vocabCardStats.cloudOnly += 1;
        cardDiffs.push({
          id: cardId,
          word: cc.word,
          reading: cc.reading || '',
          meaning: cc.meaning || '',
          status: 'cloud_only',
          changeDetails: ['Chỉ tồn tại trên Cloud'],
          localExampleCount: 0,
          cloudExampleCount: cc.examples?.length || 0,
          localReps: 0,
          cloudReps: cc.srsState?.repetitions || 0,
        });
      } else if (lc && cc) {
        const lFp = canonicalVocabCardFingerprint(lc);
        const cFp = canonicalVocabCardFingerprint(cc);
        const lExCount = lc.examples?.length || 0;
        const cExCount = cc.examples?.length || 0;
        const lReps = lc.srsState?.repetitions || 0;
        const cReps = cc.srsState?.repetitions || 0;

        if (lFp === cFp) {
          vocabCardStats.matched += 1;
          cardDiffs.push({
            id: cardId,
            word: lc.word,
            reading: lc.reading || '',
            meaning: lc.meaning || '',
            status: 'matched',
            changeDetails: [],
            localExampleCount: lExCount,
            cloudExampleCount: cExCount,
            localReps: lReps,
            cloudReps: cReps,
          });
        } else {
          hasCardDiff = true;
          vocabCardStats.modified += 1;
          const details: string[] = [];
          if (lExCount !== cExCount) {
            details.push(`Ví dụ: Máy ${lExCount} / Cloud ${cExCount}`);
          }
          if (
            JSON.stringify(normalizeSrsState(lc.srsState)) !==
            JSON.stringify(normalizeSrsState(cc.srsState))
          ) {
            details.push(`Tiến độ SRS khác (Ôn: Máy ${lReps} / Cloud ${cReps})`);
          }
          if (details.length === 0) {
            details.push('Nghĩa, phiên âm hoặc ghi chú khác nhau');
          }
          cardDiffs.push({
            id: cardId,
            word: lc.word,
            reading: lc.reading || '',
            meaning: lc.meaning || '',
            status: 'modified',
            changeDetails: details,
            localExampleCount: lExCount,
            cloudExampleCount: cExCount,
            localReps: lReps,
            cloudReps: cReps,
          });
        }
      }
    }

    const pathLabel = lf
      ? buildFolderPathLabel(lf.id, localVocabFolderMap)
      : buildFolderPathLabel(cf!.id, cloudVocabFolderMap);

    let folderStatus: DiffStatus = 'matched';
    let nameConflictHint: string | undefined;

    if (lf && !cf) {
      folderStatus = 'local_only';
      vocabFolderStats.localOnly += 1;
      const otherId = cloudVocabPathSet.get(pathLabel.toLowerCase());
      if (otherId && otherId !== lf.id) {
        nameConflictHint = 'Cloud cũng có chủ đề cùng tên nhưng khác ID nội bộ';
      }
    } else if (!lf && cf) {
      folderStatus = 'cloud_only';
      vocabFolderStats.cloudOnly += 1;
      const otherId = localVocabPathSet.get(pathLabel.toLowerCase());
      if (otherId && otherId !== cf.id) {
        nameConflictHint = 'Máy cũng có chủ đề cùng tên nhưng khác ID nội bộ';
      }
    } else if (lf && cf) {
      const folderMetaDiff =
        lf.name !== cf.name ||
        (lf.description || '') !== (cf.description || '') ||
        (lf.parentId ?? null) !== (cf.parentId ?? null) ||
        (lf.linkedKanjiFolderId ?? null) !== (cf.linkedKanjiFolderId ?? null) ||
        Number(lf.sortOrder || 0) !== Number(cf.sortOrder || 0);
      if (folderMetaDiff || hasCardDiff) {
        folderStatus = 'modified';
        vocabFolderStats.modified += 1;
      } else {
        folderStatus = 'matched';
        vocabFolderStats.matched += 1;
      }
    }

    vocabFolderStats.total += 1;
    vocabFolderDiffs.push({
      id: folderId,
      name: (lf || cf)!.name,
      pathLabel,
      status: folderStatus,
      nameConflictHint,
      localFolder: lf,
      cloudFolder: cf,
      localCardCount: lCards.length,
      cloudCardCount: cCards.length,
      cardDiffs,
    });
  }

  // Sort: differences first, then matched, alphabetically by path
  const statusPriority: Record<DiffStatus, number> = {
    local_only: 0,
    cloud_only: 1,
    modified: 2,
    matched: 3,
  };
  folderDiffs.sort((a, b) => {
    const pDiff = statusPriority[a.status] - statusPriority[b.status];
    if (pDiff !== 0) return pDiff;
    return a.pathLabel.localeCompare(b.pathLabel, 'vi');
  });
  vocabFolderDiffs.sort((a, b) => {
    const pDiff = statusPriority[a.status] - statusPriority[b.status];
    if (pDiff !== 0) return pDiff;
    return a.pathLabel.localeCompare(b.pathLabel, 'vi');
  });

  const isExactMatch =
    folderStats.localOnly === 0 &&
    folderStats.cloudOnly === 0 &&
    folderStats.modified === 0 &&
    cardStats.localOnly === 0 &&
    cardStats.cloudOnly === 0 &&
    cardStats.modified === 0 &&
    vocabFolderStats.localOnly === 0 &&
    vocabFolderStats.cloudOnly === 0 &&
    vocabFolderStats.modified === 0 &&
    vocabCardStats.localOnly === 0 &&
    vocabCardStats.cloudOnly === 0 &&
    vocabCardStats.modified === 0;

  return {
    isExactMatch,
    folderStats,
    cardStats,
    folderDiffs,
    vocabFolderStats,
    vocabCardStats,
    vocabFolderDiffs,
  };
}

export async function apiMergeSync(payload: {
  baseVersion: number;
  folders: StudyFolder[];
  items: FolderKanjiItem[];
  deletedFolderIds: DeletedTombstone[];
  deletedItemIds: DeletedTombstone[];
  vocabFolders: VocabFolder[];
  vocabCards: VocabCard[];
  deletedVocabFolderIds: DeletedTombstone[];
  deletedVocabCardIds: DeletedTombstone[];
}): Promise<{
  ok: boolean;
  syncVersion: number;
  syncedAt: number;
  dataHash: string;
  folders: StudyFolder[];
  items: FolderKanjiItem[];
  vocabFolders: VocabFolder[];
  vocabCards: VocabCard[];
}> {
  // Unified endpoint for Vercel Hobby function cap (legacy: '/api/sync/merge')
  return authorizedFetch('/api/sync?action=merge', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function apiForcePushSync(payload: {
  folders: StudyFolder[];
  items: FolderKanjiItem[];
  vocabFolders: VocabFolder[];
  vocabCards: VocabCard[];
}): Promise<{
  ok: boolean;
  syncVersion: number;
  syncedAt: number;
  dataHash: string;
  deckCount: number;
  cardCount: number;
  vocabDeckCount: number;
  vocabCardCount: number;
}> {
  // Unified endpoint for Vercel Hobby function cap (legacy: '/api/sync/push')
  return authorizedFetch('/api/sync?action=push', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function apiForcePullSync(): Promise<CloudSnapshot> {
  // Unified endpoint for Vercel Hobby function cap (legacy: '/api/sync/pull')
  return authorizedFetch(`/api/sync?action=pull&_t=${Date.now()}`, {
    method: 'GET',
  });
}
