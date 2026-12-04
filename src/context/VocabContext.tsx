import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  CardReviewDirection,
  CardStudyMode,
  FolderKanjiItem,
  SrsConfig,
  SrsRating,
  SrsState,
} from '../types/deck';
import {
  VocabCard,
  VocabDeckExportBundle,
  VocabExampleSentence,
  VocabFolder,
  VocabReviewItem,
} from '../types/vocab';
import {
  calculateNextSrsState,
  createInitialSrsState,
  formatIntervalLabel,
} from '../utils/srsAlgorithm';
import {
  normalizeSearchVi,
  ParsedVocabExampleInput,
  ParsedVocabItemInput,
  stripAnkiClozeTags,
} from '../utils/vocabParser';
import { recordStudyReview } from '../services/studyStatsService';
import {
  loadLocalSrsConfig,
  SRS_CONFIG_UPDATED_EVENT,
} from '../services/srsConfigService';
import {
  publishVocabShareToCloud,
  unpublishFolderShareFromCloud,
} from '../utils/supabaseClient';
import { useAuth } from './AuthContext';

const STORAGE_VOCAB_FOLDERS_KEY = 'vocab_decks_folders_v1';
const STORAGE_VOCAB_CARDS_KEY = 'vocab_decks_cards_v1';
const STORAGE_VOCAB_SEEDED_KEY = 'vocab_starter_seeded_v1';

const genId = () =>
  typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

function createStarterVocabData(): { folders: VocabFolder[]; cards: VocabCard[] } {
  const now = Date.now();
  const rootId = 'vocab-starter-topic-life';
  const sub1Id = 'vocab-starter-places';
  const sub2Id = 'vocab-starter-actions';

  const folders: VocabFolder[] = [
    {
      id: rootId,
      parentId: null,
      name: 'Chủ đề mẫu · Đời sống & Du lịch',
      description: 'Bộ từ vựng mẫu kèm câu ví dụ và Cloze để trải nghiệm ngay các chế độ ôn tập.',
      sortOrder: 0,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: sub1Id,
      parentId: rootId,
      name: 'Địa điểm & Phương tiện',
      sortOrder: 0,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: sub2Id,
      parentId: rootId,
      name: 'Hành động thường ngày',
      sortOrder: 1,
      createdAt: now,
      updatedAt: now,
    },
  ];

  const makeCard = (
    cardId: string,
    folderId: string,
    word: string,
    reading: string,
    meaning: string,
    partOfSpeech: string,
    hanViet: string,
    note: string,
    examples: Array<{ jp: string; kana: string; vi: string }>
  ): VocabCard => ({
    id: cardId,
    folderId,
    word,
    reading,
    meaning,
    partOfSpeech,
    hanViet,
    note,
    examples: examples.map((ex, idx) => ({ id: `${cardId}-ex-${idx + 1}`, ...ex })),
    srsState: createInitialSrsState(now - 1000),
    createdAt: now,
    updatedAt: now,
  });

  const cards: VocabCard[] = [
    makeCard(
      'vocab-starter-c1',
      sub1Id,
      '図書館',
      'としょかん',
      'Thư viện',
      'Danh từ',
      'ĐỒ THƯ QUÁN',
      'Nơi đọc sách và mượn tài liệu.',
      [
        {
          jp: '週末はよく{{c1::図書館}}で日本語を勉強します。',
          kana: 'しゅうまつはよくとしょかんでにほんごをべんきょうします。',
          vi: 'Cuối tuần tôi thường học tiếng Nhật ở thư viện.',
        },
        {
          jp: '大学の図書館はとても静かです。',
          kana: 'だいがくのとしょかんはとてもしずかです。',
          vi: 'Thư viện trường đại học rất yên tĩnh.',
        },
      ]
    ),
    makeCard(
      'vocab-starter-c2',
      sub1Id,
      '新幹線',
      'しんかんせん',
      'Tàu cao tốc Shinkansen',
      'Danh từ',
      'TÂN CÁN TUYẾN',
      'Tàu siêu tốc đường dài nổi tiếng tại Nhật.',
      [
        {
          jp: '東京から京都まで新幹線で二時間ぐらいです。',
          kana: 'とうきょうからきょうとまでしんかんせんでにじかんぐらいです。',
          vi: 'Từ Tokyo đến Kyoto đi bằng tàu Shinkansen mất khoảng 2 tiếng.',
        },
      ]
    ),
    makeCard(
      'vocab-starter-c3',
      sub1Id,
      '空港',
      'くうこう',
      'Sân bay',
      'Danh từ',
      'KHÔNG CẢNG',
      'Dùng cho cả sân bay nội địa và quốc tế.',
      [
        {
          jp: '明日の朝、友達を空港まで迎えに行きます。',
          kana: 'あしたのあさ、ともだちをくうこうまでむかえにいきます。',
          vi: 'Sáng mai tôi sẽ ra sân bay đón bạn.',
        },
      ]
    ),
    makeCard(
      'vocab-starter-c4',
      sub1Id,
      '案内所',
      'あんないじょ',
      'Quầy hướng dẫn, phòng thông tin',
      'Danh từ',
      'ÁN NỘI SỞ',
      'Thường thấy ở ga tàu, sân bay hoặc trung tâm thương mại.',
      [
        {
          jp: '道に迷ったら、駅の案内所で聞いてみてください。',
          kana: 'みちにまよったら、えきのあんないじょできいてみてください。',
          vi: 'Nếu bị lạc đường, hãy thử hỏi ở quầy hướng dẫn tại nhà ga.',
        },
      ]
    ),
    makeCard(
      'vocab-starter-c5',
      sub2Id,
      '予約する',
      'よやくする',
      'Đặt trước, đặt chỗ',
      'Động từ nhóm 3',
      'DỰ ƯỚC',
      'Dùng cho khách sạn, nhà hàng, vé tàu xe.',
      [
        {
          jp: '旅行の前にホテルを{{c1::予約しました::đã đặt trước}}。',
          kana: 'りょこうのまえにほてるをよやくしました。',
          vi: 'Trước chuyến du lịch tôi đã đặt phòng khách sạn.',
        },
      ]
    ),
    makeCard(
      'vocab-starter-c6',
      sub2Id,
      '便利',
      'べんり',
      'Tiện lợi, thuận tiện',
      'Tính từ đuôi な',
      'TIỆN LỢI',
      'Trái nghĩa với 不便 (ふべん - bất tiện).',
      [
        {
          jp: 'このアプリは毎日復習するのにとても便利です。',
          kana: 'このあぷりはまいにちふくしゅうするのにとてもべんりです。',
          vi: 'Ứng dụng này rất tiện lợi để ôn tập mỗi ngày.',
        },
      ]
    ),
    makeCard(
      'vocab-starter-c7',
      sub2Id,
      '準備する',
      'じゅんびする',
      'Chuẩn bị, sửa soạn',
      'Động từ nhóm 3',
      'CHUẨN BỊ',
      'Chuẩn bị hành lý, bài học hoặc cuộc họp.',
      [
        {
          jp: '出発する前にパスポートを準備してください。',
          kana: 'しゅっぱつするまえにぱすぽーとをじゅんびしてください。',
          vi: 'Hãy chuẩn bị hộ chiếu trước khi khởi hành.',
        },
      ]
    ),
    makeCard(
      'vocab-starter-c8',
      sub2Id,
      '約束',
      'やくそく',
      'Lời hứa, cuộc hẹn',
      'Danh từ / Nhóm 3',
      'ƯỚC THÚC',
      '約束を守る (giữ lời hứa), 約束をする (hẹn).',
      [
        {
          jp: '大切な約束があるので、早く帰らなければなりません。',
          kana: 'たいせつなやくそくがあるので、はやくかえらなければなりません。',
          vi: 'Vì có cuộc hẹn quan trọng nên tôi phải về sớm.',
        },
      ]
    ),
  ];

  return { folders, cards };
}

