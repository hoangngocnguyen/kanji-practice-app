import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  BookMarked,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Download,
  ExternalLink,
  Folder,
  FolderInput,
  FolderOpen,
  FolderPlus,
  HelpCircle,
  Layers,
  Link2,
  MoreVertical,
  Pencil,
  PenLine,
  Play,
  RotateCw,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useVocab, doesVocabCardMatchQuery } from '../context/VocabContext';
import { useDecks } from '../context/DeckContext';
import { VocabDeckExportBundle, VocabFolder, VocabPracticeMode } from '../types/vocab';
import { VocabPracticeSession } from '../components/vocab/VocabPracticeSession';
import { stripAnkiClozeTags } from '../utils/vocabParser';

export const VocabDecksPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    folders,
    cards,
    totalDueCount,
    getFolderPath,
    getDescendantFolderIds,
    getCardsForFolderRecursive,
    getDueCardsForFolderRecursive,
    createFolder,
    updateFolderMeta,
    moveFolder,
    deleteFolder,
    buildExportBundle,
    buildFullExportBundle,
    importVocabBundle,
  } = useVocab();

  const { folders: kanjiFolders, getFolderPath: getKanjiFolderPath } = useDecks();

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

  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3500);
  }, []);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (menuContainerRef.current && !menuContainerRef.current.contains(e.target as Node)) {
        setOpenMenuId(null);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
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

  // Active Practice Session
  const [practiceSession, setPracticeSession] = useState<{
    title: string;
    cards: typeof cards;
    mode: VocabPracticeMode;
  } | null>(null);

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

  const startGlobalPractice = (mode: VocabPracticeMode, onlyDue = true) => {
    if (cards.length === 0) {
      showToast('error', 'Chưa có từ vựng nào. Hãy mở một thư mục và thêm hoặc nhập JSON.');
      return;
    }
    const due = getDueCardsForFolderRecursive('__ALL__');
    const selected = onlyDue && due.length > 0 ? due : cards;
    setPracticeSession({
      title:
        onlyDue && due.length > 0
          ? `Ôn tập Từ vựng đến hạn (${due.length} từ)`
          : `Ôn toàn bộ Từ vựng (${cards.length} từ)`,
      cards: selected,
      mode,
    });
  };

  const startFolderPractice = (folder: VocabFolder, mode: VocabPracticeMode = 'flashcard') => {
    const allFolderCards = getCardsForFolderRecursive(folder.id);
    if (allFolderCards.length === 0) {
      navigate(`/vocab/${folder.id}`);
      return;
    }
    const dueCards = getDueCardsForFolderRecursive(folder.id);
    const selected = dueCards.length > 0 ? dueCards : allFolderCards;
    setPracticeSession({
      title: folder.name,
      cards: selected,
      mode,
    });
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
      setFolderFormError('Vui lòng nhập tên chủ đề / thư mục.');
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
        showToast('success', `Đã tạo thư mục "${created.name}".`);
      }
    } else if (folderModal.folder) {
      updateFolderMeta(folderModal.folder.id, {
        name: clean,
        description: folderDescInput,
        linkedKanjiFolderId: folderLinkedKanjiId || null,
      });
      showToast('success', `Đã cập nhật thư mục "${clean}".`);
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
      showToast('error', 'Không thể di chuyển thư mục vào chính nó hoặc thư mục con.');
      return;
    }
    if (dest) {
      setExpandedIds((prev) => ({ ...prev, [dest]: true }));
    }
    showToast('success', `Đã di chuyển "${moveTarget.name}".`);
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
      showToast('error', 'Chưa có thư mục từ vựng nào để xuất.');
      return;
    }
    const bundle = buildFullExportBundle();
    const json = JSON.stringify(bundle, null, 2);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'kho-tu-vung-toan-bo.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('success', `Đã xuất ${bundle.folders.length} thư mục và ${bundle.cards.length} từ vựng.`);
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
          'File JSON không phải gói sao lưu thư mục Từ vựng hợp lệ. Để nhập danh sách từ JSON đơn giản, hãy mở 1 thư mục và chọn "Nhập JSON / Text".'
        );
        return;
      }
      const res = importVocabBundle(parsed, null);
      if (res.folderCount === 0) {
        showToast('error', 'Không có thư mục hợp lệ nào trong file.');
        return;
      }
      showToast(
        'success',
        `Đã nhập ${res.folderCount} thư mục và ${res.cardCount} thẻ từ vựng.`
      );
    } catch {
      showToast('error', 'Không thể đọc file JSON. Vui lòng kiểm tra định dạng.');
    }
  };

  const moveDescendantSet = useMemo(
    () => (moveTarget ? new Set(getDescendantFolderIds(moveTarget.id)) : new Set<string>()),
    [moveTarget, getDescendantFolderIds]
  );

  const renderFolderRow = (folder: VocabFolder, depth = 0) => {
    const children = folders
      .filter((f) => f.parentId === folder.id)
      .sort((a, b) => a.sortOrder - b.sortOrder || a.createdAt - b.createdAt);
    const hasChildren = children.length > 0;
    const isExpanded = !!expandedIds[folder.id];
    const allCards = getCardsForFolderRecursive(folder.id);
    const dueCount = getDueCardsForFolderRecursive(folder.id).length;
    const isMenuOpen = openMenuId === folder.id;
    const linkedKanji = folder.linkedKanjiFolderId
      ? kanjiFolderMap.get(folder.linkedKanjiFolderId)
      : undefined;

    return (
      <div key={folder.id}>
        <div
          onClick={() => navigate(`/vocab/${folder.id}`)}
          className="group flex items-center justify-between gap-3 px-4 py-3 hover:bg-slate-50/90 transition-colors cursor-pointer"
          style={{ paddingLeft: `${depth * 24 + 14}px` }}
        >
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                if (hasChildren) {
                  setExpandedIds((prev) => ({ ...prev, [folder.id]: !prev[folder.id] }));
                }
              }}
              className={`p-1 rounded-lg transition-colors shrink-0 ${
                hasChildren
                  ? 'text-slate-500 hover:bg-slate-200/70 cursor-pointer'
                  : 'text-transparent pointer-events-none'
              }`}
              aria-label={isExpanded ? 'Thu gọn' : 'Mở rộng'}
            >
              {isExpanded ? (
                <ChevronDown className="w-4 h-4" />
              ) : (
                <ChevronRight className="w-4 h-4" />
              )}
            </button>

            <div className="w-9 h-9 rounded-xl border bg-teal-50/80 border-teal-100 text-teal-700 flex items-center justify-center shrink-0">
              {isExpanded && hasChildren ? (
                <FolderOpen className="w-4 h-4" />
              ) : (
                <Folder className="w-4 h-4" />
              )}
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap min-w-0">
                <span className="text-sm font-semibold text-slate-900 group-hover:text-teal-800 transition-colors truncate">
                  {folder.name}
                </span>
                {linkedKanji && (
                  <Link
                    to={`/decks/${linkedKanji.id}`}
                    onClick={(e) => e.stopPropagation()}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-teal-700 hover:text-teal-900 hover:underline shrink-0"
                    title="Chuyển sang thư mục Kanji cùng chủ đề"
                  >
                    <Link2 className="w-3 h-3" />
                    <span className="truncate max-w-[160px]">Kanji: {linkedKanji.name}</span>
                  </Link>
                )}
              </div>

              <div className="flex items-center flex-wrap gap-2 text-xs text-slate-500 tabular-nums mt-0.5">
                <span>{allCards.length} từ vựng</span>
                {hasChildren && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{children.length} chủ đề con</span>
                  </>
                )}
                {dueCount > 0 ? (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-teal-700 font-semibold">{dueCount} thẻ đến hạn ôn</span>
                  </>
                ) : (
                  allCards.length > 0 && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="text-emerald-700 font-medium">Đã ôn xong hôm nay</span>
                    </>
                  )
                )}
              </div>
            </div>
          </div>

          <div
            className="flex items-center gap-2 shrink-0 relative"
            onClick={(e) => e.stopPropagation()}
          >
            {allCards.length > 0 && (
              <button
                type="button"
                onClick={() => startFolderPractice(folder, 'flashcard')}
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-teal-800 bg-teal-50 hover:bg-teal-100 border border-teal-200 rounded-xl transition-colors cursor-pointer whitespace-nowrap"
              >
                <Play className="w-3 h-3 fill-current" />
                <span>{dueCount > 0 ? `Ôn (${dueCount})` : `Luyện (${allCards.length})`}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setOpenMenuId((prev) => (prev === folder.id ? null : folder.id))}
              className={`p-2 rounded-xl border transition-colors cursor-pointer ${
                isMenuOpen
                  ? 'bg-slate-100 border-slate-300 text-slate-900'
                  : 'bg-white border-transparent hover:border-slate-200 hover:bg-slate-100 text-slate-500 hover:text-slate-800'
              }`}
              aria-label="Thao tác thư mục"
            >
              <MoreVertical className="w-4 h-4" />
            </button>

            {isMenuOpen && (
              <div
                ref={menuContainerRef}
                className="absolute right-0 top-full pt-1 z-30"
              >
                <div className="w-56 bg-white rounded-xl border border-slate-200 shadow-xl py-1.5 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setOpenMenuId(null);
                      navigate(`/vocab/${folder.id}`);
                    }}
                    className="w-full px-3.5 py-2 text-left text-slate-700 hover:bg-slate-50 hover:text-teal-800 flex items-center gap-2.5 cursor-pointer"
                  >
                    <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
                    <span>Mở bộ từ vựng</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setOpenMenuId(null);
                      openCreateFolderModal(folder.id);
                    }}
                    className="w-full px-3.5 py-2 text-left text-slate-700 hover:bg-slate-50 hover:text-teal-800 flex items-center gap-2.5 cursor-pointer"
                  >
                    <FolderPlus className="w-3.5 h-3.5 text-slate-400" />
                    <span>Thêm thư mục con</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => openEditFolderModal(folder)}
                    className="w-full px-3.5 py-2 text-left text-slate-700 hover:bg-slate-50 hover:text-teal-800 flex items-center gap-2.5 cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5 text-slate-400" />
                    <span>Sửa tên &amp; liên kết Kanji</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleOpenMoveModal(folder)}
                    className="w-full px-3.5 py-2 text-left text-slate-700 hover:bg-slate-50 hover:text-teal-800 flex items-center gap-2.5 cursor-pointer"
                  >
                    <FolderInput className="w-3.5 h-3.5 text-slate-400" />
                    <span>Di chuyển đến...</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setOpenMenuId(null);
                      handleExportFolder(folder.id);
                    }}
                    className="w-full px-3.5 py-2 text-left text-slate-700 hover:bg-slate-50 hover:text-teal-800 flex items-center gap-2.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5 text-slate-400" />
                    <span>Xuất file JSON</span>
                  </button>

                  <div className="my-1 border-t border-slate-100" />

                  <button
                    type="button"
                    onClick={() => {
                      setOpenMenuId(null);
                      setDeleteTarget(folder);
                    }}
                    className="w-full px-3.5 py-2 text-left text-rose-600 hover:bg-rose-50 flex items-center gap-2.5 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Xóa thư mục</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {hasChildren && isExpanded && !matchingFolders && (
          <div className="divide-y divide-slate-100 border-t border-slate-100">
            {children.map((child) => renderFolderRow(child, depth + 1))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="w-full space-y-5 pb-10">
      {/* Top Workspace Header */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex items-center gap-2">
              <BookMarked className="w-5 h-5 text-teal-700 shrink-0" />
              <h1 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight">
                Kho từ vựng theo chủ đề
              </h1>
            </div>
          </div>

          <div className="shrink-0 flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <button
              type="button"
              onClick={() => openCreateFolderModal(null)}
              className="w-full sm:w-auto justify-center px-4 py-2.5 sm:py-2 text-xs sm:text-[13px] font-bold text-white bg-teal-700 hover:bg-teal-800 rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap shadow-2xs"
            >
              <FolderPlus className="w-4 h-4 shrink-0" />
              <span>Chủ đề mới</span>
            </button>
          </div>
        </div>

        <div className="pt-3.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs text-slate-500 flex flex-wrap items-center gap-2 tabular-nums">
            <span>{folders.length} thư mục</span>
            <span aria-hidden="true">·</span>
            <span>{cards.length} từ vựng</span>
            <span aria-hidden="true">·</span>
            <span>{totalExampleCount} câu ví dụ</span>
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
              className="px-3.5 py-2 text-xs sm:text-[13px] font-semibold text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Upload className="w-3.5 h-3.5 text-teal-700 shrink-0" />
              <span>Khôi phục JSON</span>
            </button>

            <button
              type="button"
              onClick={handleExportAll}
              disabled={folders.length === 0}
              className="px-3.5 py-2 text-xs sm:text-[13px] font-semibold text-slate-700 bg-slate-50 hover:bg-slate-100 disabled:opacity-45 border border-slate-200 rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5 text-slate-500 shrink-0" />
              <span>Xuất toàn bộ</span>
            </button>
          </div>
        </div>
      </div>

      {/* Action Toast */}
      {toast && (
        <div
          className={`px-4 py-2.5 rounded-xl border text-xs font-medium flex items-center gap-2 ${
            toast.type === 'error'
              ? 'bg-rose-50 border-rose-200 text-rose-800'
              : 'bg-emerald-50 border-emerald-200 text-emerald-800'
          }`}
        >
          {toast.type === 'error' ? (
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
          ) : (
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
          )}
          <span>{toast.message}</span>
        </div>
      )}

      {/* Daily Vocab Review Summary */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="text-xs font-bold uppercase tracking-wider text-teal-700">
              Tổng quan Từ vựng hôm nay
            </div>
            <div className="flex flex-wrap items-baseline gap-x-5 gap-y-1 tabular-nums">
              <div className="flex items-baseline gap-1.5">
                <span className="text-2xl font-black text-slate-900">{totalDueCount}</span>
                <span className="text-xs text-slate-500">thẻ đến hạn</span>
              </div>
              <span className="text-slate-300" aria-hidden="true">·</span>
              <div className="flex items-baseline gap-1.5">
                <span className="text-lg font-bold text-slate-800">{cards.length}</span>
                <span className="text-xs text-slate-500">tổng số từ</span>
              </div>
              <span className="text-slate-300" aria-hidden="true">·</span>
              <div className="flex items-baseline gap-1.5">
                <span className="text-lg font-bold text-emerald-700">{masteredCount}</span>
                <span className="text-xs text-slate-500">đã thuộc sâu</span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => startGlobalPractice('flashcard', true)}
              disabled={cards.length === 0}
              className="px-4 py-2.5 text-xs sm:text-[13px] font-bold text-white bg-teal-700 hover:bg-teal-800 disabled:opacity-45 rounded-xl transition-colors flex items-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>
                {totalDueCount > 0
                  ? `Ôn thẻ đến hạn (${totalDueCount})`
                  : `Luyện toàn bộ (${cards.length})`}
              </span>
            </button>

            <button
              type="button"
              onClick={() => startGlobalPractice('quiz', false)}
              disabled={cards.length === 0}
              className="px-3.5 py-2.5 text-xs font-semibold text-slate-700 bg-slate-50 hover:bg-slate-100 disabled:opacity-45 border border-slate-200 rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <HelpCircle className="w-3.5 h-3.5 text-teal-700" />
              <span>Quiz 4 đáp án</span>
            </button>

            <button
              type="button"
              onClick={() => startGlobalPractice('fill', false)}
              disabled={cards.length === 0}
              className="px-3.5 py-2.5 text-xs font-semibold text-slate-700 bg-slate-50 hover:bg-slate-100 disabled:opacity-45 border border-slate-200 rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <PenLine className="w-3.5 h-3.5 text-teal-700" />
              <span>Điền chỗ trống</span>
            </button>

            <button
              type="button"
              onClick={() => startGlobalPractice('cloze', false)}
              disabled={cards.length === 0}
              className="px-3.5 py-2.5 text-xs font-semibold text-teal-800 bg-teal-50 hover:bg-teal-100 disabled:opacity-45 border border-teal-200 rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <span>Cloze kiểu Anki</span>
            </button>
          </div>
        </div>
      </div>

      {/* Search & Folder List */}
      <div className="bg-white rounded-2xl border border-slate-200/90 overflow-visible">
        <div className="p-3.5 border-b border-slate-100 flex items-center gap-2.5">
          <Search className="w-4 h-4 text-slate-400 shrink-0 ml-1" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tìm chủ đề hoặc tìm từ vựng theo tiếng Nhật, Kana, nghĩa, Hán-Việt, câu ví dụ..."
            className="flex-1 text-xs sm:text-sm bg-transparent focus:outline-none text-slate-800 placeholder:text-slate-400"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="text-xs text-slate-400 hover:text-slate-700 px-2 cursor-pointer"
            >
              Xóa
            </button>
          )}
        </div>

        <div className="divide-y divide-slate-100">
          {matchingFolders ? (
            matchingFolders.length > 0 || matchingCards.length > 0 ? (
              <>
                {matchingFolders.map((f) => renderFolderRow(f, 0))}
                {matchingCards.length > 0 && (
                  <div className="bg-slate-50/50">
                    <div className="px-4 py-2 text-[11px] font-bold uppercase tracking-wider text-slate-500 border-b border-slate-100">
                      Từ vựng khớp ({matchingCards.length}
                      {cards.filter((c) => doesVocabCardMatchQuery(c, searchQuery)).length > 30 ? '+' : ''})
                    </div>
                    <div className="divide-y divide-slate-100">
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
                              navigate(`/vocab/${card.folderId}?q=${encodeURIComponent(card.word)}`)
                            }
                            className="w-full px-4 py-3 text-left hover:bg-teal-50/60 transition-colors flex items-center justify-between gap-3 cursor-pointer"
                          >
                            <div className="min-w-0 flex-1 space-y-0.5">
                              <div className="flex items-baseline gap-2 flex-wrap">
                                <span className="font-kanji text-base font-bold text-slate-900">
                                  {card.word}
                                </span>
                                {card.reading && (
                                  <span className="text-xs text-slate-500">{card.reading}</span>
                                )}
                                <span className="text-xs font-semibold text-teal-800">
                                  · {card.meaning}
                                </span>
                              </div>
                              {firstEx && (
                                <div className="text-xs text-slate-500 truncate">
                                  {stripAnkiClozeTags(firstEx.jp)} — {firstEx.vi}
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
              <div className="py-12 text-center text-xs text-slate-500">
                Không tìm thấy thư mục hay từ vựng nào khớp với &ldquo;{searchQuery}&rdquo;.
              </div>
            )
          ) : rootFolders.length === 0 ? (
            <div className="py-14 px-4 text-center space-y-3">
              <Layers className="w-9 h-9 text-slate-300 mx-auto" />
              <div className="space-y-1">
                <p className="text-sm font-semibold text-slate-700">Chưa có chủ đề từ vựng nào</p>
                <p className="text-xs text-slate-500">
                  Tạo chủ đề mới để lưu từ vựng kèm câu ví dụ và ôn luyện Quiz, Điền chỗ trống, Cloze Anki.
                </p>
              </div>
              <button
                type="button"
                onClick={() => openCreateFolderModal(null)}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-teal-700 hover:bg-teal-800 rounded-xl cursor-pointer"
              >
                <FolderPlus className="w-4 h-4" />
                <span>Tạo chủ đề đầu tiên</span>
              </button>
            </div>
          ) : (
            rootFolders.map((folder) => renderFolderRow(folder, 0))
          )}
        </div>
      </div>

      {/* Create / Edit Folder Modal */}
      {folderModal.isOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">
                {folderModal.mode === 'create'
                  ? folderModal.parentId
                    ? 'Thêm thư mục từ vựng con'
                    : 'Tạo chủ đề từ vựng mới'
                  : 'Cập nhật thư mục từ vựng'}
              </h3>
              <button
                type="button"
                onClick={() =>
                  setFolderModal({ isOpen: false, mode: 'create', parentId: null, folder: null })
                }
                className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitFolderForm} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Tên chủ đề / bài học <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  autoFocus
                  value={folderNameInput}
                  onChange={(e) => {
                    setFolderNameInput(e.target.value);
                    setFolderFormError(null);
                  }}
                  placeholder="Vd: Du lịch & Đặt phòng, Công sở N3, Bài 12..."
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Mô tả ngắn (tùy chọn)
                </label>
                <input
                  type="text"
                  value={folderDescInput}
                  onChange={(e) => setFolderDescInput(e.target.value)}
                  placeholder="Ghi chú phạm vi từ vựng hoặc giáo trình..."
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Liên kết thư mục Kanji cùng chủ đề (tùy chọn)
                </label>
                <select
                  value={folderLinkedKanjiId}
                  onChange={(e) => setFolderLinkedKanjiId(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600"
                >
                  <option value="">-- Không liên kết --</option>
                  {kanjiFolderPathOptions.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                <p className="text-[11px] text-slate-400 mt-1">
                  Giúp nhảy nhanh sang bài Kanji tương ứng mà vẫn tách riêng dữ liệu ôn tập.
                </p>
              </div>

              {folderFormError && (
                <div className="text-xs text-rose-600 font-medium">{folderFormError}</div>
              )}

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() =>
                    setFolderModal({ isOpen: false, mode: 'create', parentId: null, folder: null })
                  }
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-bold text-white bg-teal-700 hover:bg-teal-800 rounded-xl cursor-pointer"
                >
                  {folderModal.mode === 'create' ? 'Tạo thư mục' : 'Lưu thay đổi'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Move Folder Modal */}
      {moveTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">
                Di chuyển &ldquo;{moveTarget.name}&rdquo;
              </h3>
              <button
                type="button"
                onClick={() => setMoveTarget(null)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Chọn thư mục đích
                </label>
                <select
                  value={moveDestParentId}
                  onChange={(e) => setMoveDestParentId(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600"
                >
                  <option value="__ROOT__">-- Thư mục gốc (cấp cao nhất) --</option>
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
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="button"
                  onClick={handleConfirmMove}
                  className="px-4 py-2 text-xs font-bold text-white bg-teal-700 hover:bg-teal-800 rounded-xl cursor-pointer"
                >
                  Di chuyển
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirm Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md p-5 space-y-4">
            <div className="space-y-1.5">
              <h3 className="text-sm font-bold text-slate-900">
                Xóa thư mục &ldquo;{deleteTarget.name}&rdquo;?
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Thao tác này sẽ xóa thư mục này cùng{' '}
                <strong className="text-slate-900">
                  {getDescendantFolderIds(deleteTarget.id).length - 1} thư mục con
                </strong>{' '}
                và{' '}
                <strong className="text-rose-700">
                  {getCardsForFolderRecursive(deleteTarget.id).length} từ vựng
                </strong>{' '}
                bên trong.
              </p>
            </div>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={() => {
                  const name = deleteTarget.name;
                  deleteFolder(deleteTarget.id);
                  setDeleteTarget(null);
                  showToast('success', `Đã xóa thư mục "${name}".`);
                }}
                className="px-4 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-xl cursor-pointer"
              >
                Xóa vĩnh viễn
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Active Practice Session */}
      {practiceSession && (
        <VocabPracticeSession
          title={practiceSession.title}
          cards={practiceSession.cards}
          allPoolCards={cards}
          initialMode={practiceSession.mode}
          onExit={() => setPracticeSession(null)}
        />
      )}
    </div>
  );
};
