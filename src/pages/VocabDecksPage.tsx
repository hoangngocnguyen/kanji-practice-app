import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  AlertTriangle,
  ArrowUpToLine,
  BookMarked,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Cloud,
  Download,
  ExternalLink,
  Eye,
  Folder,
  FolderInput,
  FolderOpen,
  FolderPlus,
  Layers,
  Link2,
  MoreVertical,
  Pencil,
  Play,
  Search,
  Share2,
  Trash2,
  Upload,
  Volume2,
  X,
} from 'lucide-react';
import { useVocab, doesVocabCardMatchQuery, isVocabCardDue } from '../context/VocabContext';
import { useDecks } from '../context/DeckContext';
import { VocabCard, VocabDeckExportBundle, VocabFolder, VocabPracticeMode } from '../types/vocab';
import { VocabPracticeSession } from '../components/vocab/VocabPracticeSession';
import {
  VocabPracticeLaunchConfig,
  VocabPracticeSetupModal,
} from '../components/vocab/VocabPracticeSetupModal';
import { VocabShareModal } from '../components/vocab/VocabShareModal';
import { stripAnkiClozeTags } from '../utils/vocabParser';
import {
  getActiveVocabMistakes,
  loadLocalVocabMistakeBank,
  removeVocabMistake,
  syncVocabMistakeBankFromCloud,
  VOCAB_MISTAKE_BANK_UPDATED_EVENT,
  VocabMistakeRecord,
} from '../services/vocabMistakeBankService';
import { speakJapanese } from '../utils/speech';
import { createInitialSrsState } from '../utils/srsAlgorithm';
import { useLocale } from '../context/LocaleContext';

