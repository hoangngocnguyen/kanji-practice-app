import {
  CardExampleSentence,
  CompoundWordCard,
  FolderKanjiItem,
  SrsState,
  StudyFolder,
} from '../types/deck';
import { VocabCard, VocabExampleSentence, VocabFolder } from '../types/vocab';
import {
  DeletedCompoundTombstone,
  DeletedTombstone,
  MergeSummaryStats,
  PendingMergeDraft,
  SyncCollisionItem,
} from '../services/syncService';

export interface ThreeWayMergeInput {
  base: {
    folders: StudyFolder[];
    items: FolderKanjiItem[];
    vocabFolders?: VocabFolder[];
    vocabCards?: VocabCard[];
  } | null;
  local: {
    folders: StudyFolder[];
    items: FolderKanjiItem[];
    vocabFolders: VocabFolder[];
    vocabCards: VocabCard[];
  };
  cloud: {
    folders: StudyFolder[];
    items: FolderKanjiItem[];
    vocabFolders: VocabFolder[];
    vocabCards: VocabCard[];
  };
  tombstones: {
    deletedFolderIds: DeletedTombstone[];
    deletedItemIds: DeletedTombstone[];
    deletedCompoundKeys: DeletedCompoundTombstone[];
    deletedVocabFolderIds?: DeletedTombstone[];
    deletedVocabCardIds?: DeletedTombstone[];
  };
}

export interface ThreeWayMergeResult {
  folders: StudyFolder[];
  items: FolderKanjiItem[];
  vocabFolders: VocabFolder[];
  vocabCards: VocabCard[];
  deletedFolderIdsToPush: DeletedTombstone[];
  deletedItemIdsToPush: DeletedTombstone[];
  deletedVocabFolderIdsToPush: DeletedTombstone[];
  deletedVocabCardIdsToPush: DeletedTombstone[];
  collisions: SyncCollisionItem[];
  stats: MergeSummaryStats;
}

function srsEqual(a?: Partial<SrsState> | null, b?: Partial<SrsState> | null): boolean {
  if (!a && !b) return true;
  if (!a || !b) return false;
  return (
    Number(a.dueAt || 0) === Number(b.dueAt || 0) &&
    Number(a.intervalMinutes || 0) === Number(b.intervalMinutes || 0) &&
    Number(a.easeFactor ?? 2.5) === Number(b.easeFactor ?? 2.5) &&
    Number(a.repetitions || 0) === Number(b.repetitions || 0) &&
    (a.lastRating || null) === (b.lastRating || null) &&
    Number(a.lastReviewedAt || 0) === Number(b.lastReviewedAt || 0)
  );
}

/**
 * Gộp trạng thái ôn tập SRS theo nguyên tắc Last-Write-Wins (ưu tiên lastReviewedAt gần nhất).
 */
export function mergeSrsState(
  localSrs: SrsState,
  cloudSrs: SrsState,
  baseSrs?: SrsState
): { state: SrsState; source: 'same' | 'local' | 'cloud' } {
  if (srsEqual(localSrs, cloudSrs)) {
    return { state: cloudSrs, source: 'same' };
  }

  if (baseSrs) {
    const localChanged = !srsEqual(localSrs, baseSrs);
    const cloudChanged = !srsEqual(cloudSrs, baseSrs);
    if (localChanged && !cloudChanged) {
      return { state: localSrs, source: 'local' };
    }
    if (!localChanged && cloudChanged) {
      return { state: cloudSrs, source: 'cloud' };
    }
  }

  const localReviewedAt = Number(localSrs.lastReviewedAt || 0);
  const cloudReviewedAt = Number(cloudSrs.lastReviewedAt || 0);

  if (localReviewedAt !== cloudReviewedAt) {
    return localReviewedAt > cloudReviewedAt
      ? { state: localSrs, source: 'local' }
      : { state: cloudSrs, source: 'cloud' };
  }

  const localReps = Number(localSrs.repetitions || 0);
  const cloudReps = Number(cloudSrs.repetitions || 0);
  if (localReps !== cloudReps) {
    return localReps > cloudReps
      ? { state: localSrs, source: 'local' }
      : { state: cloudSrs, source: 'cloud' };
  }

  return Number(localSrs.dueAt || 0) >= Number(cloudSrs.dueAt || 0)
    ? { state: localSrs, source: 'local' }
    : { state: cloudSrs, source: 'cloud' };
}

function folderMetaEqual(a: StudyFolder, b: StudyFolder): boolean {
  return (
    (a.parentId ?? null) === (b.parentId ?? null) &&
    a.name.trim() === b.name.trim() &&
    (a.description || '').trim() === (b.description || '').trim() &&
    Number(a.sortOrder || 0) === Number(b.sortOrder || 0) &&
    Boolean(a.isPublic) === Boolean(b.isPublic) &&
    (a.shareSlug || '') === (b.shareSlug || '')
  );
}

function vocabFolderMetaEqual(a: VocabFolder, b: VocabFolder): boolean {
  return (
    (a.parentId ?? null) === (b.parentId ?? null) &&
    a.name.trim() === b.name.trim() &&
    (a.description || '').trim() === (b.description || '').trim() &&
    (a.linkedKanjiFolderId ?? null) === (b.linkedKanjiFolderId ?? null) &&
    Number(a.sortOrder || 0) === Number(b.sortOrder || 0)
  );
}

function arrEqual(a: string[] | undefined, b: string[] | undefined): boolean {
  const aa = Array.isArray(a) ? a : [];
  const bb = Array.isArray(b) ? b : [];
  if (aa.length !== bb.length) return false;
  for (let i = 0; i < aa.length; i += 1) {
    if (aa[i] !== bb[i]) return false;
  }
  return true;
}

function examplesEqual(
  a: Array<CardExampleSentence | VocabExampleSentence> | undefined,
  b: Array<CardExampleSentence | VocabExampleSentence> | undefined
): boolean {
  const aa = Array.isArray(a) ? a : [];
  const bb = Array.isArray(b) ? b : [];
  if (aa.length !== bb.length) return false;
  for (let i = 0; i < aa.length; i += 1) {
    if (
      (aa[i].jp || '').trim() !== (bb[i].jp || '').trim() ||
      (aa[i].kana || '').trim() !== (bb[i].kana || '').trim() ||
      (aa[i].vi || '').trim() !== (bb[i].vi || '').trim()
    ) {
      return false;
    }
  }
  return true;
}

function normalizeCardMode(mode?: string): 'one-way' | 'both' {
  return mode === 'both' ? 'both' : 'one-way';
}