function toVocabExamples(
  parsed: ParsedVocabExampleInput[] | undefined
): VocabExampleSentence[] {
  if (!Array.isArray(parsed) || parsed.length === 0) return [];
  const seen = new Set<string>();
  const list: VocabExampleSentence[] = [];
  for (const ex of parsed) {
    const jp = (ex.jp || '').trim();
    const kana = (ex.kana || '').trim();
    const vi = (ex.vi || '').trim();
    if (!jp || !vi || seen.has(jp)) continue;
    seen.add(jp);
    list.push({ id: genId(), jp, kana: kana || undefined, vi });
  }
  return list;
}

export function doesVocabCardMatchQuery(card: VocabCard, rawQuery: string): boolean {
  const q = rawQuery.trim();
  if (!q) return true;
  const qLower = q.toLowerCase();
  const qNorm = normalizeSearchVi(q);

  if (card.word.toLowerCase().includes(qLower)) return true;
  if ((card.reading || '').toLowerCase().includes(qLower)) return true;
  if (normalizeSearchVi(card.meaning).includes(qNorm)) return true;
  if (card.hanViet && normalizeSearchVi(card.hanViet).includes(qNorm)) return true;
  if (card.partOfSpeech && normalizeSearchVi(card.partOfSpeech).includes(qNorm)) return true;
  if (card.note && normalizeSearchVi(card.note).includes(qNorm)) return true;

  for (const ex of card.examples || []) {
    const cleanJp = stripAnkiClozeTags(ex.jp).toLowerCase();
    if (cleanJp.includes(qLower)) return true;
    if (ex.kana && ex.kana.toLowerCase().includes(qLower)) return true;
    if (normalizeSearchVi(ex.vi).includes(qNorm)) return true;
  }

  return false;
}

export function isVocabCardTwoWay(card: Pick<VocabCard, 'cardMode'>): boolean {
  return card.cardMode === 'both';
}

export function isVocabCardDue(card: VocabCard, now: number = Date.now()): boolean {
  if ((card.srsState?.dueAt || 0) <= now) return true;
  if (card.cardMode === 'both') {
    const revDueAt = card.reverseSrsState?.dueAt ?? 0;
    return revDueAt <= now;
  }
  return false;
}

export function countVocabCardDueTurns(card: VocabCard, now: number = Date.now()): number {
  let count = (card.srsState?.dueAt || 0) <= now ? 1 : 0;
  if (card.cardMode === 'both') {
    const revDueAt = card.reverseSrsState?.dueAt ?? 0;
    if (revDueAt <= now) count += 1;
  }
  return count;
}

export function expandVocabCardsToReviewItems(
  cards: VocabCard[],
  options?: {
    onlyDue?: boolean;
    directionFilter?: 'all' | CardReviewDirection;
    now?: number;
  }
): VocabReviewItem[] {
  const onlyDue = options?.onlyDue ?? false;
  const directionFilter = options?.directionFilter ?? 'all';
  const now = options?.now ?? Date.now();
  const queue: VocabReviewItem[] = [];

  for (const card of cards) {
    if (directionFilter === 'all' || directionFilter === 'forward') {
      if (!onlyDue || (card.srsState?.dueAt || 0) <= now) {
        queue.push({
          reviewId: `${card.id}::fwd`,
          card,
          direction: 'forward',
          srsState: card.srsState,
        });
      }
    }

    if (
      card.cardMode === 'both' &&
      (directionFilter === 'all' || directionFilter === 'reverse')
    ) {
      const revSrs =
        card.reverseSrsState || createInitialSrsState(card.createdAt || now - 1000);
      if (!onlyDue || (revSrs.dueAt || 0) <= now) {
        queue.push({
          reviewId: `${card.id}::rev`,
          card,
          direction: 'reverse',
          srsState: revSrs,
        });
      }
    }
  }

  return queue.sort((a, b) => (a.srsState?.dueAt || 0) - (b.srsState?.dueAt || 0));
}

