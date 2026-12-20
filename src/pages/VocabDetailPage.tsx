import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Cloud,
  Download,
  Eye,
  FileSpreadsheet,
  Folder,
  FolderInput,
  FolderPlus,
  Link2,
  MoreVertical,
  Play,
  Plus,
  Search,
  Share2,
  Trash2,
  Upload,
  Volume2,
  X,
} from 'lucide-react';
import { ArrowLeftRight } from 'lucide-react';
import { useVocab, doesVocabCardMatchQuery, isVocabCardDue } from '../context/VocabContext';
import { useDecks } from '../context/DeckContext';
import { useKanji } from '../context/KanjiContext';
import { CardStudyMode } from '../types/deck';
import { VocabCard, VocabPracticeMode } from '../types/vocab';
import { speakJapanese } from '../utils/speech';
import { formatIntervalLabel } from '../utils/srsAlgorithm';
import { stripAnkiClozeTags } from '../utils/vocabParser';
import { suggestWordHanViet } from '../utils/vocabKanjiUtils';
import { InteractiveKanjiText } from '../components/vocab/InteractiveKanjiText';
import { VocabBatchImportModal } from '../components/vocab/VocabBatchImportModal';
import { VocabCardDetailModal } from '../components/vocab/VocabCardDetailModal';
import { VocabPracticeSession } from '../components/vocab/VocabPracticeSession';
import {
  VocabPracticeLaunchConfig,
  VocabPracticeSetupModal,
} from '../components/vocab/VocabPracticeSetupModal';
import { VocabShareModal } from '../components/vocab/VocabShareModal';
import { CardStudyModeSelector } from '../components/CardStudyModeSelector';
import { useLocale } from '../context/LocaleContext';

type FilterTab = 'all' | 'due' | 'with-examples';