function mergeOptionalReverseSrs(
  localRev: SrsState | undefined,
  cloudRev: SrsState | undefined,
  baseRev: SrsState | undefined,
  stats: MergeSummaryStats
): SrsState | undefined {
  if (!localRev && !cloudRev) return undefined;
  if (localRev && !cloudRev) {
    if (!srsEqual(localRev, baseRev)) {
      stats.srsKeptFromLocal += 1;
    }
    return localRev;
  }
  if (!localRev && cloudRev) {
    if (!srsEqual(cloudRev, baseRev)) {
      stats.srsUpdatedFromCloud += 1;
    }
    return cloudRev;
  }
  const res = mergeSrsState(localRev!, cloudRev!, baseRev);
  if (res.source === 'cloud' && !srsEqual(localRev, cloudRev)) {
    stats.srsUpdatedFromCloud += 1;
  } else if (res.source === 'local' && !srsEqual(localRev, cloudRev)) {
    stats.srsKeptFromLocal += 1;
  }
  return res.state;
}

function kanjiFieldsEqual(a: FolderKanjiItem, b: FolderKanjiItem): boolean {
  return (
    a.folderId === b.folderId &&
    a.kanji === b.kanji &&
    (a.hanViet || '') === (b.hanViet || '') &&
    normalizeCardMode(a.cardMode) === normalizeCardMode(b.cardMode) &&
    arrEqual(a.onReadings, b.onReadings) &&
    arrEqual(a.kunReadings, b.kunReadings) &&
    arrEqual(a.meanings, b.meanings) &&
    (a.strokeCount ?? null) === (b.strokeCount ?? null) &&
    examplesEqual(a.examples, b.examples)
  );
}

function vocabCardFieldsEqual(a: VocabCard, b: VocabCard): boolean {
  return (
    a.folderId === b.folderId &&
    a.word.trim() === b.word.trim() &&
    (a.reading || '').trim() === (b.reading || '').trim() &&
    (a.meaning || '').trim() === (b.meaning || '').trim() &&
    (a.partOfSpeech || '').trim() === (b.partOfSpeech || '').trim() &&
    (a.hanViet || '').trim() === (b.hanViet || '').trim() &&
    (a.note || '').trim() === (b.note || '').trim() &&
    normalizeCardMode(a.cardMode) === normalizeCardMode(b.cardMode) &&
    examplesEqual(a.examples, b.examples)
  );
}

function compoundFieldsEqual(a: CompoundWordCard, b: CompoundWordCard): boolean {
  return (
    a.word.trim() === b.word.trim() &&
    (a.reading || '').trim() === (b.reading || '').trim() &&
    (a.hanViet || '').trim() === (b.hanViet || '').trim() &&
    (a.meaning || '').trim() === (b.meaning || '').trim() &&
    normalizeCardMode(a.cardMode) === normalizeCardMode(b.cardMode) &&
    examplesEqual(a.examples, b.examples)
  );
}

function hasCompoundActivitySinceBase(
  item: FolderKanjiItem,
  baseItem: FolderKanjiItem | undefined
): boolean {
  const currentList = item.compoundWords || [];
  const baseList = baseItem?.compoundWords || [];
  if (currentList.length !== baseList.length) return true;
  const baseByWord = new Map(baseList.map((cw) => [cw.word.trim(), cw]));
  for (const cw of currentList) {
    const bw = baseByWord.get(cw.word.trim());
    if (!bw) return true;
    if (
      !compoundFieldsEqual(cw, bw) ||
      !srsEqual(cw.srsState, bw.srsState) ||
      !srsEqual(cw.reverseSrsState, bw.reverseSrsState)
    ) {
      return true;
    }
  }
  return false;
}

function hasItemActivitySinceBase(
  item: FolderKanjiItem,
  baseItem: FolderKanjiItem | undefined
): boolean {
  if (!baseItem) return true;
  if (!kanjiFieldsEqual(item, baseItem)) return true;
  if (!srsEqual(item.srsState, baseItem.srsState)) return true;
  if (!srsEqual(item.reverseSrsState, baseItem.reverseSrsState)) return true;
  return hasCompoundActivitySinceBase(item, baseItem);
}

function hasVocabCardActivitySinceBase(
  card: VocabCard,
  baseCard: VocabCard | undefined
): boolean {
  if (!baseCard) return true;
  if (!vocabCardFieldsEqual(card, baseCard)) return true;
  if (!srsEqual(card.srsState, baseCard.srsState)) return true;
  return !srsEqual(card.reverseSrsState, baseCard.reverseSrsState);
}

function mergeCompoundWordLists(
  baseWords: CompoundWordCard[] | undefined,
  localWords: CompoundWordCard[] | undefined,
  cloudWords: CompoundWordCard[] | undefined,
  deletedWordTombstones: DeletedCompoundTombstone[],
  stats: MergeSummaryStats
): CompoundWordCard[] {
  const bList = baseWords || [];
  const lList = localWords || [];
  const cList = cloudWords || [];

  const deletedWordSet = new Set(deletedWordTombstones.map((d) => d.word.trim()));
  const deletedWordIdSet = new Set(deletedWordTombstones.map((d) => d.wordId));

  const bMap = new Map<string, CompoundWordCard>();
  bList.forEach((cw) => bMap.set(cw.word.trim(), cw));

  const lMap = new Map<string, CompoundWordCard>();
  lList.forEach((cw) => lMap.set(cw.word.trim(), cw));

  const cMap = new Map<string, CompoundWordCard>();
  cList.forEach((cw) => cMap.set(cw.word.trim(), cw));

  const allWords = new Set<string>([
    ...cList.map((w) => w.word.trim()),
    ...lList.map((w) => w.word.trim()),
    ...bList.map((w) => w.word.trim()),
  ]);

  const merged: CompoundWordCard[] = [];

  for (const wordKey of allWords) {
    if (!wordKey) continue;
    const b = bMap.get(wordKey);
    const l = lMap.get(wordKey);
    const c = cMap.get(wordKey);
    const locallyDeleted =
      deletedWordSet.has(wordKey) || (c ? deletedWordIdSet.has(c.id) : false);

    if (l && c) {
      let chosenMeta = c;
      if (b) {
        const lChanged = !compoundFieldsEqual(l, b);
        const cChanged = !compoundFieldsEqual(c, b);
        if (lChanged && !cChanged) {
          chosenMeta = l;
        } else if (lChanged && cChanged && !compoundFieldsEqual(l, c)) {
          chosenMeta = (l.updatedAt || 0) > (c.updatedAt || 0) ? l : c;
        }
      } else if (!compoundFieldsEqual(l, c)) {
        chosenMeta = (l.updatedAt || 0) > (c.updatedAt || 0) ? l : c;
      }

      const srsRes = mergeSrsState(l.srsState, c.srsState, b?.srsState);
      if (srsRes.source === 'cloud' && !srsEqual(l.srsState, c.srsState)) {
        stats.srsUpdatedFromCloud += 1;
      } else if (srsRes.source === 'local' && !srsEqual(l.srsState, c.srsState)) {
        stats.srsKeptFromLocal += 1;
      }

      const resolvedExamples =
        chosenMeta.examples && chosenMeta.examples.length > 0
          ? chosenMeta.examples
          : l.examples && l.examples.length > 0
          ? l.examples
          : c.examples;

      const resolvedReverseSrs = mergeOptionalReverseSrs(
        l.reverseSrsState,
        c.reverseSrsState,
        b?.reverseSrsState,
        stats
      );

      merged.push({
        ...chosenMeta,
        id: c.id || l.id,
        ...(chosenMeta.cardMode === 'both' ? { cardMode: 'both' as const } : {}),
        ...(resolvedExamples && resolvedExamples.length > 0
          ? { examples: resolvedExamples }
          : {}),
        srsState: srsRes.state,
        ...(resolvedReverseSrs ? { reverseSrsState: resolvedReverseSrs } : {}),
        updatedAt: Math.max(l.updatedAt || 0, c.updatedAt || 0) || undefined,
      });
    } else if (l && !c) {
      if (b) {
        const localEdited =
          !compoundFieldsEqual(l, b) ||
          !srsEqual(l.srsState, b.srsState) ||
          !srsEqual(l.reverseSrsState, b.reverseSrsState);
        if (localEdited) {
          merged.push(l);
        } else {
          stats.deletedCleanly += 1;
        }
      } else {
        merged.push(l);
      }
    } else if (!l && c) {
      if (locallyDeleted || b) {
        const cloudEdited = b
          ? !compoundFieldsEqual(c, b) ||
            !srsEqual(c.srsState, b.srsState) ||
            !srsEqual(c.reverseSrsState, b.reverseSrsState)
          : false;
        if (cloudEdited) {
          merged.push(c);
          stats.srsUpdatedFromCloud += 1;
        } else {
          stats.deletedCleanly += 1;
        }
      } else {
        merged.push(c);
      }
    }
  }

  return merged;
}