export interface VocabMutationEvent {
  deletedVocabFolders?: string[];
  deletedVocabCards?: string[];
}

interface VocabContextValue {
  folders: VocabFolder[];
  cards: VocabCard[];
  getFolderPath: (folderId: string | null) => VocabFolder[];
  getDescendantFolderIds: (folderId: string) => string[];
  getCardsForFolderRecursive: (folderId: string) => VocabCard[];
  getDueCardsForFolderRecursive: (folderId: string) => VocabCard[];
  getDueReviewCountForFolderRecursive: (folderId: string) => number;
  totalDueCount: number;
  createFolder: (
    name: string,
    parentId?: string | null,
    description?: string,
    linkedKanjiFolderId?: string | null
  ) => VocabFolder | null;
  renameFolder: (folderId: string, newName: string) => void;
  updateFolderMeta: (
    folderId: string,
    updates: {
      name?: string;
      description?: string;
      linkedKanjiFolderId?: string | null;
    }
  ) => void;
  moveFolder: (folderId: string, newParentId: string | null) => boolean;
  deleteFolder: (folderId: string) => void;
  addCard: (
    folderId: string,
    input: {
      word: string;
      reading: string;
      meaning: string;
      partOfSpeech?: string;
      hanViet?: string;
      note?: string;
      cardMode?: CardStudyMode;
      examples?: ParsedVocabExampleInput[];
    }
  ) => { card: VocabCard | null; created: boolean };
  updateCard: (
    cardId: string,
    updates: Partial<
      Pick<
        VocabCard,
        'word' | 'reading' | 'meaning' | 'partOfSpeech' | 'hanViet' | 'note' | 'cardMode'
      >
    >
  ) => void;
  bulkUpdateCardMode: (cardIds: string[], cardMode: CardStudyMode) => number;
  deleteCard: (cardId: string) => void;
  deleteCards: (cardIds: string[]) => void;
  moveCards: (cardIds: string[], targetFolderId: string) => { movedCount: number; mergedCount: number };
  addExample: (cardId: string, example: ParsedVocabExampleInput) => void;
  updateExample: (
    cardId: string,
    exampleId: string,
    updates: { jp: string; kana?: string; vi: string }
  ) => void;
  deleteExample: (cardId: string, exampleId: string) => void;
  batchImportVocabToFolder: (
    folderId: string,
    parsedItems: ParsedVocabItemInput[],
    defaultCardMode?: CardStudyMode
  ) => { addedWords: number; mergedWords: number; addedExamples: number };
  importCompoundWordsFromKanjiItems: (
    folderId: string,
    kanjiItems: FolderKanjiItem[],
    defaultCardMode?: CardStudyMode
  ) => { addedWords: number; mergedWords: number; addedExamples: number };
  submitCardReview: (
    cardId: string,
    rating: SrsRating,
    options?: {
      direction?: CardReviewDirection;
      baselineSrsState?: SrsState;
      skipStats?: boolean;
    }
  ) => { updated: boolean; nextState: SrsState | null; intervalLabel: string };
  buildExportBundle: (folderId: string) => VocabDeckExportBundle | null;
  buildFullExportBundle: () => VocabDeckExportBundle;
  importVocabBundle: (
    bundle: VocabDeckExportBundle,
    targetParentId?: string | null
  ) => { folderCount: number; cardCount: number; rootFolderId: string | null };
  replaceAllVocabData: (nextFolders: VocabFolder[], nextCards: VocabCard[]) => void;
  registerMutationObserver: (
    observer: ((event?: VocabMutationEvent) => void) | null
  ) => void;
  srsConfig: SrsConfig;
  publishVocabFolderPublicly: (folderId: string) => Promise<string>;
  unpublishVocabFolderPublicly: (folderId: string) => Promise<void>;
}

const VocabContext = createContext<VocabContextValue | null>(null);