function csvEscape(val: string | undefined): string {
  const s = (val ?? '').replace(/\r\n/g, '\n');
  if (/[",\n]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export const VocabDetailPage: React.FC = () => {
  const { folderId } = useParams<{ folderId: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { isEn, toLocalePath } = useLocale();

  const {
    folders,
    cards,
    getFolderPath,
    getCardsForFolderRecursive,
    createFolder,
    updateFolderMeta,
    addCard,
    bulkUpdateCardMode,
    deleteCard,
    deleteCards,
    moveCards,
    buildExportBundle,
  } = useVocab();

  const {
    folders: kanjiFolders,
    getFolderPath: getKanjiFolderPath,
    cloudUser,
    isSyncing,
    syncStatus,
    lastSyncedVersion,
    hasUnsyncedChanges,
    triggerAnkiSync,
    openCloudInspector,
    runSyncGate,
    syncMessage,
    syncError,
    clearSyncMessage,
  } = useDecks();

  const { enrichedDetails } = useKanji();

  const folder = folders.find((f) => f.id === folderId) || null;
  const folderPath = useMemo(
    () => (folder ? getFolderPath(folder.id) : []),
    [folder, getFolderPath]
  );

  const childFolders = useMemo(
    () =>
      folder
        ? folders
            .filter((f) => f.parentId === folder.id)
            .sort((a, b) => a.sortOrder - b.sortOrder || a.createdAt - b.createdAt)
        : [],
    [folders, folder]
  );

  const [includeSubfolders, setIncludeSubfolders] = useState(true);
  const [searchQuery, setSearchQuery] = useState(() => searchParams.get('q') || '');
  const [filterTab, setFilterTab] = useState<FilterTab>('all');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  // Modals / panels
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [activeCardId, setActiveCardId] = useState<string | null>(null);
  const [isAddFormOpen, setIsAddFormOpen] = useState(false);
  const [isLinkKanjiOpen, setIsLinkKanjiOpen] = useState(false);
  const [linkKanjiChoice, setLinkKanjiChoice] = useState('');
  const [isCreateSubOpen, setIsCreateSubOpen] = useState(false);
  const [subNameInput, setSubNameInput] = useState('');
  const [isMoveCardsOpen, setIsMoveCardsOpen] = useState(false);
  const [moveTargetFolderId, setMoveTargetFolderId] = useState('');
  const [isShareOpen, setIsShareOpen] = useState(false);
  const [openRowMenuId, setOpenRowMenuId] = useState<string | null>(null);

  // Add single word form fields
  const [newWord, setNewWord] = useState('');
  const [newReading, setNewReading] = useState('');
  const [newMeaning, setNewMeaning] = useState('');
  const [newPos, setNewPos] = useState('');
  const [newHanViet, setNewHanViet] = useState('');
  const [newNote, setNewNote] = useState('');
  const [newExJp, setNewExJp] = useState('');
  const [newExKana, setNewExKana] = useState('');
  const [newExVi, setNewExVi] = useState('');
  const [newCardMode, setNewCardMode] = useState<CardStudyMode>('one-way');
  const [formError, setFormError] = useState<string | null>(null);

  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const [practiceSetup, setPracticeSetup] = useState<{
    title: string;
    cards: VocabCard[];
  } | null>(null);

  const [practiceSession, setPracticeSession] = useState<{
    title: string;
    cards: VocabCard[];
    modes: VocabPracticeMode[];
    shuffleCards: boolean;
    shuffleModes: boolean;
  } | null>(null);

  const notify = useCallback(
    (msg: string, type: 'success' | 'error' = 'success') => {
      setToast({ type, message: msg });
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = window.setTimeout(() => setToast(null), 3200);
    },
    []
  );

  useEffect(() => {
    if (syncMessage) {
      notify(syncMessage, 'success');
      clearSyncMessage();
    } else if (syncError) {
      notify(syncError, 'error');
      clearSyncMessage();
    }
  }, [syncMessage, syncError, notify, clearSyncMessage]);

  useEffect(() => {
    const qParam = searchParams.get('q');
    if (qParam !== null) {
      setSearchQuery(qParam);
    }
    setSelectedIds(new Set());
    setOpenRowMenuId(null);
  }, [folderId, searchParams]);

  useEffect(() => {
    if (!openRowMenuId) return;
    const handlePointerDown = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target || !target.closest('[data-vocab-menu]')) {
        setOpenRowMenuId(null);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenRowMenuId(null);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [openRowMenuId]);

  const linkedKanjiFolder = useMemo(
    () =>
      folder?.linkedKanjiFolderId
        ? kanjiFolders.find((kf) => kf.id === folder.linkedKanjiFolderId) || null
        : null,
    [folder, kanjiFolders]
  );

  const kanjiFolderOptions = useMemo(
    () =>
      kanjiFolders
        .map((kf) => ({
          id: kf.id,
          label: getKanjiFolderPath(kf.id)
            .map((p) => p.name)
            .join(' › '),
        }))
        .sort((a, b) => a.label.localeCompare(b.label, 'vi')),
    [kanjiFolders, getKanjiFolderPath]
  );

  const scopeCards = useMemo(() => {
    if (!folder) return [];
    if (includeSubfolders && childFolders.length > 0) {
      return getCardsForFolderRecursive(folder.id);
    }
    return cards.filter((c) => c.folderId === folder.id);
  }, [folder, includeSubfolders, childFolders.length, getCardsForFolderRecursive, cards]);

  const now = Date.now();
  const dueCards = useMemo(
    () => scopeCards.filter((c) => isVocabCardDue(c, now)),
    [scopeCards, now]
  );

  const exampleTotalCount = useMemo(
    () => scopeCards.reduce((sum, c) => sum + (c.examples?.length || 0), 0),
    [scopeCards]
  );

  const filteredCards = useMemo(() => {
    const currentNow = Date.now();
    return scopeCards.filter((c) => {
      if (filterTab === 'due' && !isVocabCardDue(c, currentNow)) return false;
      if (filterTab === 'with-examples' && c.examples.length === 0) return false;
      if (searchQuery.trim() && !doesVocabCardMatchQuery(c, searchQuery)) return false;
      return true;
    });
  }, [scopeCards, filterTab, searchQuery]);

  const activeCard = useMemo(
    () => (activeCardId ? cards.find((c) => c.id === activeCardId) || null : null),
    [activeCardId, cards]
  );

  const folderNameMap = useMemo(
    () => new Map(folders.map((f) => [f.id, f.name])),
    [folders]
  );

  const latestFoldersRef = useRef(folders);
  latestFoldersRef.current = folders;
  const latestCardsRef = useRef(cards);
  latestCardsRef.current = cards;
  const getCardsRecursiveRef = useRef(getCardsForFolderRecursive);
  getCardsRecursiveRef.current = getCardsForFolderRecursive;
  const filterPrefsRef = useRef({
    includeSubfolders,
    filterTab,
    searchQuery,
  });
  filterPrefsRef.current = { includeSubfolders, filterTab, searchQuery };

  const resolveFreshPool = (cb: (pool: VocabCard[], folderTitle: string) => void) => {
    const prePool = filteredCards.length > 0 ? filteredCards : scopeCards;
    const emptyMsg = isEn
      ? 'No words in this deck to practice yet.'
      : 'Chưa có từ vựng nào trong bộ này để ôn tập.';
    if (prePool.length === 0) {
      notify(emptyMsg, 'error');
      return;
    }

    const activeFolderId = folder?.id;
    const fallbackTitle = folder?.name || (isEn ? 'Vocabulary Review' : 'Ôn tập Từ vựng');

    void runSyncGate('start_session', () => {
      const freshFolder = activeFolderId
        ? latestFoldersRef.current.find((f) => f.id === activeFolderId) || folder
        : folder;
      if (!freshFolder) {
        notify(
          isEn ? 'Vocabulary folder not found.' : 'Không tìm thấy thư mục từ vựng.',
          'error'
        );
        return;
      }

      const freshHasChildren = latestFoldersRef.current.some(
        (f) => f.parentId === freshFolder.id
      );
      const prefs = filterPrefsRef.current;
      const freshScopeCards =
        prefs.includeSubfolders && freshHasChildren
          ? getCardsRecursiveRef.current(freshFolder.id)
          : latestCardsRef.current.filter((c) => c.folderId === freshFolder.id);

      const currentNow = Date.now();
      const freshFilteredCards = freshScopeCards.filter((c) => {
        if (prefs.filterTab === 'due' && !isVocabCardDue(c, currentNow)) {
          return false;
        }
        if (prefs.filterTab === 'with-examples' && c.examples.length === 0) {
          return false;
        }
        if (
          prefs.searchQuery.trim() &&
          !doesVocabCardMatchQuery(c, prefs.searchQuery)
        ) {
          return false;
        }
        return true;
      });

      const pool =
        freshFilteredCards.length > 0 ? freshFilteredCards : freshScopeCards;
      if (pool.length === 0) {
        notify(emptyMsg, 'error');
        return;
      }
      cb(pool, freshFolder.name || fallbackTitle);
    });
  };

  const openPracticeSetup = () => {
    resolveFreshPool((pool, folderTitle) => {
      setPracticeSetup({
        title: folderTitle,
        cards: pool,
      });
    });
  };

  const startPractice = (mode: VocabPracticeMode, onlyDue = false) => {
    resolveFreshPool((pool, folderTitle) => {
      const currentNow = Date.now();
      const dueSubset = pool.filter((c) => isVocabCardDue(c, currentNow));
      const chosen = onlyDue && dueSubset.length > 0 ? dueSubset : pool;
      setPracticeSession({
        title: folderTitle,
        cards: chosen,
        modes: [mode],
        shuffleCards: false,
        shuffleModes: false,
      });
    });
  };

  const handleLaunchPractice = (config: VocabPracticeLaunchConfig) => {
    if (!practiceSetup) return;
    const dueSubset = practiceSetup.cards.filter((c) => isVocabCardDue(c));
    const chosen =
      config.onlyDue && dueSubset.length > 0 ? dueSubset : practiceSetup.cards;
    setPracticeSession({
      title: practiceSetup.title,
      cards: chosen,
      modes: config.modes,
      shuffleCards: config.shuffleCards,
      shuffleModes: config.shuffleModes,
    });
    setPracticeSetup(null);
  };

  // Optional ?mode=quiz|cloze|dictation|flashcard (legacy fill -> cloze)
  useEffect(() => {
    const rawModeParam = searchParams.get('mode');
    const normalizedMode: VocabPracticeMode | null =
      rawModeParam === 'fill'
        ? 'cloze'
        : rawModeParam === 'flashcard' ||
          rawModeParam === 'quiz' ||
          rawModeParam === 'cloze' ||
          rawModeParam === 'dictation'
        ? rawModeParam
        : null;
    if (folder && normalizedMode && scopeCards.length > 0) {
      setSearchParams({}, { replace: true });
      startPractice(normalizedMode, normalizedMode === 'flashcard');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [folder?.id]);

  const handleAddSingleWord = (e: React.FormEvent) => {
    e.preventDefault();
    if (!folder) return;
    if (!newWord.trim() || !newMeaning.trim()) {
      setFormError(
        isEn
          ? 'Please enter at least the Word and Meaning.'
          : 'Cần nhập ít nhất Từ vựng và Nghĩa tiếng Việt.'
      );
      return;
    }

    const examples =
      newExJp.trim() && (isEn || newExVi.trim())
        ? [
            {
              jp: newExJp.trim(),
              kana: newExKana.trim() || undefined,
              vi: newExVi.trim() || '',
            },
          ]
        : [];

    const res = addCard(folder.id, {
      word: newWord,
      reading: newReading,
      meaning: newMeaning,
      partOfSpeech: newPos,
      hanViet: isEn ? '' : newHanViet,
      note: newNote,
      cardMode: newCardMode,
      examples,
    });

    if (res.card) {
      notify(
        res.created
          ? isEn
            ? `Added "${res.card.word}".`
            : `Đã thêm từ "${res.card.word}".`
          : isEn
          ? `Merged details into "${res.card.word}".`
          : `Đã gộp bổ sung thông tin vào từ "${res.card.word}".`
      );
      setNewWord('');
      setNewReading('');
      setNewMeaning('');
      setNewPos('');
      setNewHanViet('');
      setNewNote('');
      setNewExJp('');
      setNewExKana('');
      setNewExVi('');
      setFormError(null);
      setIsAddFormOpen(false);
    }
  };

  const handleExportFolderJson = () => {
    if (!folder) return;
    const bundle = buildExportBundle(folder.id);
    if (!bundle) return;
    const safeName = folder.name
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');

    const json = JSON.stringify(bundle, null, 2);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${safeName || 'vocab-deck'}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    notify(
      isEn ? 'Downloaded vocabulary deck JSON.' : 'Đã tải xuống file JSON bộ từ vựng.'
    );
  };

  const handleExportCsv = (targetCards: VocabCard[]) => {
    if (!folder || targetCards.length === 0) {
      notify(isEn ? 'No words to export as CSV.' : 'Không có từ vựng nào để xuất CSV.');
      return;
    }
    const headers = isEn
      ? ['Word', 'Reading', 'Meaning', 'Part of Speech', 'Note', 'Example']
      : ['Từ vựng', 'Âm đọc', 'Nghĩa', 'Từ loại', 'Hán-Việt', 'Ghi chú', 'Câu ví dụ', 'Nghĩa ví dụ'];
    const rows = targetCards.map((c) => {
      const exJp = c.examples.map((ex) => stripAnkiClozeTags(ex.jp)).join(' | ');
      const exVi = c.examples.map((ex) => ex.vi).join(' | ');
      if (isEn) {
        return [
          csvEscape(c.word),
          csvEscape(c.reading),
          csvEscape(c.meaning),
          csvEscape(c.partOfSpeech),
          csvEscape(c.note),
          csvEscape(exJp),
        ].join(',');
      }
      return [
        csvEscape(c.word),
        csvEscape(c.reading),
        csvEscape(c.meaning),
        csvEscape(c.partOfSpeech),
        csvEscape(c.hanViet),
        csvEscape(c.note),
        csvEscape(exJp),
        csvEscape(exVi),
      ].join(',');
    });

    const csvContent = '\uFEFF' + [headers.join(','), ...rows].join('\r\n');
    const safeName = folder.name
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${safeName || 'vocab-list'}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    notify(
      isEn
        ? `Exported ${targetCards.length} words to CSV.`
        : `Đã xuất ${targetCards.length} từ vựng ra file CSV.`
    );
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const allFilteredSelected =
    filteredCards.length > 0 && filteredCards.every((c) => selectedIds.has(c.id));

  const toggleSelectAllFiltered = () => {
    if (allFilteredSelected) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredCards.map((c) => c.id)));
    }
  };

  if (!folder) {
    return (
      <div className="max-w-xl mx-auto bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200 dark:border-slate-700/80 p-10 text-center space-y-4">
        <Folder className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto" />
        <div className="space-y-1">
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
            {isEn ? 'Vocabulary folder not found' : 'Không tìm thấy thư mục từ vựng'}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {isEn
              ? 'This folder may have been deleted or the link is invalid.'
              : 'Thư mục này có thể đã bị xóa hoặc đường dẫn không hợp lệ.'}
          </p>
        </div>
        <Link
          to={toLocalePath('/vocab')}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-teal-700 hover:bg-teal-800 rounded-xl transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>{isEn ? 'Back to vocabulary decks' : 'Quay lại kho từ vựng'}</span>
        </Link>
      </div>
    );
  }

  const selectedCardList = scopeCards.filter((c) => selectedIds.has(c.id));

  return (
    <div className="w-full space-y-4 pb-10">
      {/* Top Breadcrumb */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center flex-wrap gap-1.5 text-xs">
          <Link
            to={toLocalePath('/vocab')}
            className="inline-flex items-center gap-1.5 font-semibold text-slate-600 dark:text-slate-300 hover:text-teal-800 dark:hover:text-teal-300 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{isEn ? 'Vocabulary Decks' : 'Kho từ vựng'}</span>
          </Link>
          {folderPath.map((crumb, idx) => (
            <React.Fragment key={crumb.id}>
              <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
              {idx === folderPath.length - 1 ? (
                <span className="font-bold text-slate-900 dark:text-slate-100">{crumb.name}</span>
              ) : (
                <Link
                  to={toLocalePath(`/vocab/${crumb.id}`)}
                  className="font-medium text-slate-600 dark:text-slate-300 hover:text-teal-800 dark:hover:text-teal-300"
                >
                  {crumb.name}
                </Link>
              )}
            </React.Fragment>
          ))}
        </div>

        <button
          type="button"
          onClick={() => {
            setSubNameInput('');
            setIsCreateSubOpen(true);
          }}
          className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 dark:text-teal-400 hover:text-teal-900 dark:hover:text-teal-200 cursor-pointer"
        >
          <FolderPlus className="w-3.5 h-3.5" />
          <span>{isEn ? 'Add subfolder' : 'Thêm chủ đề con'}</span>
        </button>
      </div>

      {/* Folder Summary & Practice Header */}
      <div className="bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200/90 dark:border-slate-700/80 p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
          <div className="space-y-1.5 min-w-0 flex-1">
            <div className="flex items-center flex-wrap gap-2.5">
              <h1 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">
                {folder.name}
              </h1>
              {linkedKanjiFolder ? (
                <Link
                  to={toLocalePath(`/decks/${linkedKanjiFolder.id}`)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-teal-800 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/50 border border-teal-200 dark:border-teal-800/70 rounded-lg transition-colors"
                >
                  <Link2 className="w-3 h-3" />
                  <span>Kanji: {linkedKanjiFolder.name}</span>
                </Link>
              ) : null}
              <button
                type="button"
                onClick={() => {
                  setLinkKanjiChoice(folder.linkedKanjiFolderId || '');
                  setIsLinkKanjiOpen(true);
                }}
                className="text-[11px] font-medium text-slate-500 dark:text-slate-400 hover:text-teal-700 dark:hover:text-teal-300 underline cursor-pointer"
              >
                {linkedKanjiFolder
                  ? isEn
                    ? 'Change Kanji link'
                    : 'Đổi liên kết Kanji'
                  : isEn
                  ? 'Link Kanji deck'
                  : 'Liên kết bài Kanji'}
              </button>
            </div>

            {folder.description && (
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">{folder.description}</p>
            )}

            <div className="flex items-center flex-wrap gap-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums pt-0.5">
              <span>{isEn ? `${scopeCards.length} words` : `${scopeCards.length} từ vựng`}</span>
              <span aria-hidden="true">·</span>
              <span>{isEn ? `${exampleTotalCount} examples` : `${exampleTotalCount} câu ví dụ`}</span>
              <span aria-hidden="true">·</span>
              <span className={dueCards.length > 0 ? 'text-teal-700 dark:text-teal-400 font-semibold' : 'text-emerald-700 dark:text-emerald-400 font-medium'}>
                {dueCards.length > 0
                  ? isEn
                    ? `${dueCards.length} due`
                    : `${dueCards.length} đến hạn ôn`
                  : isEn
                  ? 'All caught up today'
                  : 'Đã ôn xong hôm nay'}
              </span>
              {childFolders.length > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>
                    {isEn ? `${childFolders.length} subfolders` : `${childFolders.length} chủ đề con`}
                  </span>
                </>
              )}
            </div>
          </div>

          {/* Single Primary Practice Launcher -> Opens Setup Modal */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={openPracticeSetup}
              disabled={scopeCards.length === 0}
              className="px-4 py-2.5 text-xs sm:text-[13px] font-bold text-white bg-teal-700 hover:bg-teal-800 disabled:opacity-45 rounded-xl transition-colors flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0 shadow-2xs"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span className="tabular-nums">
                {dueCards.length > 0
                  ? isEn
                    ? `Review now (${dueCards.length})`
                    : `Ôn tập ngay (${dueCards.length})`
                  : isEn
                  ? `Practice (${scopeCards.length})`
                  : `Luyện tập (${scopeCards.length})`}
              </span>
            </button>
          </div>
        </div>

        {/* Child Subfolders Strip */}
        {childFolders.length > 0 && (
          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center flex-wrap gap-2">
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mr-1">
              {isEn ? 'Subfolders:' : 'Chủ đề con:'}
            </span>
            {childFolders.map((sub) => {
              const count = getCardsForFolderRecursive(sub.id).length;
              return (
                <Link
                  key={sub.id}
                  to={toLocalePath(`/vocab/${sub.id}`)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-900 hover:bg-teal-50 dark:hover:bg-teal-950/60 border border-slate-200 dark:border-slate-700/80 hover:border-teal-300 dark:hover:border-teal-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:text-teal-800 dark:hover:text-teal-300 transition-colors"
                >
                  <Folder className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
                  <span>{sub.name}</span>
                  <span className="text-[11px] text-slate-400 tabular-nums">({count})</span>
                </Link>
              );
            })}
          </div>
        )}

        {/* Utility Toolbar */}
        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setIsAddFormOpen((v) => !v)}
              className="px-3.5 py-2 text-xs font-semibold text-teal-800 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/50 border border-teal-200 dark:border-teal-800/70 rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{isEn ? 'Add word' : 'Thêm từ mới'}</span>
            </button>

            <button
              type="button"
              onClick={() => setIsImportOpen(true)}
              className="px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700/80 rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Upload className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
              <span>{isEn ? 'Import JSON / Text / Kanji' : 'Nhập JSON / Text / Từ Kanji'}</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={isSyncing}
              onClick={() => triggerAnkiSync()}
              className={`px-3.5 py-2 text-xs font-semibold border rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap disabled:opacity-60 ${
                cloudUser
                  ? 'text-teal-800 dark:text-teal-300 bg-teal-50/80 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/50 border-teal-200 dark:border-teal-800/70'
                  : 'text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border-slate-200 dark:border-slate-700/80'
              }`}
              title={
                cloudUser
                  ? isEn
                    ? 'Check and sync both Vocabulary & Kanji decks to Cloud'
                    : 'Kiểm tra và đồng bộ đồng thời Từ vựng & Kanji lên Cloud'
                  : isEn
                  ? 'Sign in to sync Vocabulary & Kanji decks to Cloud'
                  : 'Đăng nhập để đồng bộ Từ vựng & Kanji lên Cloud'
              }
            >
              <Cloud
                className={`w-3.5 h-3.5 shrink-0 ${
                  isSyncing
                    ? 'animate-spin text-teal-700 dark:text-teal-400'
                    : cloudUser
                    ? 'text-teal-700 dark:text-teal-400'
                    : 'text-slate-400'
                }`}
              />
              <span className="tabular-nums">
                {isSyncing
                  ? isEn
                    ? 'Syncing...'
                    : 'Đang đồng bộ...'
                  : cloudUser && hasUnsyncedChanges
                  ? isEn
                    ? 'Pending sync*'
                    : 'Chờ đồng bộ Cloud*'
                  : cloudUser && syncStatus === 'error'
                  ? isEn
                    ? 'Retry sync'
                    : 'Thử đồng bộ lại'
                  : cloudUser && lastSyncedVersion > 0
                  ? isEn
                    ? `Synced · v${lastSyncedVersion}`
                    : `Đã đồng bộ · v${lastSyncedVersion}`
                  : isEn
                  ? 'Cloud sync'
                  : 'Đồng bộ Cloud'}
              </span>
            </button>

            <button
              type="button"
              disabled={isSyncing}
              onClick={() => openCloudInspector()}
              className="px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700/80 rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap disabled:opacity-60"
            >
              <Eye className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
              <span>{isEn ? 'Inspect Cloud' : 'Xem Cloud'}</span>
            </button>

            <button
              type="button"
              onClick={() => handleExportCsv(filteredCards)}
              disabled={filteredCards.length === 0}
              className="px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-45 border border-slate-200 dark:border-slate-700/80 rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
              <span>{isEn ? 'Export CSV' : 'Xuất CSV'}</span>
            </button>

            <button
              type="button"
              onClick={handleExportFolderJson}
              className="px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700/80 rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
              <span>{isEn ? 'Export JSON' : 'Xuất JSON'}</span>
            </button>

            <button
              type="button"
              onClick={() => setIsShareOpen(true)}
              className={`px-3.5 py-2 text-xs font-semibold border rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                folder.isPublic
                  ? 'text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/50 hover:bg-emerald-100 border-emerald-200 dark:border-emerald-800/70'
                  : 'text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border-slate-200 dark:border-slate-700/80'
              }`}
              title={
                isEn
                  ? 'Share this vocabulary deck via a public link'
                  : 'Chia sẻ bộ từ vựng công khai qua đường dẫn cộng đồng'
              }
            >
              <Share2 className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
              <span>
                {folder.isPublic
                  ? isEn
                    ? 'Sharing'
                    : 'Đang chia sẻ'
                  : isEn
                  ? 'Share'
                  : 'Chia sẻ'}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Toast Notification */}
      {toast && (
        <div
          className={`px-4 py-2.5 rounded-xl border text-xs font-medium flex items-center gap-2 ${
            toast.type === 'error'
              ? 'bg-rose-50 dark:bg-rose-950/45 border-rose-200 dark:border-rose-800/70 text-rose-800 dark:text-rose-300'
              : 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800/70 text-emerald-800 dark:text-emerald-300'
          }`}
        >
          {toast.type === 'error' ? (
            <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          )}
          <span>{toast.message}</span>
        </div>
      )}

      {/* Collapsible Add Single Word Form */}
      {isAddFormOpen && (
        <form
          onSubmit={handleAddSingleWord}
          className="bg-white dark:bg-[#131c2e] rounded-2xl border border-teal-200 dark:border-teal-800/70 p-4 sm:p-5 space-y-4 shadow-xs"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              {isEn
                ? `Add word to “${folder.name}”`
                : `Thêm từ vựng vào “${folder.name}”`}
            </h2>
            <button
              type="button"
              onClick={() => setIsAddFormOpen(false)}
              className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-lg cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="pb-2.5 border-b border-slate-100 dark:border-slate-800">
            <CardStudyModeSelector
              value={newCardMode}
              onChange={setNewCardMode}
              label={isEn ? 'Study mode' : 'Kiểu thẻ khi ôn'}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                {isEn ? 'Word' : 'Từ vựng'} <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                autoFocus
                value={newWord}
                onChange={(e) => {
                  setNewWord(e.target.value);
                  setFormError(null);
                }}
                placeholder={isEn ? 'e.g., 図書館' : 'Vd: 図書館'}
                className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 border border-slate-200 dark:border-slate-700/80 rounded-xl focus:outline-none focus:border-teal-600"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                {isEn ? 'Reading (Kana)' : 'Âm đọc (Kana)'}
              </label>
              <input
                type="text"
                value={newReading}
                onChange={(e) => setNewReading(e.target.value)}
                placeholder={isEn ? 'e.g., としょかん' : 'Vd: としょかん'}
                className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 border border-slate-200 dark:border-slate-700/80 rounded-xl focus:outline-none focus:border-teal-600"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                {isEn ? 'Meaning' : 'Nghĩa tiếng Việt'} <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={newMeaning}
                onChange={(e) => {
                  setNewMeaning(e.target.value);
                  setFormError(null);
                }}
                placeholder={isEn ? 'e.g., Library' : 'Vd: Thư viện'}
                className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 border border-slate-200 dark:border-slate-700/80 rounded-xl focus:outline-none focus:border-teal-600"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                {isEn ? 'Part of speech' : 'Từ loại'}
              </label>
              <input
                type="text"
                value={newPos}
                onChange={(e) => setNewPos(e.target.value)}
                placeholder={isEn ? 'e.g., Noun / Suru-verb' : 'Vd: Danh từ / Động từ nhóm 3'}
                className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 border border-slate-200 dark:border-slate-700/80 rounded-xl focus:outline-none focus:border-teal-600"
              />
            </div>

            {!isEn && (
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">Hán-Việt</label>
                <input
                  type="text"
                  value={newHanViet}
                  onChange={(e) => setNewHanViet(e.target.value)}
                  placeholder="Vd: ĐỒ THƯ QUÁN"
                  className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 border border-slate-200 dark:border-slate-700/80 rounded-xl focus:outline-none focus:border-teal-600 uppercase"
                />
              </div>
            )}

            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                {isEn ? 'Note' : 'Ghi chú'}
              </label>
              <input
                type="text"
                value={newNote}
                onChange={(e) => setNewNote(e.target.value)}
                placeholder={isEn ? 'Usage, antonyms...' : 'Cách dùng, từ trái nghĩa...'}
                className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 border border-slate-200 dark:border-slate-700/80 rounded-xl focus:outline-none focus:border-teal-600"
              />
            </div>
          </div>

          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
            <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              {isEn ? (
                <>
                  First example sentence (optional · supports{' '}
                  <code className="text-teal-700 dark:text-teal-400">{'{{c1::word}}'}</code> for Cloze)
                </>
              ) : (
                <>
                  Câu ví dụ đầu tiên (tùy chọn · hỗ trợ{' '}
                  <code className="text-teal-700 dark:text-teal-400">{'{{c1::từ}}'}</code> cho Cloze)
                </>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <input
                type="text"
                value={newExJp}
                onChange={(e) => setNewExJp(e.target.value)}
                placeholder={isEn ? 'Japanese sentence...' : 'Câu tiếng Nhật...'}
                className="px-3 py-2 text-xs bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 border border-slate-200 dark:border-slate-700/80 rounded-xl focus:outline-none focus:border-teal-600"
              />
              <input
                type="text"
                value={newExKana}
                onChange={(e) => setNewExKana(e.target.value)}
                placeholder={isEn ? 'Example kana (optional)...' : 'Kana câu ví dụ (tùy chọn)...'}
                className="px-3 py-2 text-xs bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 border border-slate-200 dark:border-slate-700/80 rounded-xl focus:outline-none focus:border-teal-600"
              />
              <input
                type="text"
                value={newExVi}
                onChange={(e) => setNewExVi(e.target.value)}
                placeholder={isEn ? 'Translation (optional)...' : 'Nghĩa tiếng Việt câu ví dụ...'}
                className="px-3 py-2 text-xs bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 border border-slate-200 dark:border-slate-700/80 rounded-xl focus:outline-none focus:border-teal-600"
              />
            </div>
          </div>

          {formError && <p className="text-xs text-rose-600 dark:text-rose-400 font-medium">{formError}</p>}

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsAddFormOpen(false)}
              className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl cursor-pointer"
            >
              {isEn ? 'Close' : 'Đóng'}
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-bold text-white bg-teal-700 hover:bg-teal-800 rounded-xl cursor-pointer"
            >
              {isEn ? 'Save word' : 'Lưu từ vựng'}
            </button>
          </div>
        </form>
      )}

      {/* Search & Filter Strip */}
      <div className="bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200/90 dark:border-slate-700/80 p-3.5 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="flex-1 flex items-center gap-2 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/60 dark:bg-slate-900 focus-within:bg-white dark:focus-within:bg-[#131c2e] focus-within:border-teal-600">
            <Search className="w-4 h-4 text-slate-400 shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                isEn
                  ? 'Search word, kana, meaning, examples...'
                  : 'Tìm từ vựng, Kana, nghĩa tiếng Việt, Hán-Việt, câu ví dụ...'
              }
              className="flex-1 text-xs sm:text-sm bg-transparent focus:outline-none text-slate-800 dark:text-slate-100 placeholder:text-slate-400"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="text-xs text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
              >
                {isEn ? 'Clear' : 'Xóa'}
              </button>
            )}
          </div>

          <div className="flex items-center flex-wrap gap-2">
            <div className="inline-flex p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
              {(
                [
                  { id: 'all', label: isEn ? `All (${scopeCards.length})` : `Tất cả (${scopeCards.length})` },
                  { id: 'due', label: isEn ? `Due (${dueCards.length})` : `Đến hạn (${dueCards.length})` },
                  {
                    id: 'with-examples',
                    label: isEn
                      ? `With examples (${scopeCards.filter((c) => c.examples.length > 0).length})`
                      : `Có ví dụ (${scopeCards.filter((c) => c.examples.length > 0).length})`,
                  },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilterTab(tab.id)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                    filterTab === tab.id
                      ? 'bg-white dark:bg-[#131c2e] text-slate-900 dark:text-slate-100 shadow-2xs'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {childFolders.length > 0 && (
              <button
                type="button"
                onClick={() => setIncludeSubfolders((v) => !v)}
                className={`px-3 py-2 text-xs font-semibold rounded-xl border transition-colors cursor-pointer whitespace-nowrap ${
                  includeSubfolders
                    ? 'bg-teal-50 dark:bg-teal-950/60 border-teal-200 dark:border-teal-800/70 text-teal-800 dark:text-teal-300'
                    : 'bg-white dark:bg-[#131c2e] border-slate-200 dark:border-slate-700/80 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/70'
                }`}
              >
                {includeSubfolders
                  ? isEn
                    ? 'Include subfolders'
                    : 'Gồm cả thư mục con'
                  : isEn
                  ? 'This folder only'
                  : 'Chỉ thư mục này'}
              </button>
            )}
          </div>
        </div>

        {/* Bulk Action Bar */}
        {selectedIds.size > 0 && (
          <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-teal-800 dark:text-teal-300 tabular-nums">
              {isEn ? `${selectedIds.size} selected` : `Đã chọn ${selectedIds.size} từ vựng`}
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const updated = bulkUpdateCardMode(Array.from(selectedIds), 'both');
                  notify(
                    isEn
                      ? `Enabled 2-way review for ${updated} word${updated === 1 ? '' : 's'}.`
                      : `Đã bật ôn 2 chiều cho ${updated} từ vựng.`
                  );
                }}
                className="px-3 py-1.5 text-xs font-semibold text-teal-800 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/50 border border-teal-200 dark:border-teal-800/70 rounded-xl flex items-center gap-1.5 cursor-pointer"
              >
                <ArrowLeftRight className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
                <span>{isEn ? 'Enable 2-way' : 'Bật 2 chiều'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  const updated = bulkUpdateCardMode(Array.from(selectedIds), 'one-way');
                  notify(
                    isEn
                      ? `Switched ${updated} word${updated === 1 ? '' : 's'} to 1-way review.`
                      : `Đã đổi ${updated} từ vựng về ôn 1 chiều.`
                  );
                }}
                className="px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700/80 rounded-xl flex items-center gap-1.5 cursor-pointer"
              >
                <span>{isEn ? 'Switch to 1-way' : 'Đổi về 1 chiều'}</span>
              </button>

              <button
                type="button"
                onClick={() => handleExportCsv(selectedCardList)}
                className="px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700/80 rounded-xl flex items-center gap-1.5 cursor-pointer"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                <span>{isEn ? 'Export selected CSV' : 'Xuất CSV đã chọn'}</span>
              </button>

              {folders.length > 1 && (
                <button
                  type="button"
                  onClick={() => {
                    const firstOther = folders.find((f) => f.id !== folder.id);
                    setMoveTargetFolderId(firstOther?.id || folder.id);
                    setIsMoveCardsOpen(true);
                  }}
                  className="px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700/80 rounded-xl flex items-center gap-1.5 cursor-pointer"
                >
                  <FolderInput className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
                  <span>{isEn ? 'Move to folder' : 'Chuyển thư mục'}</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  const count = selectedIds.size;
                  deleteCards(Array.from(selectedIds));
                  setSelectedIds(new Set());
                  notify(
                    isEn
                      ? `Deleted ${count} word${count === 1 ? '' : 's'}.`
                      : `Đã xóa ${count} từ vựng.`
                  );
                }}
                className="px-3 py-1.5 text-xs font-semibold text-rose-700 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/45 hover:bg-rose-100 dark:hover:bg-rose-950/70 border border-rose-200 dark:border-rose-800/70 rounded-xl flex items-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{isEn ? 'Delete selected' : 'Xóa đã chọn'}</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Vocab Cards List / Table */}
      <div className="bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200/90 dark:border-slate-700/80 overflow-visible">
        {filteredCards.length === 0 ? (
          <div className="py-14 px-4 text-center space-y-3">
            <BookOpen className="w-9 h-9 text-slate-300 dark:text-slate-600 mx-auto" />
            <div className="space-y-1">
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                {scopeCards.length === 0
                  ? isEn
                    ? 'No vocabulary words in this folder yet'
                    : 'Chưa có từ vựng nào trong chủ đề này'
                  : isEn
                  ? 'No matching vocabulary found'
                  : 'Không tìm thấy từ vựng phù hợp bộ lọc'}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {scopeCards.length === 0
                  ? isEn
                    ? 'Add words one by one, paste JSON, or pull compounds from your Kanji decks.'
                    : 'Bạn có thể thêm từng từ, dán JSON từ AI, hoặc lấy nhanh các từ ghép từ bài Kanji.'
                  : isEn
                  ? 'Try clearing your search or switching to the All tab.'
                  : 'Thử xóa từ khóa tìm kiếm hoặc chuyển sang tab Tất cả.'}
              </p>
            </div>
            {scopeCards.length === 0 && (
              <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setIsAddFormOpen(true)}
                  className="px-4 py-2 text-xs font-bold text-white bg-teal-700 hover:bg-teal-800 rounded-xl cursor-pointer inline-flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{isEn ? 'Add word' : 'Thêm từ mới'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsImportOpen(true)}
                  className="px-4 py-2 text-xs font-semibold text-teal-800 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/50 border border-teal-200 dark:border-teal-800/70 rounded-xl cursor-pointer inline-flex items-center gap-1.5"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>{isEn ? 'Import JSON / Text' : 'Nhập JSON / Text'}</span>
                </button>
              </div>
            )}
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-900 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 [&>th:first-child]:rounded-tl-2xl [&>th:last-child]:rounded-tr-2xl">
                    <th className="py-3 pl-4 pr-2 w-10">
                      <input
                        type="checkbox"
                        checked={allFilteredSelected}
                        onChange={toggleSelectAllFiltered}
                        className="rounded border-slate-300 dark:border-slate-600 text-teal-700 dark:text-teal-400 focus:ring-teal-600 cursor-pointer"
                        aria-label={isEn ? 'Select all' : 'Chọn tất cả'}
                      />
                    </th>
                    <th className="py-3 px-3">{isEn ? 'Word & Reading' : 'Từ vựng & Âm đọc'}</th>
                    <th className="py-3 px-3">{isEn ? 'Meaning & POS' : 'Nghĩa & Từ loại'}</th>
                    <th className="py-3 px-3">{isEn ? 'Example' : 'Câu ví dụ'}</th>
                    <th className="py-3 px-3 whitespace-nowrap">{isEn ? 'SRS Status' : 'Trạng thái SRS'}</th>
                    <th className="py-3 pl-3 pr-4 text-right">{isEn ? 'Actions' : 'Thao tác'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                  {filteredCards.map((card) => {
                    const isTwoWay = card.cardMode === 'both';
                    const isFwdDue = (card.srsState?.dueAt || 0) <= now;
                    const isRevDue = isTwoWay && (card.reverseSrsState?.dueAt ?? 0) <= now;
                    const firstEx = card.examples[0];
                    const isChecked = selectedIds.has(card.id);
                    const originName =
                      card.folderId !== folder.id ? folderNameMap.get(card.folderId) : null;
                    const resolvedHanViet = isEn
                      ? ''
                      : card.hanViet || suggestWordHanViet(card.word, enrichedDetails);

                    return (
                      <tr
                        key={card.id}
                        onClick={() => setActiveCardId(card.id)}
                        className={`transition-colors cursor-pointer ${
                          isChecked ? 'bg-teal-50/60 dark:bg-teal-950/60' : 'hover:bg-slate-50/80 dark:hover:bg-slate-800/70'
                        }`}
                      >
                        <td
                          className="py-3.5 pl-4 pr-2 align-top"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => toggleSelect(card.id)}
                            className="mt-1 rounded border-slate-300 dark:border-slate-600 text-teal-700 dark:text-teal-400 focus:ring-teal-600 cursor-pointer"
                          />
                        </td>
                        <td className="py-3.5 px-3 align-top">
                          <div className="flex items-start gap-2">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                speakJapanese(card.word);
                              }}
                              className="p-1.5 mt-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-teal-100 dark:hover:bg-teal-900/50 text-slate-600 dark:text-slate-300 hover:text-teal-800 dark:hover:text-teal-300 transition-colors shrink-0 cursor-pointer"
                              title={isEn ? 'Listen' : 'Nghe phát âm'}
                            >
                              <Volume2 className="w-3.5 h-3.5" />
                            </button>
                            <div className="min-w-0">
                              <div className="font-kanji text-base font-bold text-slate-900 dark:text-slate-100">
                                <InteractiveKanjiText
                                  text={card.word}
                                  stripCloze={false}
                                  kanjiClassName="hover:text-teal-700 dark:hover:text-teal-300 hover:bg-teal-50 dark:hover:bg-teal-950/60 rounded px-0.5 transition-colors cursor-pointer underline decoration-teal-300/70 decoration-2 underline-offset-4"
                                />
                              </div>
                              {card.reading && (
                                <div className="text-xs text-slate-500 dark:text-slate-400">{card.reading}</div>
                              )}
                              {originName && (
                                <div className="text-[11px] text-teal-700 dark:text-teal-400 mt-0.5">
                                  {isEn ? `Folder: ${originName}` : `Bài: ${originName}`}
                                </div>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-3 align-top max-w-[260px]">
                          <div className="text-xs sm:text-[13px] font-semibold text-slate-900 dark:text-slate-100 leading-snug">
                            {card.meaning}
                          </div>
                          {(card.partOfSpeech || resolvedHanViet) && (
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 flex flex-wrap gap-x-1.5">
                              {resolvedHanViet && (
                                <span
                                  className={
                                    card.hanViet
                                      ? 'font-semibold text-slate-600 dark:text-slate-300 uppercase'
                                      : 'font-medium text-slate-500 dark:text-slate-400 uppercase'
                                  }
                                >
                                  {resolvedHanViet}
                                </span>
                              )}
                              {resolvedHanViet && card.partOfSpeech && <span>·</span>}
                              {card.partOfSpeech && <span>{card.partOfSpeech}</span>}
                            </div>
                          )}
                        </td>
                        <td className="py-3.5 px-3 align-top max-w-[360px]">
                          {firstEx ? (
                            <div className="space-y-0.5">
                              <div className="text-xs text-slate-800 dark:text-slate-100 font-medium line-clamp-2 leading-relaxed">
                                <InteractiveKanjiText
                                  text={firstEx.jp}
                                  highlightTargets={[card.word, card.reading || '']}
                                  kanjiClassName="hover:text-teal-700 dark:hover:text-teal-300 hover:bg-teal-50 dark:hover:bg-teal-950/60 rounded px-0.5 transition-colors cursor-pointer underline decoration-teal-300/60 underline-offset-2"
                                />
                              </div>
                              {!isEn && firstEx.vi && (
                                <div className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-1">
                                  {firstEx.vi}
                                </div>
                              )}
                              {card.examples.length > 1 && (
                                <div className="text-[11px] font-semibold text-teal-700 dark:text-teal-400">
                                  {isEn
                                    ? `+${card.examples.length - 1} more example${card.examples.length - 1 === 1 ? '' : 's'}`
                                    : `+${card.examples.length - 1} câu ví dụ khác`}
                                </div>
                              )}
                            </div>
                          ) : (
                            <span className="text-xs text-slate-400 italic">
                              {isEn ? 'No examples yet' : 'Chưa có ví dụ'}
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-3 align-top whitespace-nowrap tabular-nums">
                          {isTwoWay ? (
                            <div className="space-y-0.5 text-xs">
                              <div className="font-semibold text-teal-700 dark:text-teal-400">
                                {isEn ? '2-way' : '2 chiều'}
                              </div>
                              <div className={isFwdDue ? 'text-amber-700 dark:text-amber-400 font-semibold' : 'text-emerald-700 dark:text-emerald-400'}>
                                {isEn ? 'Fwd' : 'Thuận'}:{' '}
                                {isFwdDue
                                  ? isEn
                                    ? 'Due'
                                    : 'Đến hạn'
                                  : formatIntervalLabel(card.srsState.intervalMinutes)}
                              </div>
                              <div className={isRevDue ? 'text-amber-700 dark:text-amber-400 font-semibold' : 'text-emerald-700 dark:text-emerald-400'}>
                                {isEn ? 'Rev' : 'Đảo'}:{' '}
                                {isRevDue
                                  ? isEn
                                    ? 'Due'
                                    : 'Đến hạn'
                                  : formatIntervalLabel(card.reverseSrsState?.intervalMinutes ?? 0)}
                              </div>
                            </div>
                          ) : isFwdDue ? (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 dark:text-amber-400">
                              <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                              <span>{isEn ? 'Due' : 'Đến hạn ôn'}</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                              <span>
                                {isEn
                                  ? `Review in ${formatIntervalLabel(card.srsState.intervalMinutes)}`
                                  : `Ôn sau ${formatIntervalLabel(card.srsState.intervalMinutes)}`}
                              </span>
                            </span>
                          )}
                        </td>
                        <td
                          className="py-3.5 pl-3 pr-4 align-top text-right whitespace-nowrap"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="relative inline-block text-left" data-vocab-menu>
                            <button
                              type="button"
                              onClick={() =>
                                setOpenRowMenuId((prev) => (prev === card.id ? null : card.id))
                              }
                              className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
                                openRowMenuId === card.id
                                  ? 'bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-slate-600 text-slate-900 dark:text-slate-100'
                                  : 'bg-white dark:bg-[#131c2e] border-transparent hover:border-slate-200 dark:hover:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-100'
                              }`}
                              title={isEn ? 'Word actions' : 'Thao tác từ vựng'}
                              aria-label={isEn ? 'Word actions' : 'Thao tác từ vựng'}
                            >
                              <MoreVertical className="w-4 h-4" />
                            </button>

                            {openRowMenuId === card.id && (
                              <div className="absolute right-0 top-full pt-1 z-30">
                                <div className="w-52 bg-white dark:bg-[#131c2e] rounded-xl border border-slate-200 dark:border-slate-700/80 shadow-xl py-1.5 text-xs">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setOpenRowMenuId(null);
                                      setActiveCardId(card.id);
                                    }}
                                    className="w-full px-3.5 py-2 text-left text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/70 hover:text-teal-800 dark:hover:text-teal-300 flex items-center gap-2.5 cursor-pointer font-medium"
                                  >
                                    <BookOpen className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400 shrink-0" />
                                    <span>{isEn ? 'View details & Edit' : 'Xem chi tiết & Sửa'}</span>
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => {
                                      setOpenRowMenuId(null);
                                      const nextMode: CardStudyMode = isTwoWay ? 'one-way' : 'both';
                                      bulkUpdateCardMode([card.id], nextMode);
                                      notify(
                                        nextMode === 'both'
                                          ? isEn
                                            ? `Enabled 2-way review for "${card.word}".`
                                            : `Đã bật ôn 2 chiều cho "${card.word}".`
                                          : isEn
                                          ? `Switched "${card.word}" to 1-way review.`
                                          : `Đã đổi "${card.word}" về ôn 1 chiều.`
                                      );
                                    }}
                                    className="w-full px-3.5 py-2 text-left text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/70 hover:text-teal-800 dark:hover:text-teal-300 flex items-center gap-2.5 cursor-pointer"
                                  >
                                    <ArrowLeftRight className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400 shrink-0" />
                                    <span>
                                      {isTwoWay
                                        ? isEn
                                          ? 'Switch to 1-way (A → B)'
                                          : 'Đổi về 1 chiều (A → B)'
                                        : isEn
                                        ? 'Enable 2-way (A ↔ B)'
                                        : 'Bật ôn 2 chiều (A ↔ B)'}
                                    </span>
                                  </button>

                                  <div className="my-1 border-t border-slate-100 dark:border-slate-800" />

                                  <button
                                    type="button"
                                    onClick={() => {
                                      setOpenRowMenuId(null);
                                      deleteCard(card.id);
                                      notify(
                                        isEn
                                          ? `Deleted "${card.word}".`
                                          : `Đã xóa "${card.word}".`
                                      );
                                    }}
                                    className="w-full px-3.5 py-2 text-left text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 flex items-center gap-2.5 cursor-pointer"
                                  >
                                    <Trash2 className="w-3.5 h-3.5 shrink-0" />
                                    <span>{isEn ? 'Delete word' : 'Xóa từ này'}</span>
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Card List */}
            <div className="md:hidden divide-y divide-slate-100 dark:divide-slate-800">
              {filteredCards.map((card) => {
                const isTwoWay = card.cardMode === 'both';
                const isFwdDue = (card.srsState?.dueAt || 0) <= now;
                const isRevDue = isTwoWay && (card.reverseSrsState?.dueAt ?? 0) <= now;
                const firstEx = card.examples[0];
                const isChecked = selectedIds.has(card.id);
                const resolvedHanViet = isEn
                  ? ''
                  : card.hanViet || suggestWordHanViet(card.word, enrichedDetails);
                return (
                  <div
                    key={card.id}
                    onClick={() => setActiveCardId(card.id)}
                    className={`p-4 space-y-2 cursor-pointer ${
                      isChecked ? 'bg-teal-50/60 dark:bg-teal-950/60' : 'hover:bg-slate-50/60 dark:hover:bg-slate-800/70'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2.5 min-w-0 flex-1">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => toggleSelect(card.id)}
                          onClick={(e) => e.stopPropagation()}
                          className="mt-1.5 rounded border-slate-300 dark:border-slate-600 text-teal-700 dark:text-teal-400"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-baseline gap-2 flex-wrap">
                            <span className="font-kanji text-lg font-bold text-slate-900 dark:text-slate-100">
                              <InteractiveKanjiText
                                text={card.word}
                                stripCloze={false}
                                kanjiClassName="hover:text-teal-700 dark:hover:text-teal-300 hover:bg-teal-50 dark:hover:bg-teal-950/60 rounded px-0.5 transition-colors cursor-pointer underline decoration-teal-300/70 decoration-2 underline-offset-4"
                              />
                            </span>
                            {card.reading && (
                              <span className="text-xs text-slate-500 dark:text-slate-400">{card.reading}</span>
                            )}
                            {resolvedHanViet && (
                              <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase">
                                · {resolvedHanViet}
                              </span>
                            )}
                          </div>
                          <div className="text-xs font-semibold text-teal-800 dark:text-teal-300 mt-0.5">
                            {card.meaning}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          onClick={() => speakJapanese(card.word)}
                          className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer"
                          aria-label={isEn ? 'Listen' : 'Nghe phát âm'}
                        >
                          <Volume2 className="w-4 h-4" />
                        </button>
                        <div className="relative" data-vocab-menu>
                          <button
                            type="button"
                            onClick={() =>
                              setOpenRowMenuId((prev) => (prev === card.id ? null : card.id))
                            }
                            className={`p-2 rounded-lg border transition-colors cursor-pointer ${
                              openRowMenuId === card.id
                                ? 'bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-slate-600 text-slate-900 dark:text-slate-100'
                                : 'bg-white dark:bg-[#131c2e] border-transparent hover:border-slate-200 dark:hover:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400'
                            }`}
                            aria-label={isEn ? 'Word actions' : 'Thao tác từ vựng'}
                          >
                            <MoreVertical className="w-4 h-4" />
                          </button>

                          {openRowMenuId === card.id && (
                            <div className="absolute right-0 top-full pt-1 z-30">
                              <div className="w-52 bg-white dark:bg-[#131c2e] rounded-xl border border-slate-200 dark:border-slate-700/80 shadow-xl py-1.5 text-xs">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setOpenRowMenuId(null);
                                    setActiveCardId(card.id);
                                  }}
                                  className="w-full px-3.5 py-2 text-left text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/70 hover:text-teal-800 dark:hover:text-teal-300 flex items-center gap-2.5 cursor-pointer font-medium"
                                >
                                  <BookOpen className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400 shrink-0" />
                                  <span>{isEn ? 'View details & Edit' : 'Xem chi tiết & Sửa'}</span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() => {
                                    setOpenRowMenuId(null);
                                    const nextMode: CardStudyMode = isTwoWay ? 'one-way' : 'both';
                                    bulkUpdateCardMode([card.id], nextMode);
                                    notify(
                                      nextMode === 'both'
                                        ? isEn
                                          ? `Enabled 2-way review for "${card.word}".`
                                          : `Đã bật ôn 2 chiều cho "${card.word}".`
                                        : isEn
                                        ? `Switched "${card.word}" to 1-way review.`
                                        : `Đã đổi "${card.word}" về ôn 1 chiều.`
                                    );
                                  }}
                                  className="w-full px-3.5 py-2 text-left text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/70 hover:text-teal-800 dark:hover:text-teal-300 flex items-center gap-2.5 cursor-pointer"
                                >
                                  <ArrowLeftRight className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400 shrink-0" />
                                  <span>
                                    {isTwoWay
                                      ? isEn
                                        ? 'Switch to 1-way (A → B)'
                                        : 'Đổi về 1 chiều (A → B)'
                                      : isEn
                                      ? 'Enable 2-way (A ↔ B)'
                                      : 'Bật ôn 2 chiều (A ↔ B)'}
                                  </span>
                                </button>

                                <div className="my-1 border-t border-slate-100 dark:border-slate-800" />

                                <button
                                  type="button"
                                  onClick={() => {
                                    setOpenRowMenuId(null);
                                    deleteCard(card.id);
                                    notify(
                                      isEn
                                        ? `Deleted "${card.word}".`
                                        : `Đã xóa "${card.word}".`
                                    );
                                  }}
                                  className="w-full px-3.5 py-2 text-left text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 flex items-center gap-2.5 cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5 shrink-0" />
                                  <span>{isEn ? 'Delete word' : 'Xóa từ này'}</span>
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    {firstEx && (
                      <div className="pl-6 text-xs text-slate-600 dark:text-slate-300 space-y-0.5">
                        <div className="line-clamp-2 leading-relaxed">
                          <InteractiveKanjiText
                            text={firstEx.jp}
                            highlightTargets={[card.word, card.reading || '']}
                            kanjiClassName="hover:text-teal-700 dark:hover:text-teal-300 hover:bg-teal-50 dark:hover:bg-teal-950/60 rounded px-0.5 transition-colors cursor-pointer underline decoration-teal-300/60 underline-offset-2"
                          />
                        </div>
                        {!isEn && firstEx.vi && (
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-1">{firstEx.vi}</div>
                        )}
                      </div>
                    )}

                    <div className="pl-6 flex items-center flex-wrap gap-2 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                      <span>
                        {isEn
                          ? `${card.examples.length} example${card.examples.length === 1 ? '' : 's'}`
                          : `${card.examples.length} ví dụ`}
                      </span>
                      <span>·</span>
                      {isTwoWay ? (
                        <>
                          <span className="font-semibold text-teal-700 dark:text-teal-400">
                            {isEn ? '2-way' : '2 chiều'}
                          </span>
                          <span>·</span>
                          <span className={isFwdDue ? 'text-amber-700 dark:text-amber-400 font-semibold' : 'text-emerald-700 dark:text-emerald-400'}>
                            {isEn ? 'Fwd' : 'Thuận'}:{' '}
                            {isFwdDue
                              ? isEn
                                ? 'Due'
                                : 'Đến hạn'
                              : formatIntervalLabel(card.srsState.intervalMinutes)}
                          </span>
                          <span>·</span>
                          <span className={isRevDue ? 'text-amber-700 dark:text-amber-400 font-semibold' : 'text-emerald-700 dark:text-emerald-400'}>
                            {isEn ? 'Rev' : 'Đảo'}:{' '}
                            {isRevDue
                              ? isEn
                                ? 'Due'
                                : 'Đến hạn'
                              : formatIntervalLabel(card.reverseSrsState?.intervalMinutes ?? 0)}
                          </span>
                        </>
                      ) : (
                        <span className={isFwdDue ? 'text-amber-700 dark:text-amber-400 font-semibold' : 'text-emerald-700 dark:text-emerald-400'}>
                          {isFwdDue
                            ? isEn
                              ? 'Due'
                              : 'Đến hạn ôn'
                            : isEn
                            ? `Review in ${formatIntervalLabel(card.srsState.intervalMinutes)}`
                            : `Ôn sau ${formatIntervalLabel(card.srsState.intervalMinutes)}`}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>

      {/* Create Subfolder Modal */}
      {isCreateSubOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200 dark:border-slate-700/80 shadow-2xl w-full max-w-sm p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                {isEn ? 'New subfolder' : 'Thêm chủ đề con'}
              </h3>
              <button
                type="button"
                onClick={() => setIsCreateSubOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const clean = subNameInput.trim();
                if (!clean) return;
                const created = createFolder(clean, folder.id);
                setIsCreateSubOpen(false);
                if (created) {
                  notify(
                    isEn
                      ? `Created subfolder "${created.name}".`
                      : `Đã tạo chủ đề con "${created.name}".`
                  );
                }
              }}
              className="space-y-3"
            >
              <input
                type="text"
                autoFocus
                value={subNameInput}
                onChange={(e) => setSubNameInput(e.target.value)}
                placeholder={isEn ? 'Subfolder name...' : 'Tên chủ đề con...'}
                className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 border border-slate-200 dark:border-slate-700/80 rounded-xl focus:outline-none focus:border-teal-600"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsCreateSubOpen(false)}
                  className="px-3.5 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl cursor-pointer"
                >
                  {isEn ? 'Cancel' : 'Hủy'}
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-bold text-white bg-teal-700 hover:bg-teal-800 rounded-xl cursor-pointer"
                >
                  {isEn ? 'Create' : 'Tạo'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Link Kanji Folder Modal */}
      {isLinkKanjiOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200 dark:border-slate-700/80 shadow-2xl w-full max-w-md p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                {isEn ? 'Link Kanji folder' : 'Liên kết thư mục Kanji cùng chủ đề'}
              </h3>
              <button
                type="button"
                onClick={() => setIsLinkKanjiOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {isEn
                ? 'Quickly link a matching Kanji deck to cross-reference characters while keeping separate SRS schedules.'
                : 'Gắn liên kết nhanh sang bài Kanji tương ứng để đối chiếu chữ Hán khi học chủ đề này mà vẫn giữ riêng lộ trình SRS.'}
            </p>
            <select
              value={linkKanjiChoice}
              onChange={(e) => setLinkKanjiChoice(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-200 dark:border-slate-700/80 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-teal-600"
            >
              <option value="">{isEn ? '-- Not linked --' : '-- Không liên kết --'}</option>
              {kanjiFolderOptions.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsLinkKanjiOpen(false)}
                className="px-3.5 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl cursor-pointer"
              >
                {isEn ? 'Cancel' : 'Hủy'}
              </button>
              <button
                type="button"
                onClick={() => {
                  updateFolderMeta(folder.id, {
                    linkedKanjiFolderId: linkKanjiChoice || null,
                  });
                  setIsLinkKanjiOpen(false);
                  notify(
                    isEn
                      ? 'Updated linked Kanji folder.'
                      : 'Đã cập nhật liên kết thư mục Kanji.'
                  );
                }}
                className="px-4 py-2 text-xs font-bold text-white bg-teal-700 hover:bg-teal-800 rounded-xl cursor-pointer"
              >
                {isEn ? 'Save link' : 'Lưu liên kết'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Move Selected Cards Modal */}
      {isMoveCardsOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200 dark:border-slate-700/80 shadow-2xl w-full max-w-md p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                {isEn
                  ? `Move ${selectedIds.size} word${selectedIds.size === 1 ? '' : 's'} to another folder`
                  : `Chuyển ${selectedIds.size} từ vựng sang thư mục khác`}
              </h3>
              <button
                type="button"
                onClick={() => setIsMoveCardsOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <select
              value={moveTargetFolderId}
              onChange={(e) => setMoveTargetFolderId(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-200 dark:border-slate-700/80 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-teal-600"
            >
              {folders
                .filter((f) => f.id !== folder.id)
                .map((f) => (
                  <option key={f.id} value={f.id}>
                    {getFolderPath(f.id)
                      .map((p) => p.name)
                      .join(' › ')}
                  </option>
                ))}
            </select>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsMoveCardsOpen(false)}
                className="px-3.5 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl cursor-pointer"
              >
                {isEn ? 'Cancel' : 'Hủy'}
              </button>
              <button
                type="button"
                onClick={() => {
                  const res = moveCards(Array.from(selectedIds), moveTargetFolderId);
                  setSelectedIds(new Set());
                  setIsMoveCardsOpen(false);
                  notify(
                    isEn
                      ? `Moved ${res.movedCount} word${res.movedCount === 1 ? '' : 's'}${res.mergedCount > 0 ? ` and merged ${res.mergedCount} duplicate${res.mergedCount === 1 ? '' : 's'}` : ''}.`
                      : `Đã chuyển ${res.movedCount} từ${res.mergedCount > 0 ? ` và gộp ${res.mergedCount} từ trùng` : ''}.`
                  );
                }}
                className="px-4 py-2 text-xs font-bold text-white bg-teal-700 hover:bg-teal-800 rounded-xl cursor-pointer"
              >
                {isEn ? 'Move now' : 'Chuyển ngay'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Batch Import Modal */}
      <VocabBatchImportModal
        isOpen={isImportOpen}
        folderId={folder.id}
        folderName={folder.name}
        onClose={() => setIsImportOpen(false)}
      />

      {/* Card Detail & Examples Editor Modal */}
      <VocabCardDetailModal card={activeCard} onClose={() => setActiveCardId(null)} />

      {/* Public Share Modal */}
      <VocabShareModal
        isOpen={isShareOpen}
        folderId={folder.id}
        onClose={() => setIsShareOpen(false)}
        onNotice={(msg) => notify(msg, 'success')}
      />

      {/* Practice Setup Modal */}
      {practiceSetup && (
        <VocabPracticeSetupModal
          isOpen
          title={practiceSetup.title}
          cards={practiceSetup.cards}
          defaultOnlyDue
          onClose={() => setPracticeSetup(null)}
          onStart={handleLaunchPractice}
        />
      )}

      {/* Practice Session */}
      {practiceSession && (
        <VocabPracticeSession
          title={practiceSession.title}
          cards={practiceSession.cards}
          allPoolCards={cards}
          modes={practiceSession.modes}
          shuffleCards={practiceSession.shuffleCards}
          shuffleModes={practiceSession.shuffleModes}
          onExit={() => setPracticeSession(null)}
        />
      )}
    </div>
  );
};