function mergeTwoKanjiItems(
  baseItem: FolderKanjiItem | undefined,
  localItem: FolderKanjiItem,
  cloudItem: FolderKanjiItem,
  deletedCompoundKeys: DeletedCompoundTombstone[],
  stats: MergeSummaryStats
): FolderKanjiItem {
  let metaSource = cloudItem;
  if (baseItem) {
    const lChanged = !kanjiFieldsEqual(localItem, baseItem);
    const cChanged = !kanjiFieldsEqual(cloudItem, baseItem);
    if (lChanged && !cChanged) {
      metaSource = localItem;
    } else if (lChanged && cChanged && !kanjiFieldsEqual(localItem, cloudItem)) {
      metaSource =
        (localItem.updatedAt || localItem.createdAt || 0) >
        (cloudItem.updatedAt || cloudItem.createdAt || 0)
          ? localItem
          : cloudItem;
    }
  } else if (!kanjiFieldsEqual(localItem, cloudItem)) {
    metaSource =
      (localItem.updatedAt || localItem.createdAt || 0) >
      (cloudItem.updatedAt || cloudItem.createdAt || 0)
        ? localItem
        : cloudItem;
  }

  const srsRes = mergeSrsState(
    localItem.srsState,
    cloudItem.srsState,
    baseItem?.srsState
  );
  if (srsRes.source === 'cloud' && !srsEqual(localItem.srsState, cloudItem.srsState)) {
    stats.srsUpdatedFromCloud += 1;
  } else if (srsRes.source === 'local' && !srsEqual(localItem.srsState, cloudItem.srsState)) {
    stats.srsKeptFromLocal += 1;
  }

  const relevantTombstones = deletedCompoundKeys.filter(
    (d) => d.itemId === localItem.id || d.itemId === cloudItem.id
  );

  const mergedCompounds = mergeCompoundWordLists(
    baseItem?.compoundWords,
    localItem.compoundWords,
    cloudItem.compoundWords,
    relevantTombstones,
    stats
  );

  const resolvedItemExamples =
    metaSource.examples && metaSource.examples.length > 0
      ? metaSource.examples
      : localItem.examples && localItem.examples.length > 0
      ? localItem.examples
      : cloudItem.examples;

  const resolvedReverseSrs = mergeOptionalReverseSrs(
    localItem.reverseSrsState,
    cloudItem.reverseSrsState,
    baseItem?.reverseSrsState,
    stats
  );

  return {
    ...metaSource,
    id: cloudItem.id || localItem.id,
    folderId: metaSource.folderId,
    hanViet: metaSource.hanViet || localItem.hanViet || cloudItem.hanViet,
    onReadings:
      metaSource.onReadings?.length > 0
        ? metaSource.onReadings
        : localItem.onReadings?.length > 0
        ? localItem.onReadings
        : cloudItem.onReadings || [],
    kunReadings:
      metaSource.kunReadings?.length > 0
        ? metaSource.kunReadings
        : localItem.kunReadings?.length > 0
        ? localItem.kunReadings
        : cloudItem.kunReadings || [],
    meanings:
      metaSource.meanings?.length > 0
        ? metaSource.meanings
        : localItem.meanings?.length > 0
        ? localItem.meanings
        : cloudItem.meanings || [],
    strokeCount:
      metaSource.strokeCount ?? localItem.strokeCount ?? cloudItem.strokeCount,
    ...(metaSource.cardMode === 'both' ? { cardMode: 'both' as const } : {}),
    ...(resolvedItemExamples && resolvedItemExamples.length > 0
      ? { examples: resolvedItemExamples }
      : {}),
    srsState: srsRes.state,
    ...(resolvedReverseSrs ? { reverseSrsState: resolvedReverseSrs } : {}),
    compoundWords: mergedCompounds,
    createdAt: Math.min(
      localItem.createdAt || Date.now(),
      cloudItem.createdAt || Date.now()
    ),
    updatedAt:
      Math.max(localItem.updatedAt || 0, cloudItem.updatedAt || 0) || undefined,
  };
}

function mergeVocabExampleLists(
  baseExamples: VocabExampleSentence[] | undefined,
  localExamples: VocabExampleSentence[] | undefined,
  cloudExamples: VocabExampleSentence[] | undefined,
  localNewer: boolean
): VocabExampleSentence[] {
  const lList = Array.isArray(localExamples) ? localExamples : [];
  const cList = Array.isArray(cloudExamples) ? cloudExamples : [];
  if (baseExamples) {
    const lChanged = !examplesEqual(lList, baseExamples);
    const cChanged = !examplesEqual(cList, baseExamples);
    if (lChanged && !cChanged) return lList;
    if (!lChanged && cChanged) return cList;
    if (!lChanged && !cChanged) return cList;
  }
  const seen = new Set<string>();
  const primary = localNewer ? lList : cList;
  const secondary = localNewer ? cList : lList;
  const merged: VocabExampleSentence[] = [];
  for (const ex of [...primary, ...secondary]) {
    const key = (ex.jp || '').trim();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    merged.push(ex);
  }
  return merged;
}