export const VocabProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [folders, setFolders] = useState<VocabFolder[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_VOCAB_FOLDERS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
      const seeded = localStorage.getItem(STORAGE_VOCAB_SEEDED_KEY);
      if (!seeded) {
        const starter = createStarterVocabData();
        localStorage.setItem(STORAGE_VOCAB_FOLDERS_KEY, JSON.stringify(starter.folders));
        localStorage.setItem(STORAGE_VOCAB_CARDS_KEY, JSON.stringify(starter.cards));
        localStorage.setItem(STORAGE_VOCAB_SEEDED_KEY, 'true');
        return starter.folders;
      }
    } catch {}
    return [];
  });

  const [cards, setCards] = useState<VocabCard[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_VOCAB_CARDS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {}
    return [];
  });

  const { user: cloudUser, displayName: authDisplayName, openAuthGuard } = useAuth();
  const [srsConfig, setSrsConfig] = useState<SrsConfig>(() => loadLocalSrsConfig());

  useEffect(() => {
    const syncSrs = (e?: Event) => {
      const detail = (e as CustomEvent<SrsConfig> | undefined)?.detail;
      setSrsConfig(detail || loadLocalSrsConfig());
    };
    window.addEventListener(SRS_CONFIG_UPDATED_EVENT, syncSrs);
    window.addEventListener('storage', syncSrs);
    return () => {
      window.removeEventListener(SRS_CONFIG_UPDATED_EVENT, syncSrs);
      window.removeEventListener('storage', syncSrs);
    };
  }, []);

  const latestFoldersRef = useRef<VocabFolder[]>(folders);
  const latestCardsRef = useRef<VocabCard[]>(cards);
  latestFoldersRef.current = folders;
  latestCardsRef.current = cards;

  const mutationObserverRef = useRef<((event?: VocabMutationEvent) => void) | null>(
    null
  );

  const registerMutationObserver = useCallback(
    (observer: ((event?: VocabMutationEvent) => void) | null) => {
      mutationObserverRef.current = observer;
    },
    []
  );

  const notifyMutated = useCallback((event?: VocabMutationEvent) => {
    mutationObserverRef.current?.(event);
  }, []);

  const replaceAllVocabData = useCallback(
    (nextFolders: VocabFolder[], nextCards: VocabCard[]) => {
      const validIds = new Set(nextFolders.map((f) => f.id));
      const normalizedFolders = nextFolders.map((f) => ({
        ...f,
        parentId:
          f.parentId && f.parentId !== f.id && validIds.has(f.parentId)
            ? f.parentId
            : null,
      }));
      latestFoldersRef.current = normalizedFolders;
      latestCardsRef.current = nextCards;
      setFolders(normalizedFolders);
      setCards(nextCards);
      try {
        localStorage.setItem(
          STORAGE_VOCAB_FOLDERS_KEY,
          JSON.stringify(normalizedFolders)
        );
        localStorage.setItem(STORAGE_VOCAB_CARDS_KEY, JSON.stringify(nextCards));
        localStorage.setItem(STORAGE_VOCAB_SEEDED_KEY, 'true');
      } catch {}
    },
    []
  );

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_VOCAB_FOLDERS_KEY, JSON.stringify(folders));
    } catch {}
  }, [folders]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_VOCAB_CARDS_KEY, JSON.stringify(cards));
    } catch {}
  }, [cards]);

  const getFolderPath = useCallback(
    (folderId: string | null): VocabFolder[] => {
      if (!folderId) return [];
      const map = new Map(folders.map((f) => [f.id, f]));
      const path: VocabFolder[] = [];
      let curr = map.get(folderId);
      const guard = new Set<string>();
      while (curr && !guard.has(curr.id)) {
        guard.add(curr.id);
        path.unshift(curr);
        curr = curr.parentId ? map.get(curr.parentId) : undefined;
      }
      return path;
    },
    [folders]
  );

  const getDescendantFolderIds = useCallback(
    (folderId: string): string[] => {
      const result: string[] = [];
      const queue = [folderId];
      const visited = new Set<string>();
      while (queue.length > 0) {
        const id = queue.shift()!;
        if (visited.has(id)) continue;
        visited.add(id);
        result.push(id);
        folders
          .filter((f) => f.parentId === id)
          .forEach((child) => queue.push(child.id));
      }
      return result;
    },
    [folders]
  );

  const getCardsForFolderRecursive = useCallback(
    (folderId: string): VocabCard[] => {
      if (folderId === '__ALL__') return cards;
      const folderSet = new Set(getDescendantFolderIds(folderId));
      return cards.filter((c) => folderSet.has(c.folderId));
    },
    [cards, getDescendantFolderIds]
  );

  const getDueCardsForFolderRecursive = useCallback(
    (folderId: string): VocabCard[] => {
      const now = Date.now();
      return getCardsForFolderRecursive(folderId).filter((c) => isVocabCardDue(c, now));
    },
    [getCardsForFolderRecursive]
  );

  const getDueReviewCountForFolderRecursive = useCallback(
    (folderId: string): number => {
      const now = Date.now();
      return getCardsForFolderRecursive(folderId).reduce(
        (sum, c) => sum + countVocabCardDueTurns(c, now),
        0
      );
    },
    [getCardsForFolderRecursive]
  );

  const totalDueCount = useMemo(() => {
    const now = Date.now();
    return cards.reduce((sum, c) => sum + countVocabCardDueTurns(c, now), 0);
  }, [cards]);

  const createFolder = useCallback(
    (
      name: string,
      parentId: string | null = null,
      description?: string,
      linkedKanjiFolderId?: string | null
    ): VocabFolder | null => {
      const cleanName = name.trim();
      if (!cleanName) return null;
      const now = Date.now();
      const siblings = folders.filter((f) => f.parentId === parentId);
      const created: VocabFolder = {
        id: genId(),
        parentId,
        name: cleanName,
        description: description?.trim() || undefined,
        linkedKanjiFolderId: linkedKanjiFolderId || null,
        sortOrder: siblings.length,
        createdAt: now,
        updatedAt: now,
      };
      latestFoldersRef.current = [...latestFoldersRef.current, created];
      setFolders((prev) => [...prev, created]);
      notifyMutated();
      return created;
    },
    [folders, notifyMutated]
  );

  const renameFolder = useCallback(
    (folderId: string, newName: string) => {
      const clean = newName.trim();
      if (!clean) return;
      const next = latestFoldersRef.current.map((f) =>
        f.id === folderId ? { ...f, name: clean, updatedAt: Date.now() } : f
      );
      latestFoldersRef.current = next;
      setFolders(next);
      notifyMutated();
    },
    [notifyMutated]
  );

  const updateFolderMeta = useCallback(
    (
      folderId: string,
      updates: {
        name?: string;
        description?: string;
        linkedKanjiFolderId?: string | null;
      }
    ) => {
      const next = latestFoldersRef.current.map((f) => {
        if (f.id !== folderId) return f;
        return {
          ...f,
          ...(updates.name !== undefined && updates.name.trim()
            ? { name: updates.name.trim() }
            : {}),
          ...(updates.description !== undefined
            ? { description: updates.description.trim() || undefined }
            : {}),
          ...(updates.linkedKanjiFolderId !== undefined
            ? { linkedKanjiFolderId: updates.linkedKanjiFolderId }
            : {}),
          updatedAt: Date.now(),
        };
      });
      latestFoldersRef.current = next;
      setFolders(next);
      notifyMutated();
    },
    [notifyMutated]
  );

  const moveFolder = useCallback(
    (folderId: string, newParentId: string | null): boolean => {
      if (folderId === newParentId) return false;
      const descendants = new Set(getDescendantFolderIds(folderId));
      if (newParentId && descendants.has(newParentId)) return false;
      const next = latestFoldersRef.current.map((f) =>
        f.id === folderId ? { ...f, parentId: newParentId, updatedAt: Date.now() } : f
      );
      latestFoldersRef.current = next;
      setFolders(next);
      notifyMutated();
      return true;
    },
    [getDescendantFolderIds, notifyMutated]
  );

  const deleteFolder = useCallback(
    (folderId: string) => {
      const toDelete = new Set(getDescendantFolderIds(folderId));
      const deletedCardIds = latestCardsRef.current
        .filter((c) => toDelete.has(c.folderId))
        .map((c) => c.id);

      const nextFolders = latestFoldersRef.current.filter((f) => !toDelete.has(f.id));
      const nextCards = latestCardsRef.current.filter((c) => !toDelete.has(c.folderId));
      latestFoldersRef.current = nextFolders;
      latestCardsRef.current = nextCards;
      setFolders(nextFolders);
      setCards(nextCards);
      notifyMutated({
        deletedVocabFolders: Array.from(toDelete),
        deletedVocabCards: deletedCardIds,
      });
    },
    [getDescendantFolderIds, notifyMutated]
  );

  const addCard = useCallback(
    (
      folderId: string,
      input: {
        word: string;
        reading: string;
        meaning: string;
        partOfSpeech?: string;
        hanViet?: string;
        note?: string;
        cardMode?: CardStudyMode;
        examples?: ParsedVocabExampleInput[];
      }
    ): { card: VocabCard | null; created: boolean } => {
      const cleanWord = input.word.trim();
      const cleanMeaning = input.meaning.trim();
      if (!cleanWord || !cleanMeaning) return { card: null, created: false };

      const now = Date.now();
      const requestedMode: CardStudyMode =
        input.cardMode === 'both' ? 'both' : 'one-way';
      const existing = latestCardsRef.current.find(
        (c) => c.folderId === folderId && c.word.trim() === cleanWord
      );

      if (existing) {
        const incomingEx = toVocabExamples(input.examples);
        const seenJp = new Set(existing.examples.map((e) => e.jp.trim()));
        const mergedExamples = [
          ...existing.examples,
          ...incomingEx.filter((e) => !seenJp.has(e.jp.trim())),
        ];
        const upgradeToBoth =
          requestedMode === 'both' && existing.cardMode !== 'both';
        const updated: VocabCard = {
          ...existing,
          reading: input.reading.trim() || existing.reading,
          meaning: cleanMeaning || existing.meaning,
          partOfSpeech: input.partOfSpeech?.trim() || existing.partOfSpeech,
          hanViet: input.hanViet?.trim().toUpperCase() || existing.hanViet,
          note: input.note?.trim() || existing.note,
          ...(upgradeToBoth
            ? {
                cardMode: 'both' as const,
                reverseSrsState:
                  existing.reverseSrsState || createInitialSrsState(now - 1000),
              }
            : {}),
          examples: mergedExamples,
          updatedAt: now,
        };
        const next = latestCardsRef.current.map((c) =>
          c.id === existing.id ? updated : c
        );
        latestCardsRef.current = next;
        setCards(next);
        notifyMutated();
        return { card: updated, created: false };
      }

      const createdCard: VocabCard = {
        id: genId(),
        folderId,
        word: cleanWord,
        reading: input.reading.trim(),
        meaning: cleanMeaning,
        partOfSpeech: input.partOfSpeech?.trim() || undefined,
        hanViet: input.hanViet?.trim().toUpperCase() || undefined,
        note: input.note?.trim() || undefined,
        examples: toVocabExamples(input.examples),
        ...(requestedMode === 'both'
          ? {
              cardMode: 'both' as const,
              reverseSrsState: createInitialSrsState(now - 1000),
            }
          : {}),
        srsState: createInitialSrsState(now - 1000),
        createdAt: now,
        updatedAt: now,
      };
      const next = [createdCard, ...latestCardsRef.current];
      latestCardsRef.current = next;
      setCards(next);
      notifyMutated();
      return { card: createdCard, created: true };
    },
    [notifyMutated]
  );

  const updateCard = useCallback(
    (
      cardId: string,
      updates: Partial<
        Pick<
          VocabCard,
          'word' | 'reading' | 'meaning' | 'partOfSpeech' | 'hanViet' | 'note' | 'cardMode'
        >
      >
    ) => {
      const now = Date.now();
      const next = latestCardsRef.current.map((c) => {
        if (c.id !== cardId) return c;
        const nextMode = updates.cardMode ?? c.cardMode;
        const resolvedReverseSrs =
          nextMode === 'both'
            ? c.reverseSrsState || createInitialSrsState(now - 1000)
            : c.reverseSrsState;
        return {
          ...c,
          ...updates,
          ...(updates.hanViet !== undefined
            ? { hanViet: updates.hanViet.trim().toUpperCase() || undefined }
            : {}),
          ...(nextMode === 'both'
            ? { cardMode: 'both' as const }
            : updates.cardMode === 'one-way'
            ? { cardMode: undefined }
            : {}),
          ...(resolvedReverseSrs ? { reverseSrsState: resolvedReverseSrs } : {}),
          updatedAt: now,
        };
      });
      latestCardsRef.current = next;
      setCards(next);
      notifyMutated();
    },
    [notifyMutated]
  );

  const bulkUpdateCardMode = useCallback(
    (cardIds: string[], cardMode: CardStudyMode): number => {
      const idSet = new Set(cardIds.filter(Boolean));
      if (idSet.size === 0) return 0;
      const now = Date.now();
      let changedCount = 0;
      const next = latestCardsRef.current.map((c) => {
        if (!idSet.has(c.id)) return c;
        const currentMode: CardStudyMode = c.cardMode === 'both' ? 'both' : 'one-way';
        if (currentMode === cardMode && (cardMode !== 'both' || c.reverseSrsState)) {
          return c;
        }
        changedCount += 1;
        if (cardMode === 'both') {
          return {
            ...c,
            cardMode: 'both' as const,
            reverseSrsState: c.reverseSrsState || createInitialSrsState(now - 1000),
            updatedAt: now,
          };
        }
        const { cardMode: _omitMode, ...rest } = c;
        return {
          ...rest,
          updatedAt: now,
        };
      });
      if (changedCount > 0) {
        latestCardsRef.current = next;
        setCards(next);
        notifyMutated();
      }
      return changedCount;
    },
    [notifyMutated]
  );

  const deleteCard = useCallback(
    (cardId: string) => {
      const next = latestCardsRef.current.filter((c) => c.id !== cardId);
      latestCardsRef.current = next;
      setCards(next);
      notifyMutated({ deletedVocabCards: [cardId] });
    },
    [notifyMutated]
  );

  const deleteCards = useCallback(
    (cardIds: string[]) => {
      const uniqueIds = Array.from(new Set(cardIds.filter(Boolean)));
      if (uniqueIds.length === 0) return;
      const idSet = new Set(uniqueIds);
      const next = latestCardsRef.current.filter((c) => !idSet.has(c.id));
      latestCardsRef.current = next;
      setCards(next);
      notifyMutated({ deletedVocabCards: uniqueIds });
    },
    [notifyMutated]
  );

  const moveCards = useCallback(
    (cardIds: string[], targetFolderId: string) => {
      const prev = latestCardsRef.current;
      const idSet = new Set(cardIds);
      let movedCount = 0;
      let mergedCount = 0;

      const targetByWord = new Map<string, VocabCard>();
      for (const c of prev) {
        if (c.folderId === targetFolderId) {
          targetByWord.set(c.word.trim(), c);
        }
      }

      const removedIds = new Set<string>();
      const mergedUpdates = new Map<string, VocabCard>();

      for (const c of prev) {
        if (!idSet.has(c.id) || c.folderId === targetFolderId) continue;
        const dup = targetByWord.get(c.word.trim());
        if (dup) {
          const seenJp = new Set(dup.examples.map((e) => e.jp.trim()));
          const extraEx = c.examples.filter((e) => !seenJp.has(e.jp.trim()));
          mergedUpdates.set(dup.id, {
            ...dup,
            reading: dup.reading || c.reading,
            hanViet: dup.hanViet || c.hanViet,
            partOfSpeech: dup.partOfSpeech || c.partOfSpeech,
            note: dup.note || c.note,
            examples: [...dup.examples, ...extraEx],
            updatedAt: Date.now(),
          });
          removedIds.add(c.id);
          mergedCount += 1;
        } else {
          movedCount += 1;
        }
      }

      if (movedCount > 0 || mergedCount > 0) {
        const next = prev
          .filter((c) => !removedIds.has(c.id))
          .map((c) => {
            if (mergedUpdates.has(c.id)) return mergedUpdates.get(c.id)!;
            if (idSet.has(c.id) && c.folderId !== targetFolderId) {
              return { ...c, folderId: targetFolderId, updatedAt: Date.now() };
            }
            return c;
          });
        latestCardsRef.current = next;
        setCards(next);
        notifyMutated(
          removedIds.size > 0
            ? { deletedVocabCards: Array.from(removedIds) }
            : undefined
        );
      }

      return { movedCount, mergedCount };
    },
    [notifyMutated]
  );

  const addExample = useCallback(
    (cardId: string, example: ParsedVocabExampleInput) => {
      const jp = example.jp.trim();
      const vi = example.vi.trim();
      if (!jp || !vi) return;
      let changed = false;
      const next = latestCardsRef.current.map((c) => {
        if (c.id !== cardId) return c;
        if (c.examples.some((e) => e.jp.trim() === jp)) return c;
        changed = true;
        return {
          ...c,
          examples: [
            ...c.examples,
            {
              id: genId(),
              jp,
              kana: example.kana?.trim() || undefined,
              vi,
            },
          ],
          updatedAt: Date.now(),
        };
      });
      if (changed) {
        latestCardsRef.current = next;
        setCards(next);
        notifyMutated();
      }
    },
    [notifyMutated]
  );

  const updateExample = useCallback(
    (
      cardId: string,
      exampleId: string,
      updates: { jp: string; kana?: string; vi: string }
    ) => {
      const jp = updates.jp.trim();
      const vi = updates.vi.trim();
      if (!jp || !vi) return;
      let changed = false;
      const next = latestCardsRef.current.map((c) => {
        if (c.id !== cardId) return c;
        changed = true;
        return {
          ...c,
          examples: c.examples.map((ex) =>
            ex.id === exampleId
              ? {
                  ...ex,
                  jp,
                  kana: updates.kana?.trim() || undefined,
                  vi,
                }
              : ex
          ),
          updatedAt: Date.now(),
        };
      });
      if (changed) {
        latestCardsRef.current = next;
        setCards(next);
        notifyMutated();
      }
    },
    [notifyMutated]
  );

  const deleteExample = useCallback(
    (cardId: string, exampleId: string) => {
      let changed = false;
      const next = latestCardsRef.current.map((c) => {
        if (c.id !== cardId) return c;
        const filtered = c.examples.filter((ex) => ex.id !== exampleId);
        if (filtered.length === c.examples.length) return c;
        changed = true;
        return {
          ...c,
          examples: filtered,
          updatedAt: Date.now(),
        };
      });
      if (changed) {
        latestCardsRef.current = next;
        setCards(next);
        notifyMutated();
      }
    },
    [notifyMutated]
  );

  const batchImportVocabToFolder = useCallback(
    (
      folderId: string,
      parsedItems: ParsedVocabItemInput[],
      defaultCardMode: CardStudyMode = 'one-way'
    ) => {
      if (!folderId || parsedItems.length === 0) {
        return { addedWords: 0, mergedWords: 0, addedExamples: 0 };
      }

      const now = Date.now();
      let addedWords = 0;
      let mergedWords = 0;
      let addedExamples = 0;

      const next = [...latestCardsRef.current];
      const byWord = new Map<string, number>();
      next.forEach((c, idx) => {
        if (c.folderId === folderId) {
          byWord.set(c.word.trim(), idx);
        }
      });

      for (const item of parsedItems) {
        const cleanWord = item.word.trim();
        const cleanMeaning = item.meaning.trim();
        if (!cleanWord || !cleanMeaning) continue;

        const targetMode: CardStudyMode = item.cardMode || defaultCardMode;
        const incomingExamples = toVocabExamples(item.examples);
        const existingIdx = byWord.get(cleanWord);

        if (existingIdx !== undefined) {
          const existing = next[existingIdx];
          const seenJp = new Set(existing.examples.map((e) => e.jp.trim()));
          const newEx = incomingExamples.filter((e) => !seenJp.has(e.jp.trim()));
          addedExamples += newEx.length;
          const upgradeToBoth =
            targetMode === 'both' && existing.cardMode !== 'both';
          next[existingIdx] = {
            ...existing,
            reading: existing.reading || item.reading.trim(),
            meaning: existing.meaning || cleanMeaning,
            partOfSpeech: existing.partOfSpeech || item.partOfSpeech,
            hanViet: existing.hanViet || item.hanViet,
            note: existing.note || item.note,
            ...(upgradeToBoth
              ? {
                  cardMode: 'both' as const,
                  reverseSrsState:
                    existing.reverseSrsState || createInitialSrsState(now - 1000),
                }
              : {}),
            examples: [...existing.examples, ...newEx],
            updatedAt: now,
          };
          mergedWords += 1;
        } else {
          const created: VocabCard = {
            id: genId(),
            folderId,
            word: cleanWord,
            reading: item.reading.trim(),
            meaning: cleanMeaning,
            partOfSpeech: item.partOfSpeech,
            hanViet: item.hanViet,
            note: item.note,
            ...(targetMode === 'both'
              ? {
                  cardMode: 'both' as const,
                  reverseSrsState: createInitialSrsState(now - 1000),
                }
              : {}),
            examples: incomingExamples,
            srsState: createInitialSrsState(now - 1000),
            createdAt: now,
            updatedAt: now,
          };
          next.unshift(created);
          addedWords += 1;
          addedExamples += incomingExamples.length;
          byWord.clear();
          next.forEach((c, idx) => {
            if (c.folderId === folderId) {
              byWord.set(c.word.trim(), idx);
            }
          });
        }
      }

      if (addedWords > 0 || mergedWords > 0 || addedExamples > 0) {
        latestCardsRef.current = next;
        setCards(next);
        notifyMutated();
      }

      return { addedWords, mergedWords, addedExamples };
    },
    [notifyMutated]
  );

  const importCompoundWordsFromKanjiItems = useCallback(
    (
      folderId: string,
      kanjiItems: FolderKanjiItem[],
      defaultCardMode: CardStudyMode = 'one-way'
    ) => {
      const parsed: ParsedVocabItemInput[] = [];
      for (const item of kanjiItems) {
        for (const cw of item.compoundWords || []) {
          if (!cw.word?.trim() || !cw.meaning?.trim()) continue;
          parsed.push({
            word: cw.word.trim(),
            reading: (cw.reading || '').trim(),
            meaning: cw.meaning.trim(),
            hanViet: (cw.hanViet || '').trim().toUpperCase() || undefined,
            cardMode: cw.cardMode || defaultCardMode,
            examples: (cw.examples || []).map((ex) => ({
              jp: ex.jp,
              kana: ex.kana,
              vi: ex.vi,
            })),
          });
        }
      }
      return batchImportVocabToFolder(folderId, parsed, defaultCardMode);
    },
    [batchImportVocabToFolder]
  );

  const submitCardReview = useCallback(
    (
      cardId: string,
      rating: SrsRating,
      options?: {
        direction?: CardReviewDirection;
        baselineSrsState?: SrsState;
        skipStats?: boolean;
      }
    ): { updated: boolean; nextState: SrsState | null; intervalLabel: string } => {
      const now = Date.now();
      const activeConfig = loadLocalSrsConfig();
      const direction: CardReviewDirection =
        options?.direction === 'reverse' ? 'reverse' : 'forward';
      let updated = false;
      let nextState: SrsState | null = null;
      let intervalLabel = '';

      const next = latestCardsRef.current.map((c) => {
        if (c.id !== cardId) return c;
        updated = true;
        const baseState =
          options?.baselineSrsState ??
          (direction === 'reverse'
            ? c.reverseSrsState || createInitialSrsState(c.createdAt || now - 1000)
            : c.srsState);
        nextState = calculateNextSrsState(baseState, rating, activeConfig, now);
        intervalLabel = formatIntervalLabel(nextState.intervalMinutes);
        if (direction === 'reverse') {
          return {
            ...c,
            cardMode: 'both' as const,
            reverseSrsState: nextState,
            updatedAt: now,
          };
        }
        return {
          ...c,
          srsState: nextState,
          updatedAt: now,
        };
      });
      latestCardsRef.current = next;
      setCards(next);
      if (!options?.skipStats) {
        recordStudyReview(rating);
      }
      notifyMutated();
      return { updated, nextState, intervalLabel };
    },
    [notifyMutated]
  );

  const buildExportBundle = useCallback(
    (folderId: string): VocabDeckExportBundle | null => {
      const root = folders.find((f) => f.id === folderId);
      if (!root) return null;
      const scopeIds = new Set(getDescendantFolderIds(folderId));
      return {
        schemaVersion: 1,
        appName: 'NekoKanjiVocab',
        exportedAt: Date.now(),
        rootFolderId: folderId,
        folders: folders.filter((f) => scopeIds.has(f.id)),
        cards: cards.filter((c) => scopeIds.has(c.folderId)),
      };
    },
    [folders, cards, getDescendantFolderIds]
  );

  const buildFullExportBundle = useCallback((): VocabDeckExportBundle => {
    return {
      schemaVersion: 1,
      appName: 'NekoKanjiVocab',
      exportedAt: Date.now(),
      rootFolderId: '__ALL__',
      folders,
      cards,
    };
  }, [folders, cards]);

  const importVocabBundle = useCallback(
    (bundle: VocabDeckExportBundle, targetParentId: string | null = null) => {
      if (!bundle || !Array.isArray(bundle.folders) || !Array.isArray(bundle.cards)) {
        return { folderCount: 0, cardCount: 0, rootFolderId: null };
      }

      const now = Date.now();
      const idMap = new Map<string, string>();
      bundle.folders.forEach((f) => idMap.set(f.id, genId()));

      const sourceFolderIds = new Set(bundle.folders.map((f) => f.id));
      const newFolders: VocabFolder[] = bundle.folders.map((f, idx) => {
        const mappedParent =
          f.parentId && sourceFolderIds.has(f.parentId)
            ? idMap.get(f.parentId)!
            : targetParentId;
        return {
          ...f,
          id: idMap.get(f.id)!,
          parentId: mappedParent,
          sortOrder: idx,
          createdAt: now,
          updatedAt: now,
        };
      });

      const fallbackFolderId = newFolders[0]?.id;
      const newCards: VocabCard[] = bundle.cards
        .filter((c) => c.word?.trim() && c.meaning?.trim())
        .map((c) => ({
          ...c,
          id: genId(),
          folderId: idMap.get(c.folderId) || fallbackFolderId || '',
          examples: (c.examples || []).map((ex) => ({ ...ex, id: genId() })),
          srsState: c.srsState || createInitialSrsState(now - 1000),
          createdAt: now,
          updatedAt: now,
        }))
        .filter((c) => Boolean(c.folderId));

      const nextFolders = [...latestFoldersRef.current, ...newFolders];
      const nextCards = [...newCards, ...latestCardsRef.current];
      latestFoldersRef.current = nextFolders;
      latestCardsRef.current = nextCards;
      setFolders(nextFolders);
      setCards(nextCards);
      if (newFolders.length > 0 || newCards.length > 0) {
        notifyMutated();
      }

      return {
        folderCount: newFolders.length,
        cardCount: newCards.length,
        rootFolderId: idMap.get(bundle.rootFolderId) || fallbackFolderId || null,
      };
    },
    [notifyMutated]
  );

  const publishVocabFolderPublicly = useCallback(
    async (folderId: string): Promise<string> => {
      if (!cloudUser) {
        openAuthGuard('Chia sẻ bộ từ vựng công khai');
        throw new Error('Vui lòng đăng nhập để chia sẻ công khai.');
      }
      const bundle = buildExportBundle(folderId);
      if (!bundle) throw new Error('Không tìm thấy thư mục từ vựng.');

      const targetFolder = latestFoldersRef.current.find((f) => f.id === folderId);
      const slug =
        targetFolder?.shareSlug ||
        `v-${folderId.slice(0, 8)}-${Math.random().toString(36).slice(2, 6)}`;

      await publishVocabShareToCloud(
        cloudUser.id,
        authDisplayName || cloudUser.email || 'user',
        bundle,
        slug
      );

      const nextFolders = latestFoldersRef.current.map((f) =>
        f.id === folderId ? { ...f, isPublic: true, shareSlug: slug, updatedAt: Date.now() } : f
      );
      latestFoldersRef.current = nextFolders;
      setFolders(nextFolders);
      notifyMutated();

      return slug;
    },
    [cloudUser, authDisplayName, openAuthGuard, buildExportBundle, notifyMutated]
  );

  const unpublishVocabFolderPublicly = useCallback(
    async (folderId: string) => {
      const targetFolder = latestFoldersRef.current.find((f) => f.id === folderId);
      if (targetFolder?.shareSlug) {
        await unpublishFolderShareFromCloud(targetFolder.shareSlug);
      }
      const nextFolders = latestFoldersRef.current.map((f) =>
        f.id === folderId ? { ...f, isPublic: false, updatedAt: Date.now() } : f
      );
      latestFoldersRef.current = nextFolders;
      setFolders(nextFolders);
      notifyMutated();
    },
    [notifyMutated]
  );

  const value: VocabContextValue = {
    folders,
    cards,
    getFolderPath,
    getDescendantFolderIds,
    getCardsForFolderRecursive,
    getDueCardsForFolderRecursive,
    getDueReviewCountForFolderRecursive,
    totalDueCount,
    createFolder,
    renameFolder,
    updateFolderMeta,
    moveFolder,
    deleteFolder,
    addCard,
    updateCard,
    bulkUpdateCardMode,
    deleteCard,
    deleteCards,
    moveCards,
    addExample,
    updateExample,
    deleteExample,
    batchImportVocabToFolder,
    importCompoundWordsFromKanjiItems,
    submitCardReview,
    buildExportBundle,
    buildFullExportBundle,
    importVocabBundle,
    replaceAllVocabData,
    registerMutationObserver,
    srsConfig,
    publishVocabFolderPublicly,
    unpublishVocabFolderPublicly,
  };

  return <VocabContext.Provider value={value}>{children}</VocabContext.Provider>;
};

export function useVocab(): VocabContextValue {
  const ctx = useContext(VocabContext);
  if (!ctx) {
    throw new Error('useVocab must be used within a VocabProvider');
  }
  return ctx;
}