export const VocabDecksPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { isEn, toLocalePath } = useLocale();
  const {
    folders,
    cards,
    totalDueCount,
    getFolderPath,
    getDescendantFolderIds,
    getCardsForFolderRecursive,
    getDueCardsForFolderRecursive,
    getDueReviewCountForFolderRecursive,
    createFolder,
    updateFolderMeta,
    moveFolder,
    deleteFolder,
    addCard,
    buildExportBundle,
    buildFullExportBundle,
    importVocabBundle,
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

  const latestFoldersRef = useRef(folders);
  latestFoldersRef.current = folders;
  const latestCardsRef = useRef(cards);
  latestCardsRef.current = cards;
  const getCardsRecursiveRef = useRef(getCardsForFolderRecursive);
  getCardsRecursiveRef.current = getCardsForFolderRecursive;
  const getDueCardsRecursiveRef = useRef(getDueCardsForFolderRecursive);
  getDueCardsRecursiveRef.current = getDueCardsForFolderRecursive;

  const [searchQuery, setSearchQuery] = useState('');
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    folders.forEach((f) => {
      if (f.parentId === null) initial[f.id] = true;
    });
    return initial;
  });

  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const menuContainerRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Google Drive-like selection & pointer detection
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isCoarsePointer, setIsCoarsePointer] = useState<boolean>(() =>
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(pointer: coarse)').matches
      : false
  );

  // Inline rename (F2)
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [renameError, setRenameError] = useState<string | null>(null);
  const renameInputRef = useRef<HTMLInputElement | null>(null);
  const isCancellingRenameRef = useRef(false);

  // Right-click Context Menu
  const [contextMenu, setContextMenu] = useState<{
    folder: VocabFolder;
    x: number;
    y: number;
  } | null>(null);
  const contextMenuRef = useRef<HTMLDivElement | null>(null);

  // Drag & Drop state
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dropTargetId, setDropTargetId] = useState<string | '__ROOT__' | null>(null);

  const rowRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3500);
  }, []);

  useEffect(() => {
    if (syncMessage) {
      showToast('success', syncMessage);
      clearSyncMessage();
    } else if (syncError) {
      showToast('error', syncError);
      clearSyncMessage();
    }
  }, [syncMessage, syncError, showToast, clearSyncMessage]);

  // Track pointer type (Desktop mouse vs Mobile touch)
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(pointer: coarse)');
    const update = () => setIsCoarsePointer(mq.matches);
    update();
    mq.addEventListener?.('change', update);
    return () => mq.removeEventListener?.('change', update);
  }, []);

  // Auto-focus & select text when inline rename starts
  useEffect(() => {
    if (renamingId && renameInputRef.current) {
      renameInputRef.current.focus();
      renameInputRef.current.select();
    }
  }, [renamingId]);

  // Close 3-dot menu & Context Menu on outside click / scroll / resize
  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (menuContainerRef.current && !menuContainerRef.current.contains(target)) {
        setOpenMenuId(null);
      }
      if (contextMenuRef.current && !contextMenuRef.current.contains(target)) {
        setContextMenu(null);
      }
    };
    const handleViewportChange = () => {
      setContextMenu(null);
    };
    document.addEventListener('mousedown', onOutside);
    window.addEventListener('scroll', handleViewportChange, true);
    window.addEventListener('resize', handleViewportChange);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      window.removeEventListener('scroll', handleViewportChange, true);
      window.removeEventListener('resize', handleViewportChange);
    };
  }, []);

  // Modals state
  const [folderModal, setFolderModal] = useState<{
    isOpen: boolean;
    mode: 'create' | 'edit';
    parentId: string | null;
    folder: VocabFolder | null;
  }>({ isOpen: false, mode: 'create', parentId: null, folder: null });

  const [folderNameInput, setFolderNameInput] = useState('');
  const [folderDescInput, setFolderDescInput] = useState('');
  const [folderLinkedKanjiId, setFolderLinkedKanjiId] = useState<string>('');
  const [folderFormError, setFolderFormError] = useState<string | null>(null);

  const [moveTarget, setMoveTarget] = useState<VocabFolder | null>(null);
  const [moveDestParentId, setMoveDestParentId] = useState<string>('__ROOT__');
  const [deleteTarget, setDeleteTarget] = useState<VocabFolder | null>(null);
  const [shareFolderId, setShareFolderId] = useState<string | null>(null);

  // Vocab Mistake Bank state
  const [vocabMistakes, setVocabMistakes] = useState<VocabMistakeRecord[]>(() =>
    loadLocalVocabMistakeBank()
  );

  // Practice Setup Modal & Active Practice Session
  const [practiceSetup, setPracticeSetup] = useState<{
    title: string;
    cards: VocabCard[];
    defaultOnlyDue: boolean;
  } | null>(null);
  const [practiceSession, setPracticeSession] = useState<{
    title: string;
    cards: typeof cards;
    modes: VocabPracticeMode[];
    shuffleCards: boolean;
    shuffleModes: boolean;
  } | null>(null);

  useEffect(() => {
    const onUpdated = () => setVocabMistakes(loadLocalVocabMistakeBank());
    window.addEventListener(VOCAB_MISTAKE_BANK_UPDATED_EVENT, onUpdated);
    return () => window.removeEventListener(VOCAB_MISTAKE_BANK_UPDATED_EVENT, onUpdated);
  }, []);

  useEffect(() => {
    if (cloudUser) {
      void syncVocabMistakeBankFromCloud().then((merged) => setVocabMistakes(merged));
    }
  }, [cloudUser]);

  const activeVocabMistakes = useMemo(
    () => getActiveVocabMistakes(vocabMistakes),
    [vocabMistakes]
  );

  const mistakeReviewCards = useMemo<VocabCard[]>(() => {
    const map = new Map(cards.map((c) => [c.id, c]));
    return activeVocabMistakes.map((rec) => {
      const existing = map.get(rec.cardId);
      if (existing) return existing;
      return {
        id: rec.cardId,
        folderId: '',
        word: rec.word,
        reading: rec.reading || '',
        meaning: rec.meaning || '',
        examples: [],
        srsState: createInitialSrsState(rec.lastMistakeAt || Date.now()),
        createdAt: rec.lastMistakeAt || Date.now(),
        updatedAt: rec.lastMistakeAt || Date.now(),
      };
    });
  }, [activeVocabMistakes, cards]);

  // Handle ?quickAddVocab= from Chrome Extension
  const processedQuickAddRef = useRef<string | null>(null);
  useEffect(() => {
    const raw = searchParams.get('quickAddVocab');
    if (!raw || processedQuickAddRef.current === raw) return;
    processedQuickAddRef.current = raw;

    try {
      let parsed: any = null;
      if (raw.trim().startsWith('{')) {
        parsed = JSON.parse(raw);
      } else {
        const bytes = Uint8Array.from(atob(raw), (c) => c.charCodeAt(0));
        parsed = JSON.parse(new TextDecoder().decode(bytes));
      }

      const word = typeof parsed?.word === 'string' ? parsed.word.trim().slice(0, 120) : '';
      const reading = typeof parsed?.reading === 'string' ? parsed.reading.trim().slice(0, 160) : '';
      const meaning = typeof parsed?.meaning === 'string' ? parsed.meaning.trim().slice(0, 300) : '';
      const hanViet = typeof parsed?.hanViet === 'string' ? parsed.hanViet.trim().slice(0, 120) : '';
      const exampleJp =
        typeof parsed?.exampleJp === 'string' ? parsed.exampleJp.trim().slice(0, 500) : '';
      const exampleVi =
        typeof parsed?.exampleVi === 'string' ? parsed.exampleVi.trim().slice(0, 500) : '';
      const requestedFolderName =
        typeof parsed?.folderName === 'string' && parsed.folderName.trim()
          ? parsed.folderName.trim().slice(0, 120)
          : isEn
          ? 'Extension Vocabulary'
          : 'Từ vựng từ Extension';

      if (!word || (!meaning && !reading)) {
        throw new Error(isEn ? 'Missing valid vocabulary data.' : 'Thiếu thông tin từ vựng hợp lệ.');
      }

      const currentFolders = latestFoldersRef.current;
      let targetFolder = currentFolders.find(
        (f) => f.name.trim().toLowerCase() === requestedFolderName.toLowerCase()
      );
      if (!targetFolder) {
        targetFolder =
          createFolder(
            requestedFolderName,
            null,
            isEn
              ? 'Vocabulary quick-saved from Chrome Extension'
              : 'Từ vựng lưu nhanh từ Chrome Extension'
          ) || undefined;
      }

      if (targetFolder) {
        const examples =
          exampleJp
            ? [
                {
                  jp: exampleJp,
                  kana: '',
                  vi: exampleVi || meaning || word,
                },
              ]
            : undefined;
        const result = addCard(targetFolder.id, {
          word,
          reading,
          meaning: meaning || reading || word,
          hanViet: hanViet || undefined,
          examples,
        });
        if (result.card) {
          showToast(
            'success',
            isEn
              ? `Saved "${word}" to "${targetFolder.name}".`
              : `Đã lưu "${word}" vào chủ đề "${targetFolder.name}".`
          );
        }
      }
    } catch {
      showToast(
        'error',
        isEn
          ? 'Could not read vocabulary data sent from the Extension.'
          : 'Không thể đọc dữ liệu từ vựng được gửi từ Extension.'
      );
    } finally {
      const next = new URLSearchParams(searchParams);
      next.delete('quickAddVocab');
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, setSearchParams, createFolder, addCard, showToast, isEn]);

  // Handle ?mistakes=1 shortcut
  useEffect(() => {
    if (searchParams.get('mistakes') === '1' && mistakeReviewCards.length > 0) {
      setPracticeSetup({
        title: isEn
          ? `Frequent mistakes (${mistakeReviewCards.length} words)`
          : `Từ vựng hay sai (${mistakeReviewCards.length} từ)`,
        cards: mistakeReviewCards,
        defaultOnlyDue: false,
      });
      const next = new URLSearchParams(searchParams);
      next.delete('mistakes');
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, setSearchParams, mistakeReviewCards, isEn]);

  const kanjiFolderPathOptions = useMemo(() => {
    return kanjiFolders
      .map((kf) => ({
        id: kf.id,
        label: getKanjiFolderPath(kf.id)
          .map((p) => p.name)
          .join(' › '),
      }))
      .sort((a, b) => a.label.localeCompare(b.label, 'vi'));
  }, [kanjiFolders, getKanjiFolderPath]);

  const kanjiFolderMap = useMemo(
    () => new Map(kanjiFolders.map((kf) => [kf.id, kf])),
    [kanjiFolders]
  );

  const folderIdSet = useMemo(() => new Set(folders.map((f) => f.id)), [folders]);

  const rootFolders = useMemo(
    () =>
      folders
        .filter((f) => !f.parentId || !folderIdSet.has(f.parentId))
        .sort((a, b) => a.sortOrder - b.sortOrder || a.createdAt - b.createdAt),
    [folders, folderIdSet]
  );

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const matchingFolders = useMemo(
    () =>
      normalizedQuery
        ? folders.filter(
            (f) =>
              f.name.toLowerCase().includes(normalizedQuery) ||
              (f.description || '').toLowerCase().includes(normalizedQuery)
          )
        : null,
    [folders, normalizedQuery]
  );

  const matchingCards = useMemo(
    () =>
      normalizedQuery
        ? cards.filter((c) => doesVocabCardMatchQuery(c, searchQuery)).slice(0, 30)
        : [],
    [cards, normalizedQuery, searchQuery]
  );

  const totalExampleCount = useMemo(
    () => cards.reduce((sum, c) => sum + (c.examples?.length || 0), 0),
    [cards]
  );

  const masteredCount = useMemo(
    () =>
      cards.filter(
        (c) =>
          (c.srsState?.repetitions || 0) >= 2 &&
          (c.srsState?.intervalMinutes || 0) >= 6 * 24 * 60
      ).length,
    [cards]
  );

  const openGlobalPracticeSetup = () => {
    const emptyMsg = isEn
      ? 'No vocabulary yet. Open a folder to add words or import JSON.'
      : 'Chưa có từ vựng nào. Hãy mở một thư mục và thêm hoặc nhập JSON.';
    if (cards.length === 0) {
      showToast('error', emptyMsg);
      return;
    }
    void runSyncGate('start_session', () => {
      const freshCards = latestCardsRef.current;
      if (freshCards.length === 0) {
        showToast('error', emptyMsg);
        return;
      }
      setPracticeSetup({
        title: isEn ? 'My Vocabulary Library' : 'Tủ Từ vựng của tôi',
        cards: freshCards,
        defaultOnlyDue: true,
      });
    });
  };

  const openFolderPracticeSetup = (folder: VocabFolder) => {
    const preCheckCards = getCardsForFolderRecursive(folder.id);
    if (preCheckCards.length === 0) {
      navigate(toLocalePath(`/vocab/${folder.id}`));
      return;
    }
    void runSyncGate('start_session', () => {
      const currentFolder =
        latestFoldersRef.current.find((f) => f.id === folder.id) || folder;
      const allFolderCards = getCardsRecursiveRef.current(currentFolder.id);
      if (allFolderCards.length === 0) {
        navigate(toLocalePath(`/vocab/${currentFolder.id}`));
        return;
      }
      setPracticeSetup({
        title: currentFolder.name,
        cards: allFolderCards,
        defaultOnlyDue: true,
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

  const openCreateFolderModal = (parentId: string | null) => {
    setFolderModal({ isOpen: true, mode: 'create', parentId, folder: null });
    setFolderNameInput('');
    setFolderDescInput('');
    setFolderLinkedKanjiId('');
    setFolderFormError(null);
  };

  const openEditFolderModal = (folder: VocabFolder) => {
    setFolderModal({ isOpen: true, mode: 'edit', parentId: folder.parentId, folder });
    setFolderNameInput(folder.name);
    setFolderDescInput(folder.description || '');
    setFolderLinkedKanjiId(folder.linkedKanjiFolderId || '');
    setFolderFormError(null);
    setOpenMenuId(null);
  };

  const handleSubmitFolderForm = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = folderNameInput.trim();
    if (!clean) {
      setFolderFormError(
        isEn ? 'Please enter a topic / folder name.' : 'Vui lòng nhập tên chủ đề / thư mục.'
      );
      return;
    }

    if (folderModal.mode === 'create') {
      const created = createFolder(
        clean,
        folderModal.parentId,
        folderDescInput,
        folderLinkedKanjiId || null
      );
      if (created) {
        if (folderModal.parentId) {
          setExpandedIds((prev) => ({ ...prev, [folderModal.parentId!]: true }));
        }
        showToast(
          'success',
          isEn ? `Created folder "${created.name}".` : `Đã tạo thư mục "${created.name}".`
        );
      }
    } else if (folderModal.folder) {
      updateFolderMeta(folderModal.folder.id, {
        name: clean,
        description: folderDescInput,
        linkedKanjiFolderId: folderLinkedKanjiId || null,
      });
      showToast(
        'success',
        isEn ? `Updated folder "${clean}".` : `Đã cập nhật thư mục "${clean}".`
      );
    }

    setFolderModal({ isOpen: false, mode: 'create', parentId: null, folder: null });
  };

  const handleOpenMoveModal = (folder: VocabFolder) => {
    setMoveTarget(folder);
    setMoveDestParentId(folder.parentId || '__ROOT__');
    setOpenMenuId(null);
  };

  const handleConfirmMove = () => {
    if (!moveTarget) return;
    const dest = moveDestParentId === '__ROOT__' ? null : moveDestParentId;
    const ok = moveFolder(moveTarget.id, dest);
    if (!ok) {
      showToast(
        'error',
        isEn
          ? 'Cannot move a folder into itself or its subfolder.'
          : 'Không thể di chuyển thư mục vào chính nó hoặc thư mục con.'
      );
      return;
    }
    if (dest) {
      setExpandedIds((prev) => ({ ...prev, [dest]: true }));
    }
    showToast(
      'success',
      isEn ? `Moved "${moveTarget.name}".` : `Đã di chuyển "${moveTarget.name}".`
    );
    setMoveTarget(null);
  };

  const handleExportFolder = (folderId: string) => {
    const bundle = buildExportBundle(folderId);
    if (!bundle) return;
    const target = folders.find((f) => f.id === folderId);
    const safeName = (target?.name || 'vocab-deck')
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
  };

  const handleExportAll = () => {
    if (folders.length === 0) {
      showToast(
        'error',
        isEn ? 'No vocabulary folders to export yet.' : 'Chưa có thư mục từ vựng nào để xuất.'
      );
      return;
    }
    const bundle = buildFullExportBundle();
    const json = JSON.stringify(bundle, null, 2);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = isEn ? 'kanjiflow-all-vocab.json' : 'kho-tu-vung-toan-bo.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast(
      'success',
      isEn
        ? `Exported ${bundle.folders.length} folders and ${bundle.cards.length} words.`
        : `Đã xuất ${bundle.folders.length} thư mục và ${bundle.cards.length} từ vựng.`
    );
  };

  const handleImportBundleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as VocabDeckExportBundle;
      if (!parsed || !Array.isArray(parsed.folders) || !Array.isArray(parsed.cards)) {
        showToast(
          'error',
          isEn
            ? 'This JSON is not a valid vocabulary backup bundle. To import a plain word list, open a folder and choose "Import JSON / Text".'
            : 'File JSON không phải gói sao lưu thư mục Từ vựng hợp lệ. Để nhập danh sách từ JSON đơn giản, hãy mở 1 thư mục và chọn "Nhập JSON / Text".'
        );
        return;
      }
      const res = importVocabBundle(parsed, null);
      if (res.folderCount === 0) {
        showToast(
          'error',
          isEn ? 'No valid folders found in the file.' : 'Không có thư mục hợp lệ nào trong file.'
        );
        return;
      }
      showToast(
        'success',
        isEn
          ? `Imported ${res.folderCount} folders and ${res.cardCount} vocabulary cards.`
          : `Đã nhập ${res.folderCount} thư mục và ${res.cardCount} thẻ từ vựng.`
      );
    } catch {
      showToast(
        'error',
        isEn
          ? 'Could not read the JSON file. Please check its format.'
          : 'Không thể đọc file JSON. Vui lòng kiểm tra định dạng.'
      );
    }
  };

  const moveDescendantSet = useMemo(
    () => (moveTarget ? new Set(getDescendantFolderIds(moveTarget.id)) : new Set<string>()),
    [moveTarget, getDescendantFolderIds]
  );

  // Flattened list of currently visible folders for ArrowUp/ArrowDown keyboard navigation
  const visibleFolders = useMemo(() => {
    if (matchingFolders) return matchingFolders;
    const result: VocabFolder[] = [];
    const walk = (list: VocabFolder[]) => {
      for (const child of list) {
        result.push(child);
        if (expandedIds[child.id]) {
          const children = folders
            .filter((f) => f.parentId === child.id)
            .sort((a, b) => a.sortOrder - b.sortOrder || a.createdAt - b.createdAt);
          walk(children);
        }
      }
    };
    walk(rootFolders);
    return result;
  }, [folders, rootFolders, expandedIds, matchingFolders]);

  const isDescendantOrSelf = useCallback(
    (sourceId: string, targetId: string): boolean => {
      if (sourceId === targetId) return true;
      return getDescendantFolderIds(sourceId).includes(targetId);
    },
    [getDescendantFolderIds]
  );

  const startInlineRename = useCallback((folder: VocabFolder) => {
    isCancellingRenameRef.current = false;
    setSelectedId(folder.id);
    setRenamingId(folder.id);
    setRenameValue(folder.name);
    setRenameError(null);
    setOpenMenuId(null);
    setContextMenu(null);
  }, []);

  const commitInlineRename = useCallback(() => {
    if (!renamingId || isCancellingRenameRef.current) {
      isCancellingRenameRef.current = false;
      return;
    }
    const targetFolder = folders.find((f) => f.id === renamingId);
    if (!targetFolder) {
      setRenamingId(null);
      return;
    }
    const trimmed = renameValue.trim();
    if (!trimmed) {
      setRenameError(
        isEn ? 'Folder name cannot be empty.' : 'Tên thư mục không được để trống.'
      );
      window.setTimeout(() => renameInputRef.current?.focus(), 0);
      return;
    }
    if (trimmed === targetFolder.name) {
      setRenamingId(null);
      setRenameError(null);
      return;
    }
    const hasDuplicate = folders.some(
      (f) =>
        f.id !== targetFolder.id &&
        f.parentId === targetFolder.parentId &&
        f.name.trim().toLowerCase() === trimmed.toLowerCase()
    );
    if (hasDuplicate) {
      setRenameError(
        isEn
          ? 'A folder with this name already exists at this level.'
          : 'Đã có thư mục cùng tên ở cấp này.'
      );
      window.setTimeout(() => renameInputRef.current?.focus(), 0);
      return;
    }
    updateFolderMeta(renamingId, { name: trimmed });
    setRenamingId(null);
    setRenameError(null);
  }, [renamingId, renameValue, folders, updateFolderMeta, isEn]);

  const cancelInlineRename = useCallback(() => {
    isCancellingRenameRef.current = true;
    setRenamingId(null);
    setRenameError(null);
  }, []);

  const toggleExpand = useCallback((id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  }, []);

  const handleOpenContextMenu = (e: React.MouseEvent, folder: VocabFolder) => {
    e.preventDefault();
    e.stopPropagation();
    setSelectedId(folder.id);
    setOpenMenuId(null);

    const menuWidth = 240;
    const menuHeight = 300;
    const x = Math.min(e.clientX, window.innerWidth - menuWidth - 12);
    const y = Math.min(e.clientY, window.innerHeight - menuHeight - 12);

    setContextMenu({ folder, x: Math.max(8, x), y: Math.max(8, y) });
  };

  const handleDropOnTarget = (targetParentId: string | null) => {
    if (!draggingId) return;
    const sourceFolder = folders.find((f) => f.id === draggingId);
    if (!sourceFolder) return;

    if (targetParentId !== null && isDescendantOrSelf(draggingId, targetParentId)) {
      showToast(
        'error',
        isEn
          ? 'Cannot move a folder into itself or its subfolder.'
          : 'Không thể di chuyển thư mục vào chính nó hoặc thư mục con.'
      );
      setDraggingId(null);
      setDropTargetId(null);
      return;
    }

    const ok = moveFolder(draggingId, targetParentId);
    if (!ok) {
      showToast('error', isEn ? 'Could not move folder.' : 'Không thể di chuyển thư mục.');
    } else {
      if (targetParentId) {
        setExpandedIds((prev) => ({ ...prev, [targetParentId]: true }));
        const targetFolder = folders.find((f) => f.id === targetParentId);
        showToast(
          'success',
          isEn
            ? `Moved "${sourceFolder.name}" into "${targetFolder?.name || 'destination folder'}"`
            : `Đã chuyển "${sourceFolder.name}" vào "${targetFolder?.name || 'thư mục đích'}"`
        );
      } else {
        showToast(
          'success',
          isEn
            ? `Moved "${sourceFolder.name}" to root`
            : `Đã đưa "${sourceFolder.name}" ra thư mục gốc`
        );
      }
      setSelectedId(draggingId);
    }

    setDraggingId(null);
    setDropTargetId(null);
  };

  const anyModalOpen =
    folderModal.isOpen ||
    Boolean(moveTarget) ||
    Boolean(deleteTarget) ||
    Boolean(practiceSession);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (anyModalOpen || renamingId) return;

      const activeTag = (document.activeElement as HTMLElement | null)?.tagName;
      if (activeTag === 'INPUT' || activeTag === 'TEXTAREA' || activeTag === 'SELECT') {
        return;
      }

      if (e.key === 'Escape') {
        if (contextMenu) {
          setContextMenu(null);
          return;
        }
        if (openMenuId) {
          setOpenMenuId(null);
          return;
        }
        setSelectedId(null);
        return;
      }

      if (visibleFolders.length === 0) return;

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        const idx = selectedId
          ? visibleFolders.findIndex((f) => f.id === selectedId)
          : -1;
        const nextIdx = idx < visibleFolders.length - 1 ? idx + 1 : 0;
        const nextId = visibleFolders[nextIdx].id;
        setSelectedId(nextId);
        rowRefs.current[nextId]?.scrollIntoView({ block: 'nearest' });
        return;
      }

      if (e.key === 'ArrowUp') {
        e.preventDefault();
        const idx = selectedId
          ? visibleFolders.findIndex((f) => f.id === selectedId)
          : -1;
        const prevIdx = idx > 0 ? idx - 1 : visibleFolders.length - 1;
        const prevId = visibleFolders[prevIdx].id;
        setSelectedId(prevId);
        rowRefs.current[prevId]?.scrollIntoView({ block: 'nearest' });
        return;
      }

      if (!selectedId) return;
      const selectedFolder = folders.find((f) => f.id === selectedId);
      if (!selectedFolder) return;

      if (e.key === 'ArrowRight' && !matchingFolders) {
        const children = folders
          .filter((f) => f.parentId === selectedFolder.id)
          .sort((a, b) => a.sortOrder - b.sortOrder || a.createdAt - b.createdAt);
        if (children.length > 0) {
          e.preventDefault();
          if (!expandedIds[selectedFolder.id]) {
            setExpandedIds((prev) => ({ ...prev, [selectedFolder.id]: true }));
          } else {
            setSelectedId(children[0].id);
            rowRefs.current[children[0].id]?.scrollIntoView({ block: 'nearest' });
          }
        }
        return;
      }

      if (e.key === 'ArrowLeft' && !matchingFolders) {
        const hasChildren = folders.some((f) => f.parentId === selectedFolder.id);
        if (hasChildren && expandedIds[selectedFolder.id]) {
          e.preventDefault();
          setExpandedIds((prev) => ({ ...prev, [selectedFolder.id]: false }));
        } else if (selectedFolder.parentId) {
          e.preventDefault();
          setSelectedId(selectedFolder.parentId);
          rowRefs.current[selectedFolder.parentId]?.scrollIntoView({ block: 'nearest' });
        }
        return;
      }

      if (e.key === 'Enter') {
        e.preventDefault();
        navigate(toLocalePath(`/vocab/${selectedFolder.id}`));
        return;
      }

      if (e.key === 'F2') {
        e.preventDefault();
        startInlineRename(selectedFolder);
        return;
      }

      if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        setDeleteTarget(selectedFolder);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [
    anyModalOpen,
    renamingId,
    contextMenu,
    openMenuId,
    visibleFolders,
    selectedId,
    folders,
    expandedIds,
    matchingFolders,
    navigate,
    toLocalePath,
    startInlineRename,
  ]);

  const renderFolderRow = (folder: VocabFolder, depth = 0) => {
    const children = folders
      .filter((f) => f.parentId === folder.id)
      .sort((a, b) => a.sortOrder - b.sortOrder || a.createdAt - b.createdAt);
    const hasChildren = children.length > 0;
    const isExpanded = !!expandedIds[folder.id];
    const allCards = getCardsForFolderRecursive(folder.id);
    const dueCount = getDueReviewCountForFolderRecursive(folder.id);
    const isMenuOpen = openMenuId === folder.id;
    const isSelected = selectedId === folder.id;
    const isRenaming = renamingId === folder.id;
    const isDragging = draggingId === folder.id;
    const isDropOver = dropTargetId === folder.id && draggingId !== null;
    const isInvalidDrop =
      isDropOver && draggingId ? isDescendantOrSelf(draggingId, folder.id) : false;
    const linkedKanji = folder.linkedKanjiFolderId
      ? kanjiFolderMap.get(folder.linkedKanjiFolderId)
      : undefined;

    return (
      <div key={folder.id}>
        <div
          ref={(el) => {
            rowRefs.current[folder.id] = el;
          }}
          draggable={!isRenaming}
          onDragStart={(e) => {
            if (isRenaming) return;
            e.dataTransfer.effectAllowed = 'move';
            e.dataTransfer.setData('text/plain', folder.id);
            setDraggingId(folder.id);
            setSelectedId(folder.id);
            setContextMenu(null);
            setOpenMenuId(null);
          }}
          onDragEnd={() => {
            setDraggingId(null);
            setDropTargetId(null);
          }}
          onDragOver={(e) => {
            if (!draggingId || draggingId === folder.id) return;
            e.preventDefault();
            e.dataTransfer.dropEffect = isDescendantOrSelf(draggingId, folder.id)
              ? 'none'
              : 'move';
            if (dropTargetId !== folder.id) {
              setDropTargetId(folder.id);
            }
          }}
          onDragLeave={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node)) {
              if (dropTargetId === folder.id) {
                setDropTargetId(null);
              }
            }
          }}
          onDrop={(e) => {
            e.preventDefault();
            e.stopPropagation();
            handleDropOnTarget(folder.id);
          }}
          onClick={() => {
            if (isRenaming) return;
            setContextMenu(null);
            if (isCoarsePointer) {
              navigate(toLocalePath(`/vocab/${folder.id}`));
            } else {
              setSelectedId(folder.id);
            }
          }}
          onDoubleClick={() => {
            if (isRenaming || isCoarsePointer) return;
            navigate(toLocalePath(`/vocab/${folder.id}`));
          }}
          onContextMenu={(e) => handleOpenContextMenu(e, folder)}
          className={`group flex items-center justify-between gap-3 px-4 py-3 transition-colors select-none cursor-pointer border-l-2 ${
            isDragging ? 'opacity-45' : ''
          } ${
            isDropOver
              ? isInvalidDrop
                ? 'bg-rose-50/70 dark:bg-rose-950/45 ring-2 ring-inset ring-rose-400 border-l-rose-500'
                : 'bg-teal-50/90 dark:bg-teal-950/60 ring-2 ring-inset ring-teal-600 border-l-teal-700'
              : isSelected
              ? 'bg-teal-50/75 dark:bg-teal-950/60 border-l-teal-700'
              : 'border-l-transparent hover:bg-slate-50/90 dark:hover:bg-slate-800/70'
          }`}
          style={{ paddingLeft: `${depth * 24 + 14}px` }}
        >
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                if (hasChildren) {
                  toggleExpand(folder.id);
                }
              }}
              onDoubleClick={(e) => e.stopPropagation()}
              className={`p-1 rounded-lg transition-colors shrink-0 ${
                hasChildren
                  ? 'text-slate-500 dark:text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-700 cursor-pointer'
                  : 'text-transparent pointer-events-none'
              }`}
              aria-label={isExpanded ? (isEn ? 'Collapse' : 'Thu gọn') : isEn ? 'Expand' : 'Mở rộng'}
            >
              {isExpanded ? (
                <ChevronDown className="w-4 h-4" />
              ) : (
                <ChevronRight className="w-4 h-4" />
              )}
            </button>

            <div
              className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 transition-colors ${
                isSelected
                  ? 'bg-teal-100/80 dark:bg-teal-900/50 border-teal-300 dark:border-teal-700/80 text-teal-800 dark:text-teal-300'
                  : 'bg-teal-50/80 dark:bg-teal-950/60 border-teal-100 dark:border-teal-800/70 text-teal-700 dark:text-teal-400'
              }`}
            >
              {isExpanded && hasChildren ? (
                <FolderOpen className="w-4 h-4" />
              ) : (
                <Folder className="w-4 h-4" />
              )}
            </div>

            <div className="min-w-0 flex-1">
              {isRenaming ? (
                <div
                  className="space-y-1 max-w-md"
                  onClick={(e) => e.stopPropagation()}
                  onDoubleClick={(e) => e.stopPropagation()}
                >
                  <input
                    ref={renameInputRef}
                    type="text"
                    value={renameValue}
                    onChange={(e) => {
                      setRenameValue(e.target.value);
                      if (renameError) setRenameError(null);
                    }}
                    onKeyDown={(e) => {
                      e.stopPropagation();
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        commitInlineRename();
                      } else if (e.key === 'Escape') {
                        e.preventDefault();
                        cancelInlineRename();
                      }
                    }}
                    onBlur={commitInlineRename}
                    className={`w-full px-2.5 py-1 text-sm font-semibold text-slate-900 dark:text-slate-100 bg-white dark:bg-[#1e293b] border rounded-lg focus:outline-none focus:ring-2 ${
                      renameError
                        ? 'border-rose-400 focus:ring-rose-500/20'
                        : 'border-teal-600 focus:ring-teal-600/20'
                    }`}
                  />
                  {renameError && (
                    <p className="text-[11px] text-rose-600 dark:text-rose-400 font-medium">{renameError}</p>
                  )}
                </div>
              ) : (
                <div className="flex items-center gap-2 flex-wrap min-w-0">
                  <span
                    className={`text-sm font-semibold transition-colors truncate ${
                      isSelected
                        ? 'text-teal-900 dark:text-teal-200'
                        : 'text-slate-900 dark:text-slate-100 group-hover:text-teal-800'
                    }`}
                  >
                    {folder.name}
                  </span>
                  {linkedKanji && (
                    <Link
                      to={toLocalePath(`/decks/${linkedKanji.id}`)}
                      onClick={(e) => e.stopPropagation()}
                      onDoubleClick={(e) => e.stopPropagation()}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-teal-700 dark:text-teal-400 hover:text-teal-900 dark:hover:text-teal-200 hover:underline shrink-0"
                      title={
                        isEn
                          ? 'Open linked Kanji folder'
                          : 'Chuyển sang thư mục Kanji cùng chủ đề'
                      }
                    >
                      <Link2 className="w-3 h-3" />
                      <span className="truncate max-w-[160px]">Kanji: {linkedKanji.name}</span>
                    </Link>
                  )}
                  {isDropOver && !isInvalidDrop && (
                    <span className="text-[11px] font-semibold text-teal-700 dark:text-teal-400 shrink-0">
                      {isEn ? '· Drop here' : '· Thả vào đây'}
                    </span>
                  )}
                </div>
              )}

              <div className="flex items-center flex-wrap gap-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
                <span>
                  {isEn ? `${allCards.length} words` : `${allCards.length} từ vựng`}
                </span>
                {hasChildren && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>
                      {isEn ? `${children.length} subfolders` : `${children.length} chủ đề con`}
                    </span>
                  </>
                )}
                {dueCount > 0 ? (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-teal-700 dark:text-teal-400 font-semibold">
                      {isEn ? `${dueCount} due` : `${dueCount} lượt đến hạn ôn`}
                    </span>
                  </>
                ) : (
                  allCards.length > 0 && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="text-emerald-700 dark:text-emerald-400 font-medium">
                        {isEn ? 'All caught up today' : 'Đã ôn xong hôm nay'}
                      </span>
                    </>
                  )
                )}
              </div>
            </div>
          </div>

          <div
            className="flex items-center gap-2 shrink-0 relative"
            onClick={(e) => e.stopPropagation()}
            onDoubleClick={(e) => e.stopPropagation()}
            onMouseLeave={() => {
              if (openMenuId === folder.id) {
                setOpenMenuId(null);
              }
            }}
          >
            {allCards.length > 0 && (
              <button
                type="button"
                onClick={() => openFolderPracticeSetup(folder)}
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-teal-800 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/50 border border-teal-200 dark:border-teal-800/70 rounded-xl transition-colors cursor-pointer whitespace-nowrap"
              >
                <Play className="w-3 h-3 fill-current" />
                <span>
                  {dueCount > 0
                    ? isEn
                      ? `Review (${dueCount})`
                      : `Ôn (${dueCount})`
                    : isEn
                    ? `Practice (${allCards.length})`
                    : `Luyện (${allCards.length})`}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                setContextMenu(null);
                setSelectedId(folder.id);
                setOpenMenuId((prev) => (prev === folder.id ? null : folder.id));
              }}
              className={`p-2 rounded-xl border transition-colors cursor-pointer ${
                isMenuOpen
                  ? 'bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-slate-600 text-slate-900 dark:text-slate-100'
                  : 'bg-white dark:bg-[#131c2e] border-transparent hover:border-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-100'
              }`}
              title={isEn ? 'Folder actions' : 'Thao tác thư mục'}
              aria-label={isEn ? 'Folder actions' : 'Thao tác thư mục'}
            >
              <MoreVertical className="w-4 h-4" />
            </button>

            {isMenuOpen && (
              <div
                ref={menuContainerRef}
                className="absolute right-0 top-full pt-1 z-30"
              >
                <div className="w-60 bg-white dark:bg-[#131c2e] rounded-xl border border-slate-200 dark:border-slate-700/80 shadow-xl py-1.5 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setOpenMenuId(null);
                      navigate(toLocalePath(`/vocab/${folder.id}`));
                    }}
                    className="w-full px-3.5 py-2 text-left text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/70 hover:text-teal-800 dark:hover:text-teal-300 flex items-center justify-between gap-2 cursor-pointer"
                  >
                    <span className="flex items-center gap-2.5">
                      <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
                      <span>{isEn ? 'Open deck' : 'Mở bộ từ vựng'}</span>
                    </span>
                    <span className="text-[10px] text-slate-400 hidden sm:inline">Enter</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setOpenMenuId(null);
                      setExpandedIds((prev) => ({ ...prev, [folder.id]: true }));
                      openCreateFolderModal(folder.id);
                    }}
                    className="w-full px-3.5 py-2 text-left text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/70 hover:text-teal-800 dark:hover:text-teal-300 flex items-center gap-2.5 cursor-pointer"
                  >
                    <FolderPlus className="w-3.5 h-3.5 text-slate-400" />
                    <span>{isEn ? 'Add subfolder' : 'Thêm thư mục con'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => startInlineRename(folder)}
                    className="w-full px-3.5 py-2 text-left text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/70 hover:text-teal-800 dark:hover:text-teal-300 flex items-center justify-between gap-2 cursor-pointer"
                  >
                    <span className="flex items-center gap-2.5">
                      <Pencil className="w-3.5 h-3.5 text-slate-400" />
                      <span>{isEn ? 'Rename folder' : 'Đổi tên thư mục'}</span>
                    </span>
                    <span className="text-[10px] text-slate-400 hidden sm:inline">F2</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => openEditFolderModal(folder)}
                    className="w-full px-3.5 py-2 text-left text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/70 hover:text-teal-800 dark:hover:text-teal-300 flex items-center gap-2.5 cursor-pointer"
                  >
                    <Link2 className="w-3.5 h-3.5 text-slate-400" />
                    <span>
                      {isEn ? 'Edit description & Kanji link' : 'Sửa mô tả & liên kết Kanji'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleOpenMoveModal(folder)}
                    className="w-full px-3.5 py-2 text-left text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/70 hover:text-teal-800 dark:hover:text-teal-300 flex items-center gap-2.5 cursor-pointer"
                  >
                    <FolderInput className="w-3.5 h-3.5 text-slate-400" />
                    <span>{isEn ? 'Move to...' : 'Di chuyển đến...'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setOpenMenuId(null);
                      setShareFolderId(folder.id);
                    }}
                    className="w-full px-3.5 py-2 text-left text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/70 hover:text-teal-800 dark:hover:text-teal-300 flex items-center justify-between gap-2 cursor-pointer"
                  >
                    <span className="flex items-center gap-2.5">
                      <Share2 className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
                      <span>{isEn ? 'Public share' : 'Chia sẻ công khai'}</span>
                    </span>
                    {folder.isPublic && (
                      <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400">
                        {isEn ? 'On' : 'Đang bật'}
                      </span>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setOpenMenuId(null);
                      handleExportFolder(folder.id);
                    }}
                    className="w-full px-3.5 py-2 text-left text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/70 hover:text-teal-800 dark:hover:text-teal-300 flex items-center gap-2.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5 text-slate-400" />
                    <span>{isEn ? 'Export JSON' : 'Xuất file JSON'}</span>
                  </button>

                  <div className="my-1 border-t border-slate-100 dark:border-slate-800" />

                  <button
                    type="button"
                    onClick={() => {
                      setOpenMenuId(null);
                      setDeleteTarget(folder);
                    }}
                    className="w-full px-3.5 py-2 text-left text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 flex items-center justify-between gap-2 cursor-pointer"
                  >
                    <span className="flex items-center gap-2.5">
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{isEn ? 'Delete folder' : 'Xóa thư mục'}</span>
                    </span>
                    <span className="text-[10px] text-rose-400 hidden sm:inline">Del</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {hasChildren && isExpanded && !matchingFolders && (
          <div className="divide-y divide-slate-100 dark:divide-slate-800 border-t border-slate-100 dark:border-slate-800">
            {children.map((child) => renderFolderRow(child, depth + 1))}
          </div>
        )}
      </div>
    );
  };

  const draggingFolder = draggingId
    ? folders.find((f) => f.id === draggingId) || null
    : null;
  const showRootDropZone = Boolean(draggingFolder && draggingFolder.parentId !== null);

  return (
    <div className="w-full space-y-5 pb-10">
      {/* Top Workspace Header */}
      <div className="bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200/90 dark:border-slate-700/80 p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex items-center gap-2">
              <BookMarked className="w-5 h-5 text-teal-700 dark:text-teal-400 shrink-0" />
              <h1 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">
                {isEn ? 'Vocabulary Decks' : 'Kho từ vựng theo chủ đề'}
              </h1>
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-2 tabular-nums">
              <span>{isEn ? `${folders.length} folders` : `${folders.length} thư mục`}</span>
              <span aria-hidden="true">·</span>
              <span>{isEn ? `${cards.length} words` : `${cards.length} từ vựng`}</span>
              <span aria-hidden="true">·</span>
              <span>{isEn ? `${totalExampleCount} examples` : `${totalExampleCount} câu ví dụ`}</span>
            </div>
          </div>

          <div className="shrink-0 flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <button
              type="button"
              onClick={() => openCreateFolderModal(null)}
              className="w-full sm:w-auto justify-center px-4 py-2.5 sm:py-2 text-xs sm:text-[13px] font-bold text-white bg-teal-700 hover:bg-teal-800 rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap shadow-2xs"
            >
              <FolderPlus className="w-4 h-4 shrink-0" />
              <span>{isEn ? 'New topic' : 'Chủ đề mới'}</span>
            </button>
          </div>
        </div>

        <div className="pt-3.5 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={isSyncing}
              onClick={() => triggerAnkiSync()}
              className={`px-3.5 py-2 text-xs sm:text-[13px] font-semibold border rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap disabled:opacity-60 ${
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
                  : 'Đăng nhập để đồng bộ bộ thẻ Từ vựng & Kanji lên Cloud'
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
              className="px-3.5 py-2 text-xs sm:text-[13px] font-semibold text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700/80 rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap disabled:opacity-60"
              title={
                isEn
                  ? 'Inspect Cloud data and compare changes before/after syncing'
                  : 'Xem dữ liệu hiện có trên Cloud và so sánh khác biệt trước/sau khi sync'
              }
            >
              <Eye className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400 shrink-0" />
              <span>{isEn ? 'Inspect Cloud' : 'Xem Cloud'}</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleImportBundleFile}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="px-3.5 py-2 text-xs sm:text-[13px] font-semibold text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700/80 rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Upload className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400 shrink-0" />
              <span>{isEn ? 'Restore JSON' : 'Khôi phục JSON'}</span>
            </button>

            <button
              type="button"
              onClick={handleExportAll}
              disabled={folders.length === 0}
              className="px-3.5 py-2 text-xs sm:text-[13px] font-semibold text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-45 border border-slate-200 dark:border-slate-700/80 rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400 shrink-0" />
              <span>{isEn ? 'Export all' : 'Xuất toàn bộ'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Action Toast */}
      {toast && (
        <div
          className={`px-4 py-2.5 rounded-xl border text-xs font-medium flex items-center gap-2 ${
            toast.type === 'error'
              ? 'bg-rose-50 dark:bg-rose-950/45 border-rose-200 dark:border-rose-800/70 text-rose-800 dark:text-rose-300'
              : 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800/70 text-emerald-800 dark:text-emerald-300'
          }`}
        >
          {toast.type === 'error' ? (
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-600 dark:text-rose-400" />
          ) : (
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
          )}
          <span>{toast.message}</span>
        </div>
      )}

      {/* Daily Vocab Review Summary */}
      <div className="bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200/90 dark:border-slate-700/80 p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="text-xs font-bold uppercase tracking-wider text-teal-700 dark:text-teal-400">
              {isEn ? "Today's Vocabulary Overview" : 'Tổng quan Từ vựng hôm nay'}
            </div>
            <div className="flex flex-wrap items-baseline gap-x-5 gap-y-1 tabular-nums">
              <div className="flex items-baseline gap-1.5">
                <span className="text-2xl font-black text-slate-900 dark:text-slate-100">{totalDueCount}</span>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  {isEn ? 'due' : 'lượt đến hạn'}
                </span>
              </div>
              <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">·</span>
              <div className="flex items-baseline gap-1.5">
                <span className="text-lg font-bold text-slate-800 dark:text-slate-100">{cards.length}</span>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  {isEn ? 'total words' : 'tổng số từ'}
                </span>
              </div>
              <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">·</span>
              <div className="flex items-baseline gap-1.5">
                <span className="text-lg font-bold text-emerald-700 dark:text-emerald-400">{masteredCount}</span>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  {isEn ? 'mastered' : 'đã thuộc sâu'}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={openGlobalPracticeSetup}
              disabled={cards.length === 0}
              className="px-4 py-2.5 text-xs sm:text-[13px] font-bold text-white bg-teal-700 hover:bg-teal-800 disabled:opacity-45 rounded-xl transition-colors flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0 shadow-2xs"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span className="tabular-nums">
                {totalDueCount > 0
                  ? isEn
                    ? `Review now (${totalDueCount})`
                    : `Ôn tập ngay (${totalDueCount})`
                  : isEn
                  ? `Practice (${cards.length})`
                  : `Luyện tập (${cards.length})`}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Vocab Mistake Bank Strip */}
      {activeVocabMistakes.length > 0 && (
        <div className="bg-white dark:bg-[#131c2e] rounded-2xl border border-amber-200/90 dark:border-amber-800/70 p-4 sm:p-5 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 text-amber-700 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm font-extrabold text-slate-900 dark:text-slate-100 tabular-nums">
                  {isEn
                    ? `Frequent mistakes (${activeVocabMistakes.length})`
                    : `Từ vựng hay sai (${activeVocabMistakes.length})`}
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  {isEn
                    ? 'Answer right twice in a row to clear from this list'
                    : 'Đúng 2 lần liên tiếp để tự xóa khỏi nhóm từ yếu'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() =>
                setPracticeSetup({
                  title: isEn
                    ? `Frequent mistakes (${mistakeReviewCards.length} words)`
                    : `Từ vựng hay sai (${mistakeReviewCards.length} từ)`,
                  cards: mistakeReviewCards,
                  defaultOnlyDue: false,
                })
              }
              className="px-3.5 py-2 text-xs font-bold text-white bg-teal-700 hover:bg-teal-800 rounded-xl inline-flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap min-h-[40px] self-start sm:self-auto"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span className="tabular-nums">
                {isEn
                  ? `Review mistakes (${activeVocabMistakes.length})`
                  : `Ôn từ hay sai (${activeVocabMistakes.length})`}
              </span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {activeVocabMistakes.slice(0, 10).map((rec) => (
              <div
                key={rec.cardId}
                className="inline-flex items-center rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-900 hover:bg-amber-50/60 dark:hover:bg-amber-950/50 hover:border-amber-300 transition-colors"
              >
                <button
                  type="button"
                  onClick={() => speakJapanese(rec.reading || rec.word)}
                  className="flex items-center gap-1.5 pl-2.5 pr-1.5 py-1.5 cursor-pointer"
                  title={isEn ? `Listen to ${rec.word}` : `Nghe phát âm ${rec.word}`}
                >
                  <Volume2 className="w-3 h-3 text-teal-700 dark:text-teal-400 shrink-0" />
                  <span className="font-kanji font-bold text-sm text-slate-900 dark:text-slate-100 leading-none">
                    {rec.word}
                  </span>
                  {rec.meaning && (
                    <span className="text-[11px] text-slate-600 dark:text-slate-300 max-w-[140px] truncate">
                      {rec.meaning}
                    </span>
                  )}
                  <span className="text-[10px] font-bold text-amber-700 tabular-nums">
                    ×{rec.mistakeCount}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => void removeVocabMistake(rec.cardId)}
                  className="p-1 mr-1 text-slate-400 hover:text-rose-600 rounded-lg cursor-pointer"
                  title={isEn ? `Remove ${rec.word}` : `Xóa dấu ${rec.word}`}
                  aria-label={isEn ? `Remove ${rec.word}` : `Xóa dấu ${rec.word}`}
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ))}
            {activeVocabMistakes.length > 10 && (
              <span className="text-[11px] font-semibold text-slate-400 px-1.5 tabular-nums">
                {isEn
                  ? `+${activeVocabMistakes.length - 10} more`
                  : `+${activeVocabMistakes.length - 10} từ khác`}
              </span>
            )}
          </div>
        </div>
      )}

      {/* Search & Folder List */}
      <div className="bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200/90 dark:border-slate-700/80 overflow-visible">
        <div className="p-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center gap-2.5">
          <Search className="w-4 h-4 text-slate-400 shrink-0 ml-1" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={
              isEn
                ? 'Search topics or words by Japanese, Kana, meaning, or example...'
                : 'Tìm chủ đề hoặc tìm từ vựng theo tiếng Nhật, Kana, nghĩa, Hán-Việt, câu ví dụ...'
            }
            className="flex-1 text-xs sm:text-sm bg-transparent focus:outline-none text-slate-800 dark:text-slate-100 placeholder:text-slate-400"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="text-xs text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 px-2 cursor-pointer"
            >
              {isEn ? 'Clear' : 'Xóa'}
            </button>
          )}
        </div>

        {/* Dynamic Root Drop Zone when dragging a nested folder */}
        {showRootDropZone && (
          <div
            onDragOver={(e) => {
              e.preventDefault();
              e.dataTransfer.dropEffect = 'move';
              if (dropTargetId !== '__ROOT__') setDropTargetId('__ROOT__');
            }}
            onDragLeave={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                if (dropTargetId === '__ROOT__') setDropTargetId(null);
              }
            }}
            onDrop={(e) => {
              e.preventDefault();
              e.stopPropagation();
              handleDropOnTarget(null);
            }}
            className={`mx-4 my-2.5 px-4 py-2.5 rounded-xl border-2 border-dashed text-xs font-semibold flex items-center justify-center gap-2 transition-colors ${
              dropTargetId === '__ROOT__'
                ? 'border-teal-600 bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300'
                : 'border-slate-300 dark:border-slate-600 bg-slate-50/80 dark:bg-slate-900 text-slate-600 dark:text-slate-300'
            }`}
          >
            <ArrowUpToLine className="w-4 h-4 text-teal-700 dark:text-teal-400" />
            <span>
              {isEn
                ? 'Drop here to move to root level'
                : 'Thả vào đây để đưa ra thư mục gốc (cấp cao nhất)'}
            </span>
          </div>
        )}

        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {matchingFolders ? (
            matchingFolders.length > 0 || matchingCards.length > 0 ? (
              <>
                {matchingFolders.map((f) => renderFolderRow(f, 0))}
                {matchingCards.length > 0 && (
                  <div className="bg-slate-50/50 dark:bg-slate-900">
                    <div className="px-4 py-2 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 border-b border-slate-100 dark:border-slate-800">
                      {isEn ? 'Matching words' : 'Từ vựng khớp'} ({matchingCards.length}
                      {cards.filter((c) => doesVocabCardMatchQuery(c, searchQuery)).length > 30 ? '+' : ''})
                    </div>
                    <div className="divide-y divide-slate-100 dark:divide-slate-800">
                      {matchingCards.map((card) => {
                        const pathLabel = getFolderPath(card.folderId)
                          .map((p) => p.name)
                          .join(' › ');
                        const firstEx = card.examples[0];
                        return (
                          <button
                            key={card.id}
                            type="button"
                            onClick={() =>
                              navigate(
                                toLocalePath(
                                  `/vocab/${card.folderId}?q=${encodeURIComponent(card.word)}`
                                )
                              )
                            }
                            className="w-full px-4 py-3 text-left hover:bg-teal-50/60 dark:hover:bg-teal-950/60 transition-colors flex items-center justify-between gap-3 cursor-pointer"
                          >
                            <div className="min-w-0 flex-1 space-y-0.5">
                              <div className="flex items-baseline gap-2 flex-wrap">
                                <span className="font-kanji text-base font-bold text-slate-900 dark:text-slate-100">
                                  {card.word}
                                </span>
                                {card.reading && (
                                  <span className="text-xs text-slate-500 dark:text-slate-400">{card.reading}</span>
                                )}
                                <span className="text-xs font-semibold text-teal-800 dark:text-teal-300">
                                  · {card.meaning}
                                </span>
                              </div>
                              {firstEx && (
                                <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                                  {stripAnkiClozeTags(firstEx.jp)}
                                  {!isEn && firstEx.vi ? ` — ${firstEx.vi}` : ''}
                                </div>
                              )}
                              {pathLabel && (
                                <div className="text-[11px] text-slate-400 truncate">
                                  {pathLabel}
                                </div>
                              )}
                            </div>
                            <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="py-12 text-center text-xs text-slate-500 dark:text-slate-400">
                {isEn
                  ? `No folders or words match "${searchQuery}".`
                  : `Không tìm thấy thư mục hay từ vựng nào khớp với “${searchQuery}”.`}
              </div>
            )
          ) : rootFolders.length === 0 ? (
            <div className="py-14 px-4 text-center space-y-3">
              <Layers className="w-9 h-9 text-slate-300 dark:text-slate-600 mx-auto" />
              <div className="space-y-1">
                <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                  {isEn ? 'No vocabulary topics yet' : 'Chưa có chủ đề từ vựng nào'}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {isEn
                    ? 'Create a topic to save words with example sentences and practice with Quiz, Cloze, and Dictation.'
                    : 'Tạo chủ đề mới để lưu từ vựng kèm câu ví dụ và ôn luyện Quiz, Điền chỗ trống, Cloze Anki.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => openCreateFolderModal(null)}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-teal-700 hover:bg-teal-800 rounded-xl cursor-pointer"
              >
                <FolderPlus className="w-4 h-4" />
                <span>{isEn ? 'Create your first topic' : 'Tạo chủ đề đầu tiên'}</span>
              </button>
            </div>
          ) : (
            rootFolders.map((folder) => renderFolderRow(folder, 0))
          )}
        </div>

        {/* Subtle Desktop Shortcut Hint Bar */}
        {visibleFolders.length > 0 && (
          <div className="hidden sm:flex items-center justify-between gap-3 px-4 py-2.5 bg-slate-50/70 dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400 rounded-b-2xl">
            <span>
              {isEn ? (
                <>
                  Click to select · Double-click or <strong className="font-semibold text-slate-700 dark:text-slate-200">Enter</strong> to open · <strong className="font-semibold text-slate-700 dark:text-slate-200">F2</strong> rename · Drag to move · Right-click menu · <strong className="font-semibold text-slate-700 dark:text-slate-200">Del</strong> delete
                </>
              ) : (
                <>
                  Click để chọn · Nhấn đúp hoặc <strong className="font-semibold text-slate-700 dark:text-slate-200">Enter</strong> để mở · <strong className="font-semibold text-slate-700 dark:text-slate-200">F2</strong> đổi tên · Kéo thả để di chuyển · Chuột phải mở menu · <strong className="font-semibold text-slate-700 dark:text-slate-200">Del</strong> xóa
                </>
              )}
            </span>
          </div>
        )}
      </div>

      {/* Floating Right-Click Context Menu */}
      {contextMenu && (
        <div
          ref={contextMenuRef}
          onMouseLeave={() => setContextMenu(null)}
          style={{ left: contextMenu.x, top: contextMenu.y }}
          className="fixed w-60 bg-white dark:bg-[#131c2e] rounded-xl border border-slate-200 dark:border-slate-700/80 shadow-xl py-1.5 z-50 text-xs"
        >
          <button
            type="button"
            onClick={() => {
              const id = contextMenu.folder.id;
              setContextMenu(null);
              navigate(toLocalePath(`/vocab/${id}`));
            }}
            className="w-full px-3.5 py-2 text-left text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/70 hover:text-teal-800 dark:hover:text-teal-300 flex items-center justify-between gap-2 cursor-pointer"
          >
            <span className="flex items-center gap-2.5">
              <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
              <span>{isEn ? 'Open deck' : 'Mở bộ từ vựng'}</span>
            </span>
            <span className="text-[10px] text-slate-400">Enter</span>
          </button>

          <button
            type="button"
            onClick={() => {
              const folder = contextMenu.folder;
              setContextMenu(null);
              setExpandedIds((prev) => ({ ...prev, [folder.id]: true }));
              openCreateFolderModal(folder.id);
            }}
            className="w-full px-3.5 py-2 text-left text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/70 hover:text-teal-800 dark:hover:text-teal-300 flex items-center gap-2.5 cursor-pointer"
          >
            <FolderPlus className="w-3.5 h-3.5 text-slate-400" />
            <span>{isEn ? 'Add subfolder' : 'Thêm thư mục con'}</span>
          </button>

          <button
            type="button"
            onClick={() => startInlineRename(contextMenu.folder)}
            className="w-full px-3.5 py-2 text-left text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/70 hover:text-teal-800 dark:hover:text-teal-300 flex items-center justify-between gap-2 cursor-pointer"
          >
            <span className="flex items-center gap-2.5">
              <Pencil className="w-3.5 h-3.5 text-slate-400" />
              <span>{isEn ? 'Rename folder' : 'Đổi tên thư mục'}</span>
            </span>
            <span className="text-[10px] text-slate-400">F2</span>
          </button>

          <button
            type="button"
            onClick={() => {
              const folder = contextMenu.folder;
              setContextMenu(null);
              openEditFolderModal(folder);
            }}
            className="w-full px-3.5 py-2 text-left text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/70 hover:text-teal-800 dark:hover:text-teal-300 flex items-center gap-2.5 cursor-pointer"
          >
            <Link2 className="w-3.5 h-3.5 text-slate-400" />
            <span>
              {isEn ? 'Edit description & Kanji link' : 'Sửa mô tả & liên kết Kanji'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              const folder = contextMenu.folder;
              setContextMenu(null);
              handleOpenMoveModal(folder);
            }}
            className="w-full px-3.5 py-2 text-left text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/70 hover:text-teal-800 dark:hover:text-teal-300 flex items-center gap-2.5 cursor-pointer"
          >
            <FolderInput className="w-3.5 h-3.5 text-slate-400" />
            <span>{isEn ? 'Move to...' : 'Di chuyển đến...'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              const id = contextMenu.folder.id;
              setContextMenu(null);
              setShareFolderId(id);
            }}
            className="w-full px-3.5 py-2 text-left text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/70 hover:text-teal-800 dark:hover:text-teal-300 flex items-center justify-between gap-2 cursor-pointer"
          >
            <span className="flex items-center gap-2.5">
              <Share2 className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
              <span>{isEn ? 'Public share' : 'Chia sẻ công khai'}</span>
            </span>
            {contextMenu.folder.isPublic && (
              <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400">
                {isEn ? 'On' : 'Đang bật'}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              const id = contextMenu.folder.id;
              setContextMenu(null);
              handleExportFolder(id);
            }}
            className="w-full px-3.5 py-2 text-left text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/70 hover:text-teal-800 dark:hover:text-teal-300 flex items-center gap-2.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-slate-400" />
            <span>{isEn ? 'Export JSON' : 'Xuất file JSON'}</span>
          </button>

          <div className="my-1 border-t border-slate-100 dark:border-slate-800" />

          <button
            type="button"
            onClick={() => {
              const folder = contextMenu.folder;
              setContextMenu(null);
              setDeleteTarget(folder);
            }}
            className="w-full px-3.5 py-2 text-left text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 flex items-center justify-between gap-2 cursor-pointer"
          >
            <span className="flex items-center gap-2.5">
              <Trash2 className="w-3.5 h-3.5" />
              <span>{isEn ? 'Delete folder' : 'Xóa thư mục'}</span>
            </span>
            <span className="text-[10px] text-rose-400">Del</span>
          </button>
        </div>
      )}

      {/* Create / Edit Folder Modal */}
      {folderModal.isOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200 dark:border-slate-700/80 shadow-2xl w-full max-w-md overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                {folderModal.mode === 'create'
                  ? folderModal.parentId
                    ? isEn
                      ? 'Add vocabulary subfolder'
                      : 'Thêm thư mục từ vựng con'
                    : isEn
                    ? 'Create vocabulary topic'
                    : 'Tạo chủ đề từ vựng mới'
                  : isEn
                  ? 'Update vocabulary folder'
                  : 'Cập nhật thư mục từ vựng'}
              </h3>
              <button
                type="button"
                onClick={() =>
                  setFolderModal({ isOpen: false, mode: 'create', parentId: null, folder: null })
                }
                className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitFolderForm} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                  {isEn ? 'Topic / lesson name' : 'Tên chủ đề / bài học'}{' '}
                  <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  autoFocus
                  value={folderNameInput}
                  onChange={(e) => {
                    setFolderNameInput(e.target.value);
                    setFolderFormError(null);
                  }}
                  placeholder={
                    isEn
                      ? 'e.g. Travel & Hotels, Workplace N3, Lesson 12...'
                      : 'Vd: Du lịch & Đặt phòng, Công sở N3, Bài 12...'
                  }
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700/80 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                  {isEn ? 'Short description (optional)' : 'Mô tả ngắn (tùy chọn)'}
                </label>
                <input
                  type="text"
                  value={folderDescInput}
                  onChange={(e) => setFolderDescInput(e.target.value)}
                  placeholder={
                    isEn
                      ? 'Notes on textbook or vocabulary scope...'
                      : 'Ghi chú phạm vi từ vựng hoặc giáo trình...'
                  }
                  className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700/80 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                  {isEn
                    ? 'Link matching Kanji folder (optional)'
                    : 'Liên kết thư mục Kanji cùng chủ đề (tùy chọn)'}
                </label>
                <select
                  value={folderLinkedKanjiId}
                  onChange={(e) => setFolderLinkedKanjiId(e.target.value)}
                  className="w-full px-3 py-2 text-xs text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700/80 rounded-xl bg-white dark:bg-[#131c2e] focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600"
                >
                  <option value="">{isEn ? '-- Not linked --' : '-- Không liên kết --'}</option>
                  {kanjiFolderPathOptions.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                <p className="text-[11px] text-slate-400 mt-1">
                  {isEn
                    ? 'Quickly jump to the matching Kanji deck while keeping SRS review data separate.'
                    : 'Giúp nhảy nhanh sang bài Kanji tương ứng mà vẫn tách riêng dữ liệu ôn tập.'}
                </p>
              </div>

              {folderFormError && (
                <div className="text-xs text-rose-600 dark:text-rose-400 font-medium">{folderFormError}</div>
              )}

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() =>
                    setFolderModal({ isOpen: false, mode: 'create', parentId: null, folder: null })
                  }
                  className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl cursor-pointer"
                >
                  {isEn ? 'Cancel' : 'Hủy'}
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-bold text-white bg-teal-700 hover:bg-teal-800 rounded-xl cursor-pointer"
                >
                  {folderModal.mode === 'create'
                    ? isEn
                      ? 'Create folder'
                      : 'Tạo thư mục'
                    : isEn
                    ? 'Save changes'
                    : 'Lưu thay đổi'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Move Folder Modal */}
      {moveTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200 dark:border-slate-700/80 shadow-2xl w-full max-w-md overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                {isEn ? `Move “${moveTarget.name}”` : `Di chuyển “${moveTarget.name}”`}
              </h3>
              <button
                type="button"
                onClick={() => setMoveTarget(null)}
                className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                  {isEn ? 'Choose destination folder' : 'Chọn thư mục đích'}
                </label>
                <select
                  value={moveDestParentId}
                  onChange={(e) => setMoveDestParentId(e.target.value)}
                  className="w-full px-3 py-2 text-xs text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700/80 rounded-xl bg-white dark:bg-[#131c2e] focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600"
                >
                  <option value="__ROOT__">
                    {isEn ? '-- Root folder (top level) --' : '-- Thư mục gốc (cấp cao nhất) --'}
                  </option>
                  {folders
                    .filter((f) => !moveDescendantSet.has(f.id))
                    .map((f) => (
                      <option key={f.id} value={f.id}>
                        {getFolderPath(f.id)
                          .map((p) => p.name)
                          .join(' › ')}
                      </option>
                    ))}
                </select>
              </div>
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setMoveTarget(null)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl cursor-pointer"
                >
                  {isEn ? 'Cancel' : 'Hủy'}
                </button>
                <button
                  type="button"
                  onClick={handleConfirmMove}
                  className="px-4 py-2 text-xs font-bold text-white bg-teal-700 hover:bg-teal-800 rounded-xl cursor-pointer"
                >
                  {isEn ? 'Move' : 'Di chuyển'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirm Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200 dark:border-slate-700/80 shadow-2xl w-full max-w-md p-5 space-y-4">
            <div className="space-y-1.5">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                {isEn
                  ? `Delete folder “${deleteTarget.name}”?`
                  : `Xóa thư mục “${deleteTarget.name}”?`}
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                {isEn ? (
                  <>
                    This will permanently delete this folder along with{' '}
                    <strong className="text-slate-900 dark:text-slate-100">
                      {getDescendantFolderIds(deleteTarget.id).length - 1} subfolders
                    </strong>{' '}
                    and{' '}
                    <strong className="text-rose-700 dark:text-rose-400">
                      {getCardsForFolderRecursive(deleteTarget.id).length} words
                    </strong>{' '}
                    inside.
                  </>
                ) : (
                  <>
                    Thao tác này sẽ xóa thư mục này cùng{' '}
                    <strong className="text-slate-900 dark:text-slate-100">
                      {getDescendantFolderIds(deleteTarget.id).length - 1} thư mục con
                    </strong>{' '}
                    và{' '}
                    <strong className="text-rose-700 dark:text-rose-400">
                      {getCardsForFolderRecursive(deleteTarget.id).length} từ vựng
                    </strong>{' '}
                    bên trong.
                  </>
                )}
              </p>
            </div>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl cursor-pointer"
              >
                {isEn ? 'Cancel' : 'Hủy'}
              </button>
              <button
                type="button"
                onClick={() => {
                  const name = deleteTarget.name;
                  deleteFolder(deleteTarget.id);
                  setDeleteTarget(null);
                  showToast(
                    'success',
                    isEn ? `Deleted folder "${name}".` : `Đã xóa thư mục "${name}".`
                  );
                }}
                className="px-4 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-xl cursor-pointer"
              >
                {isEn ? 'Delete permanently' : 'Xóa vĩnh viễn'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Public Share Modal */}
      <VocabShareModal
        isOpen={Boolean(shareFolderId)}
        folderId={shareFolderId}
        onClose={() => setShareFolderId(null)}
        onNotice={(msg) => showToast('success', msg)}
      />

      {/* Practice Setup Modal */}
      {practiceSetup && (
        <VocabPracticeSetupModal
          isOpen
          title={practiceSetup.title}
          cards={practiceSetup.cards}
          defaultOnlyDue={practiceSetup.defaultOnlyDue}
          onClose={() => setPracticeSetup(null)}
          onStart={handleLaunchPractice}
        />
      )}

      {/* Active Practice Session */}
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