function mergeTwoVocabCards(
  baseCard: VocabCard | undefined,
  localCard: VocabCard,
  cloudCard: VocabCard,
  stats: MergeSummaryStats
): VocabCard {
  const localNewer =
    (localCard.updatedAt || localCard.createdAt || 0) >
    (cloudCard.updatedAt || cloudCard.createdAt || 0);

  let metaSource = cloudCard;
  if (baseCard) {
    const lChanged = !vocabCardFieldsEqual(localCard, baseCard);
    const cChanged = !vocabCardFieldsEqual(cloudCard, baseCard);
    if (lChanged && !cChanged) {
      metaSource = localCard;
    } else if (lChanged && cChanged && !vocabCardFieldsEqual(localCard, cloudCard)) {
      metaSource = localNewer ? localCard : cloudCard;
    }
  } else if (!vocabCardFieldsEqual(localCard, cloudCard)) {
    metaSource = localNewer ? localCard : cloudCard;
  }

  const srsRes = mergeSrsState(
    localCard.srsState,
    cloudCard.srsState,
    baseCard?.srsState
  );
  if (srsRes.source === 'cloud' && !srsEqual(localCard.srsState, cloudCard.srsState)) {
    stats.srsUpdatedFromCloud += 1;
  } else if (srsRes.source === 'local' && !srsEqual(localCard.srsState, cloudCard.srsState)) {
    stats.srsKeptFromLocal += 1;
  }

  const mergedExamples = mergeVocabExampleLists(
    baseCard?.examples,
    localCard.examples,
    cloudCard.examples,
    localNewer
  );

  const resolvedReverseSrs = mergeOptionalReverseSrs(
    localCard.reverseSrsState,
    cloudCard.reverseSrsState,
    baseCard?.reverseSrsState,
    stats
  );

  return {
    ...metaSource,
    id: cloudCard.id || localCard.id,
    folderId: metaSource.folderId,
    word: metaSource.word || localCard.word || cloudCard.word,
    reading: metaSource.reading || localCard.reading || cloudCard.reading || '',
    meaning: metaSource.meaning || localCard.meaning || cloudCard.meaning || '',
    partOfSpeech:
      metaSource.partOfSpeech || localCard.partOfSpeech || cloudCard.partOfSpeech,
    hanViet: metaSource.hanViet || localCard.hanViet || cloudCard.hanViet,
    note: metaSource.note || localCard.note || cloudCard.note,
    ...(metaSource.cardMode === 'both' ? { cardMode: 'both' as const } : {}),
    examples: mergedExamples,
    srsState: srsRes.state,
    ...(resolvedReverseSrs ? { reverseSrsState: resolvedReverseSrs } : {}),
    createdAt: Math.min(
      localCard.createdAt || Date.now(),
      cloudCard.createdAt || Date.now()
    ),
    updatedAt: Math.max(
      localCard.updatedAt || localCard.createdAt || Date.now(),
      cloudCard.updatedAt || cloudCard.createdAt || Date.now()
    ),
  };
}

function buildFolderIdRemap<T extends { id: string; parentId: string | null; name: string }>(
  localList: T[],
  cloudList: T[]
): Map<string, string> {
  const remap = new Map<string, string>();
  const cloudByParentAndName = new Map<string, T>();
  const mapFolderKey = (parentId: string | null, name: string) =>
    `${parentId || '__ROOT__'}::${name.trim().toLowerCase()}`;

  const remapParent = (pid: string | null): string | null =>
    pid ? remap.get(pid) || pid : null;

  const cloudIdSet = new Set(cloudList.map((f) => f.id));
  cloudList.forEach((cf) => {
    cloudByParentAndName.set(mapFolderKey(cf.parentId ?? null, cf.name), cf);
  });

  let progressed = true;
  const processed = new Set<string>();
  while (progressed) {
    progressed = false;
    for (const lf of localList) {
      if (processed.has(lf.id)) continue;
      if (cloudIdSet.has(lf.id)) {
        processed.add(lf.id);
        progressed = true;
        continue;
      }
      const parentResolved =
        lf.parentId === null ||
        processed.has(lf.parentId) ||
        cloudIdSet.has(lf.parentId);
      if (!parentResolved) continue;

      const mappedParent = remapParent(lf.parentId ?? null);
      const match = cloudByParentAndName.get(mapFolderKey(mappedParent, lf.name));
      if (match && !localList.some((x) => x.id === match.id)) {
        remap.set(lf.id, match.id);
      }
      processed.add(lf.id);
      progressed = true;
    }
  }
  return remap;
}

/**
 * Thực hiện gộp 3 chiều (Git-Style 3-Way Merge) hợp nhất cho cả Kanji lẫn Từ vựng.
 * Tự động gộp các phần không đụng độ và chỉ tách riêng các mục đụng độ thực sự (Delete-vs-Edit).
 */
export function threeWayMergeDecks(input: ThreeWayMergeInput): ThreeWayMergeResult {
  const { base, local, cloud, tombstones } = input;

  const stats: MergeSummaryStats = {
    addedFromCloud: 0,
    addedFromLocal: 0,
    srsUpdatedFromCloud: 0,
    srsKeptFromLocal: 0,
    deletedCleanly: 0,
  };

  const baseFolders = base?.folders || [];
  const baseItems = base?.items || [];
  const baseVocabFolders = base?.vocabFolders || [];
  const baseVocabCards = base?.vocabCards || [];

  const deletedFolderMap = new Map(tombstones.deletedFolderIds.map((d) => [d.id, d]));
  const deletedItemMap = new Map(tombstones.deletedItemIds.map((d) => [d.id, d]));
  const deletedVocabFolderMap = new Map(
    (tombstones.deletedVocabFolderIds || []).map((d) => [d.id, d])
  );
  const deletedVocabCardMap = new Map(
    (tombstones.deletedVocabCardIds || []).map((d) => [d.id, d])
  );

  // Remap unlinked folders when no previous baseline snapshot exists
  const folderIdRemap = !base
    ? buildFolderIdRemap(local.folders, cloud.folders)
    : new Map<string, string>();
  const vocabFolderIdRemap = !base
    ? buildFolderIdRemap(local.vocabFolders || [], cloud.vocabFolders || [])
    : new Map<string, string>();

  const normalizedLocalFolders = local.folders.map((lf) => ({
    ...lf,
    id: folderIdRemap.get(lf.id) || lf.id,
    parentId: lf.parentId ? folderIdRemap.get(lf.parentId) || lf.parentId : null,
  }));

  const normalizedLocalItems = local.items.map((it) => ({
    ...it,
    folderId: folderIdRemap.get(it.folderId) || it.folderId,
  }));

  const bFolderMap = new Map(baseFolders.map((f) => [f.id, f]));
  const lFolderMap = new Map(normalizedLocalFolders.map((f) => [f.id, f]));
  const cFolderMap = new Map(cloud.folders.map((f) => [f.id, f]));

  const bItemMap = new Map(baseItems.map((it) => [it.id, it]));
  const lItemMap = new Map(normalizedLocalItems.map((it) => [it.id, it]));
  const cItemMap = new Map(cloud.items.map((it) => [it.id, it]));

  const folderIds = new Set<string>([
    ...cloud.folders.map((f) => f.id),
    ...normalizedLocalFolders.map((f) => f.id),
    ...baseFolders.map((f) => f.id),
  ]);

  const mergedFolders: StudyFolder[] = [];
  const deletedFolderIdsToPush: DeletedTombstone[] = [];
  const deletedItemIdsToPush: DeletedTombstone[] = [];
  const deletedVocabFolderIdsToPush: DeletedTombstone[] = [];
  const deletedVocabCardIdsToPush: DeletedTombstone[] = [];
  const collisions: SyncCollisionItem[] = [];
  const collisionFolderIds = new Set<string>();

  const itemsInFolderLocal = new Map<string, FolderKanjiItem[]>();
  normalizedLocalItems.forEach((it) => {
    const arr = itemsInFolderLocal.get(it.folderId) || [];
    arr.push(it);
    itemsInFolderLocal.set(it.folderId, arr);
  });

  const itemsInFolderCloud = new Map<string, FolderKanjiItem[]>();
  cloud.items.forEach((it) => {
    const arr = itemsInFolderCloud.get(it.folderId) || [];
    arr.push(it);
    itemsInFolderCloud.set(it.folderId, arr);
  });

  const didLocalModifyInsideFolder = (folderId: string): boolean => {
    const lCards = itemsInFolderLocal.get(folderId) || [];
    for (const lc of lCards) {
      if (hasItemActivitySinceBase(lc, bItemMap.get(lc.id))) return true;
    }
    return false;
  };

  const didCloudModifyInsideFolder = (folderId: string): boolean => {
    const cCards = itemsInFolderCloud.get(folderId) || [];
    for (const cc of cCards) {
      if (hasItemActivitySinceBase(cc, bItemMap.get(cc.id))) return true;
    }
    return false;
  };

  // 1. Merge Kanji Folders
  for (const fid of folderIds) {
    const b = bFolderMap.get(fid);
    const l = lFolderMap.get(fid);
    const c = cFolderMap.get(fid);
    const deletedLocally = deletedFolderMap.has(fid);

    if (l && c) {
      let chosen = c;
      if (b) {
        const lChanged = !folderMetaEqual(l, b);
        const cChanged = !folderMetaEqual(c, b);
        if (lChanged && !cChanged) {
          chosen = l;
        } else if (lChanged && cChanged && !folderMetaEqual(l, c)) {
          chosen = (l.updatedAt || 0) > (c.updatedAt || 0) ? l : c;
        }
      } else if (!folderMetaEqual(l, c)) {
        chosen = (l.updatedAt || 0) > (c.updatedAt || 0) ? l : c;
      }
      mergedFolders.push(chosen);
    } else if (l && !c) {
      if (b) {
        const localTouchedFolder =
          !folderMetaEqual(l, b) || didLocalModifyInsideFolder(fid);
        if (localTouchedFolder) {
          collisionFolderIds.add(fid);
          collisions.push({
            key: `folder:${fid}`,
            entityType: 'folder',
            id: fid,
            label: `Thư mục Kanji "${l.name}"`,
            subLabel: `${(itemsInFolderLocal.get(fid) || []).length} chữ Kanji trên máy`,
            collisionType: 'deleted_cloud_modified_locally',
            localDescription: 'Máy này có thêm/sửa thẻ hoặc vừa cập nhật thư mục.',
            cloudDescription: 'Thiết bị khác đã xóa thư mục này khỏi Cloud.',
            keepCandidateFolder: l,
          });
        } else {
          stats.deletedCleanly += 1;
        }
      } else {
        mergedFolders.push(l);
        stats.addedFromLocal += 1;
      }
    } else if (!l && c) {
      if (deletedLocally || b) {
        const cloudTouchedFolder = b
          ? !folderMetaEqual(c, b) || didCloudModifyInsideFolder(fid)
          : didCloudModifyInsideFolder(fid);
        if (cloudTouchedFolder) {
          collisionFolderIds.add(fid);
          collisions.push({
            key: `folder:${fid}`,
            entityType: 'folder',
            id: fid,
            label: `Thư mục Kanji "${c.name}"`,
            subLabel: `${(itemsInFolderCloud.get(fid) || []).length} chữ Kanji trên Cloud`,
            collisionType: 'deleted_locally_modified_cloud',
            localDescription: 'Bạn đã xóa thư mục này trên máy.',
            cloudDescription: 'Thiết bị khác đã thêm/sửa hoặc ôn tập thẻ bên trong.',
            keepCandidateFolder: c,
          });
        } else {
          deletedFolderIdsToPush.push(
            deletedFolderMap.get(fid) || { id: fid, deletedAt: Date.now() }
          );
          stats.deletedCleanly += 1;
        }
      } else {
        mergedFolders.push(c);
        stats.addedFromCloud += 1;
      }
    }
  }

  const survivingFolderIds = new Set(mergedFolders.map((f) => f.id));
  const sanitizedFolders = mergedFolders.map((f) => {
    const parentId =
      f.parentId && f.parentId !== f.id && survivingFolderIds.has(f.parentId)
        ? f.parentId
        : null;
    return { ...f, parentId };
  });

  // 2. Merge Kanji Items
  const matchedLocalIds = new Set<string>();
  const localNewByFolderAndKanji = new Map<string, FolderKanjiItem>();
  for (const lf of normalizedLocalItems) {
    if (!cItemMap.has(lf.id) && !bItemMap.has(lf.id)) {
      localNewByFolderAndKanji.set(`${lf.folderId}::${lf.kanji}`, lf);
    }
  }

  const pairedCloudWithLocal = new Map<string, FolderKanjiItem>();
  for (const ci of cloud.items) {
    if (!lItemMap.has(ci.id) && !bItemMap.has(ci.id)) {
      const localMatch = localNewByFolderAndKanji.get(`${ci.folderId}::${ci.kanji}`);
      if (localMatch) {
        pairedCloudWithLocal.set(ci.id, localMatch);
        matchedLocalIds.add(localMatch.id);
      }
    }
  }

  const itemIds = new Set<string>([
    ...cloud.items.map((it) => it.id),
    ...normalizedLocalItems.map((it) => it.id),
    ...baseItems.map((it) => it.id),
  ]);

  const mergedItems: FolderKanjiItem[] = [];
  const folderNameLookup = new Map<string, string>();
  sanitizedFolders.forEach((f) => folderNameLookup.set(f.id, f.name));
  normalizedLocalFolders.forEach((f) => {
    if (!folderNameLookup.has(f.id)) folderNameLookup.set(f.id, f.name);
  });
  cloud.folders.forEach((f) => {
    if (!folderNameLookup.has(f.id)) folderNameLookup.set(f.id, f.name);
  });

  for (const itemId of itemIds) {
    if (matchedLocalIds.has(itemId)) {
      continue;
    }

    const b = bItemMap.get(itemId);
    const l = lItemMap.get(itemId) || pairedCloudWithLocal.get(itemId);
    const c = cItemMap.get(itemId);
    const deletedLocally = deletedItemMap.has(itemId);

    if (l && c) {
      const mergedItem = mergeTwoKanjiItems(
        b,
        l,
        c,
        tombstones.deletedCompoundKeys,
        stats
      );
      if (survivingFolderIds.has(mergedItem.folderId) || collisionFolderIds.has(mergedItem.folderId)) {
        mergedItems.push(mergedItem);
      }
    } else if (l && !c) {
      if (b) {
        if (collisionFolderIds.has(l.folderId)) {
          mergedItems.push(l);
        } else if (hasItemActivitySinceBase(l, b)) {
          collisions.push({
            key: `kanji:${l.id}`,
            entityType: 'kanji',
            id: l.id,
            label: `Chữ ${l.kanji}${l.hanViet ? ` (${l.hanViet})` : ''}`,
            subLabel: folderNameLookup.get(l.folderId) || 'Thư mục Kanji',
            collisionType: 'deleted_cloud_modified_locally',
            localDescription: 'Máy này vừa sửa, thêm từ ghép hoặc ôn tập chữ này.',
            cloudDescription: 'Thiết bị khác đã xóa chữ này khỏi Cloud.',
            keepCandidateItem: l,
          });
        } else {
          stats.deletedCleanly += 1;
        }
      } else {
        if (survivingFolderIds.has(l.folderId) || collisionFolderIds.has(l.folderId)) {
          mergedItems.push(l);
          stats.addedFromLocal += 1;
        }
      }
    } else if (!l && c) {
      if (deletedLocally || b) {
        if (collisionFolderIds.has(c.folderId)) {
          mergedItems.push(c);
        } else {
          const cloudModified = b ? hasItemActivitySinceBase(c, b) : false;
          if (cloudModified) {
            collisions.push({
              key: `kanji:${c.id}`,
              entityType: 'kanji',
              id: c.id,
              label: `Chữ ${c.kanji}${c.hanViet ? ` (${c.hanViet})` : ''}`,
              subLabel: folderNameLookup.get(c.folderId) || 'Thư mục Kanji',
              collisionType: 'deleted_locally_modified_cloud',
              localDescription: 'Bạn đã xóa chữ Kanji này trên máy.',
              cloudDescription: 'Thiết bị khác vừa cập nhật hoặc ôn tập chữ này.',
              keepCandidateItem: c,
            });
          } else {
            deletedItemIdsToPush.push(
              deletedItemMap.get(itemId) || { id: itemId, deletedAt: Date.now() }
            );
            stats.deletedCleanly += 1;
          }
        }
      } else {
        if (survivingFolderIds.has(c.folderId) || collisionFolderIds.has(c.folderId)) {
          mergedItems.push(c);
          stats.addedFromCloud += 1;
        }
      }
    }
  }

  // 3. Merge Vocab Folders
  const normalizedLocalVocabFolders = (local.vocabFolders || []).map((vf) => ({
    ...vf,
    id: vocabFolderIdRemap.get(vf.id) || vf.id,
    parentId: vf.parentId ? vocabFolderIdRemap.get(vf.parentId) || vf.parentId : null,
    linkedKanjiFolderId: vf.linkedKanjiFolderId
      ? folderIdRemap.get(vf.linkedKanjiFolderId) || vf.linkedKanjiFolderId
      : null,
  }));

  const normalizedLocalVocabCards = (local.vocabCards || []).map((vc) => ({
    ...vc,
    folderId: vocabFolderIdRemap.get(vc.folderId) || vc.folderId,
  }));

  const cloudVocabFolders = cloud.vocabFolders || [];
  const cloudVocabCards = cloud.vocabCards || [];

  const bVFolderMap = new Map(baseVocabFolders.map((f) => [f.id, f]));
  const lVFolderMap = new Map(normalizedLocalVocabFolders.map((f) => [f.id, f]));
  const cVFolderMap = new Map(cloudVocabFolders.map((f) => [f.id, f]));

  const bVCardMap = new Map(baseVocabCards.map((c) => [c.id, c]));
  const lVCardMap = new Map(normalizedLocalVocabCards.map((c) => [c.id, c]));
  const cVCardMap = new Map(cloudVocabCards.map((c) => [c.id, c]));

  const vocabFolderIds = new Set<string>([
    ...cloudVocabFolders.map((f) => f.id),
    ...normalizedLocalVocabFolders.map((f) => f.id),
    ...baseVocabFolders.map((f) => f.id),
  ]);

  const mergedVocabFolders: VocabFolder[] = [];
  const collisionVocabFolderIds = new Set<string>();

  const vocabCardsInFolderLocal = new Map<string, VocabCard[]>();
  normalizedLocalVocabCards.forEach((c) => {
    const arr = vocabCardsInFolderLocal.get(c.folderId) || [];
    arr.push(c);
    vocabCardsInFolderLocal.set(c.folderId, arr);
  });

  const vocabCardsInFolderCloud = new Map<string, VocabCard[]>();
  cloudVocabCards.forEach((c) => {
    const arr = vocabCardsInFolderCloud.get(c.folderId) || [];
    arr.push(c);
    vocabCardsInFolderCloud.set(c.folderId, arr);
  });

  const didLocalModifyInsideVocabFolder = (folderId: string): boolean => {
    const lCards = vocabCardsInFolderLocal.get(folderId) || [];
    for (const lc of lCards) {
      if (hasVocabCardActivitySinceBase(lc, bVCardMap.get(lc.id))) return true;
    }
    return false;
  };

  const didCloudModifyInsideVocabFolder = (folderId: string): boolean => {
    const cCards = vocabCardsInFolderCloud.get(folderId) || [];
    for (const cc of cCards) {
      if (hasVocabCardActivitySinceBase(cc, bVCardMap.get(cc.id))) return true;
    }
    return false;
  };

  for (const vfid of vocabFolderIds) {
    const b = bVFolderMap.get(vfid);
    const l = lVFolderMap.get(vfid);
    const c = cVFolderMap.get(vfid);
    const deletedLocally = deletedVocabFolderMap.has(vfid);

    if (l && c) {
      let chosen = c;
      if (b) {
        const lChanged = !vocabFolderMetaEqual(l, b);
        const cChanged = !vocabFolderMetaEqual(c, b);
        if (lChanged && !cChanged) {
          chosen = l;
        } else if (lChanged && cChanged && !vocabFolderMetaEqual(l, c)) {
          chosen = (l.updatedAt || 0) > (c.updatedAt || 0) ? l : c;
        }
      } else if (!vocabFolderMetaEqual(l, c)) {
        chosen = (l.updatedAt || 0) > (c.updatedAt || 0) ? l : c;
      }
      mergedVocabFolders.push(chosen);
    } else if (l && !c) {
      if (b) {
        const localTouched =
          !vocabFolderMetaEqual(l, b) || didLocalModifyInsideVocabFolder(vfid);
        if (localTouched) {
          collisionVocabFolderIds.add(vfid);
          collisions.push({
            key: `vocab_folder:${vfid}`,
            entityType: 'vocab_folder',
            id: vfid,
            label: `Chủ đề từ vựng "${l.name}"`,
            subLabel: `${(vocabCardsInFolderLocal.get(vfid) || []).length} từ vựng trên máy`,
            collisionType: 'deleted_cloud_modified_locally',
            localDescription: 'Máy này vừa cập nhật chủ đề hoặc sửa/ôn thẻ từ vựng.',
            cloudDescription: 'Thiết bị khác đã xóa chủ đề từ vựng này khỏi Cloud.',
            keepCandidateVocabFolder: l,
          });
        } else {
          stats.deletedCleanly += 1;
        }
      } else {
        mergedVocabFolders.push(l);
        stats.addedFromLocal += 1;
      }
    } else if (!l && c) {
      if (deletedLocally || b) {
        const cloudTouched = b
          ? !vocabFolderMetaEqual(c, b) || didCloudModifyInsideVocabFolder(vfid)
          : didCloudModifyInsideVocabFolder(vfid);
        if (cloudTouched) {
          collisionVocabFolderIds.add(vfid);
          collisions.push({
            key: `vocab_folder:${vfid}`,
            entityType: 'vocab_folder',
            id: vfid,
            label: `Chủ đề từ vựng "${c.name}"`,
            subLabel: `${(vocabCardsInFolderCloud.get(vfid) || []).length} từ vựng trên Cloud`,
            collisionType: 'deleted_locally_modified_cloud',
            localDescription: 'Bạn đã xóa chủ đề từ vựng này trên máy.',
            cloudDescription: 'Thiết bị khác vừa thêm/sửa hoặc ôn tập từ bên trong.',
            keepCandidateVocabFolder: c,
          });
        } else {
          deletedVocabFolderIdsToPush.push(
            deletedVocabFolderMap.get(vfid) || { id: vfid, deletedAt: Date.now() }
          );
          stats.deletedCleanly += 1;
        }
      } else {
        mergedVocabFolders.push(c);
        stats.addedFromCloud += 1;
      }
    }
  }

  const survivingVocabFolderIds = new Set(mergedVocabFolders.map((f) => f.id));
  const sanitizedVocabFolders = mergedVocabFolders.map((f) => ({
    ...f,
    parentId:
      f.parentId && f.parentId !== f.id && survivingVocabFolderIds.has(f.parentId)
        ? f.parentId
        : null,
  }));

  // 4. Merge Vocab Cards
  const matchedLocalVocabIds = new Set<string>();
  const localNewVocabByFolderAndWord = new Map<string, VocabCard>();
  for (const lc of normalizedLocalVocabCards) {
    if (!cVCardMap.has(lc.id) && !bVCardMap.has(lc.id)) {
      localNewVocabByFolderAndWord.set(
        `${lc.folderId}::${lc.word.trim().toLowerCase()}`,
        lc
      );
    }
  }

  const pairedCloudVocabWithLocal = new Map<string, VocabCard>();
  for (const cc of cloudVocabCards) {
    if (!lVCardMap.has(cc.id) && !bVCardMap.has(cc.id)) {
      const localMatch = localNewVocabByFolderAndWord.get(
        `${cc.folderId}::${cc.word.trim().toLowerCase()}`
      );
      if (localMatch) {
        pairedCloudVocabWithLocal.set(cc.id, localMatch);
        matchedLocalVocabIds.add(localMatch.id);
      }
    }
  }

  const vocabCardIds = new Set<string>([
    ...cloudVocabCards.map((c) => c.id),
    ...normalizedLocalVocabCards.map((c) => c.id),
    ...baseVocabCards.map((c) => c.id),
  ]);

  const mergedVocabCards: VocabCard[] = [];
  const vocabFolderNameLookup = new Map<string, string>();
  sanitizedVocabFolders.forEach((f) => vocabFolderNameLookup.set(f.id, f.name));
  normalizedLocalVocabFolders.forEach((f) => {
    if (!vocabFolderNameLookup.has(f.id)) vocabFolderNameLookup.set(f.id, f.name);
  });
  cloudVocabFolders.forEach((f) => {
    if (!vocabFolderNameLookup.has(f.id)) vocabFolderNameLookup.set(f.id, f.name);
  });

  for (const cardId of vocabCardIds) {
    if (matchedLocalVocabIds.has(cardId)) continue;

    const b = bVCardMap.get(cardId);
    const l = lVCardMap.get(cardId) || pairedCloudVocabWithLocal.get(cardId);
    const c = cVCardMap.get(cardId);
    const deletedLocally = deletedVocabCardMap.has(cardId);

    if (l && c) {
      const mergedCard = mergeTwoVocabCards(b, l, c, stats);
      if (
        survivingVocabFolderIds.has(mergedCard.folderId) ||
        collisionVocabFolderIds.has(mergedCard.folderId)
      ) {
        mergedVocabCards.push(mergedCard);
      }
    } else if (l && !c) {
      if (b) {
        if (collisionVocabFolderIds.has(l.folderId)) {
          mergedVocabCards.push(l);
        } else if (hasVocabCardActivitySinceBase(l, b)) {
          collisions.push({
            key: `vocab_card:${l.id}`,
            entityType: 'vocab_card',
            id: l.id,
            label: `Từ "${l.word}"${l.reading ? ` (${l.reading})` : ''}`,
            subLabel: vocabFolderNameLookup.get(l.folderId) || 'Chủ đề từ vựng',
            collisionType: 'deleted_cloud_modified_locally',
            localDescription: 'Máy này vừa sửa nghĩa, thêm ví dụ hoặc ôn tập từ này.',
            cloudDescription: 'Thiết bị khác đã xóa từ vựng này khỏi Cloud.',
            keepCandidateVocabCard: l,
          });
        } else {
          stats.deletedCleanly += 1;
        }
      } else {
        if (
          survivingVocabFolderIds.has(l.folderId) ||
          collisionVocabFolderIds.has(l.folderId)
        ) {
          mergedVocabCards.push(l);
          stats.addedFromLocal += 1;
        }
      }
    } else if (!l && c) {
      if (deletedLocally || b) {
        if (collisionVocabFolderIds.has(c.folderId)) {
          mergedVocabCards.push(c);
        } else {
          const cloudModified = b ? hasVocabCardActivitySinceBase(c, b) : false;
          if (cloudModified) {
            collisions.push({
              key: `vocab_card:${c.id}`,
              entityType: 'vocab_card',
              id: c.id,
              label: `Từ "${c.word}"${c.reading ? ` (${c.reading})` : ''}`,
              subLabel: vocabFolderNameLookup.get(c.folderId) || 'Chủ đề từ vựng',
              collisionType: 'deleted_locally_modified_cloud',
              localDescription: 'Bạn đã xóa từ vựng này trên máy.',
              cloudDescription: 'Thiết bị khác vừa cập nhật hoặc ôn tập từ này.',
              keepCandidateVocabCard: c,
            });
          } else {
            deletedVocabCardIdsToPush.push(
              deletedVocabCardMap.get(cardId) || { id: cardId, deletedAt: Date.now() }
            );
            stats.deletedCleanly += 1;
          }
        }
      } else {
        if (
          survivingVocabFolderIds.has(c.folderId) ||
          collisionVocabFolderIds.has(c.folderId)
        ) {
          mergedVocabCards.push(c);
          stats.addedFromCloud += 1;
        }
      }
    }
  }

  return {
    folders: sanitizedFolders,
    items: mergedItems,
    vocabFolders: sanitizedVocabFolders,
    vocabCards: mergedVocabCards,
    deletedFolderIdsToPush,
    deletedItemIdsToPush,
    deletedVocabFolderIdsToPush,
    deletedVocabCardIdsToPush,
    collisions,
    stats,
  };
}

/**
 * Áp dụng lựa chọn giải quyết đụng độ của người dùng ('keep' | 'delete') lên bản nháp gộp hợp nhất.
 */
export function applyCollisionResolutions(
  draft: PendingMergeDraft,
  collisions: SyncCollisionItem[],
  resolutions: Record<string, 'keep' | 'delete'>
): {
  folders: StudyFolder[];
  items: FolderKanjiItem[];
  vocabFolders: VocabFolder[];
  vocabCards: VocabCard[];
  deletedFolderIds: DeletedTombstone[];
  deletedItemIds: DeletedTombstone[];
  deletedVocabFolderIds: DeletedTombstone[];
  deletedVocabCardIds: DeletedTombstone[];
} {
  const now = Date.now();
  const folders = [...draft.folders];
  const items = [...draft.items];
  const vocabFolders = [...(draft.vocabFolders || [])];
  const vocabCards = [...(draft.vocabCards || [])];
  const deletedFolderIds = [...draft.deletedFolderIds];
  const deletedItemIds = [...draft.deletedItemIds];
  const deletedVocabFolderIds = [...(draft.deletedVocabFolderIds || [])];
  const deletedVocabCardIds = [...(draft.deletedVocabCardIds || [])];

  const deletedFolderIdSet = new Set<string>(deletedFolderIds.map((d) => d.id));
  const deletedVocabFolderIdSet = new Set<string>(
    deletedVocabFolderIds.map((d) => d.id)
  );

  for (const col of collisions) {
    const choice = resolutions[col.key] || 'keep';

    if (col.entityType === 'folder') {
      if (choice === 'keep' && col.keepCandidateFolder) {
        if (!folders.some((f) => f.id === col.id)) {
          folders.push(col.keepCandidateFolder);
        }
      } else {
        deletedFolderIdSet.add(col.id);
        if (!deletedFolderIds.some((d) => d.id === col.id)) {
          deletedFolderIds.push({ id: col.id, deletedAt: now });
        }
      }
    } else if (col.entityType === 'kanji') {
      if (choice === 'keep' && col.keepCandidateItem) {
        if (!items.some((it) => it.id === col.id)) {
          items.push(col.keepCandidateItem);
        }
      } else {
        if (!deletedItemIds.some((d) => d.id === col.id)) {
          deletedItemIds.push({ id: col.id, deletedAt: now });
        }
      }
    } else if (col.entityType === 'vocab_folder') {
      if (choice === 'keep' && col.keepCandidateVocabFolder) {
        if (!vocabFolders.some((f) => f.id === col.id)) {
          vocabFolders.push(col.keepCandidateVocabFolder);
        }
      } else {
        deletedVocabFolderIdSet.add(col.id);
        if (!deletedVocabFolderIds.some((d) => d.id === col.id)) {
          deletedVocabFolderIds.push({ id: col.id, deletedAt: now });
        }
      }
    } else if (col.entityType === 'vocab_card') {
      if (choice === 'keep' && col.keepCandidateVocabCard) {
        if (!vocabCards.some((c) => c.id === col.id)) {
          vocabCards.push(col.keepCandidateVocabCard);
        }
      } else {
        if (!deletedVocabCardIds.some((d) => d.id === col.id)) {
          deletedVocabCardIds.push({ id: col.id, deletedAt: now });
        }
      }
    }
  }

  const validFolderIds = new Set(
    folders.filter((f) => !deletedFolderIdSet.has(f.id)).map((f) => f.id)
  );

  const finalFolders = folders
    .filter((f) => validFolderIds.has(f.id))
    .map((f) => ({
      ...f,
      parentId:
        f.parentId && f.parentId !== f.id && validFolderIds.has(f.parentId)
          ? f.parentId
          : null,
    }));

  const deletedItemSet = new Set(deletedItemIds.map((d) => d.id));
  const finalItems = items.filter(
    (it) => validFolderIds.has(it.folderId) && !deletedItemSet.has(it.id)
  );

  const validVocabFolderIds = new Set(
    vocabFolders
      .filter((f) => !deletedVocabFolderIdSet.has(f.id))
      .map((f) => f.id)
  );

  const finalVocabFolders = vocabFolders
    .filter((f) => validVocabFolderIds.has(f.id))
    .map((f) => ({
      ...f,
      parentId:
        f.parentId && f.parentId !== f.id && validVocabFolderIds.has(f.parentId)
          ? f.parentId
          : null,
    }));

  const deletedVocabCardSet = new Set(deletedVocabCardIds.map((d) => d.id));
  const finalVocabCards = vocabCards.filter(
    (c) => validVocabFolderIds.has(c.folderId) && !deletedVocabCardSet.has(c.id)
  );

  return {
    folders: finalFolders,
    items: finalItems,
    vocabFolders: finalVocabFolders,
    vocabCards: finalVocabCards,
    deletedFolderIds,
    deletedItemIds,
    deletedVocabFolderIds,
    deletedVocabCardIds,
  };
}
