import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Folder,
  FolderOpen,
  FolderPlus,
  ChevronRight,
  ChevronDown,
  MoreVertical,
  MoreHorizontal,
  Pencil,
  Trash2,
  Download,
  Upload,
  FolderInput,
  Search,
  Cloud,
  ExternalLink,
  Play,
  ArrowUpToLine,
  AlertCircle,
  CheckCircle2,
  Eye,
  Globe,
  GripVertical,
  PenTool,
} from 'lucide-react';
import { useDecks } from '../context/DeckContext';
import { useKanji } from '../context/KanjiContext';
import { useVocab } from '../context/VocabContext';
import { ReviewFilterMode, StudyFolder } from '../types/deck';
import { VocabCard, VocabPracticeMode } from '../types/vocab';
import { doesKanjiItemMatchQuery } from '../utils/folderTree';
import { cleanMeaningsList, cleanReadingsList } from '../utils/kanjiApi';
import {
  BatchKanjiWritingStudio,
  WritingStudioKanjiEntry,
} from './BatchKanjiWritingStudio';
import {
  FolderFormModal,
  MoveFolderModal,
  DeleteFolderConfirmModal,
  JsonImportModal,
  SupabaseCloudModal,
} from './DeckModals';
import { SharedDecksManager } from './SharedDecksManager';
import { DailyReviewHub } from './DailyReviewHub';
import { FlashcardSrsSession } from './FlashcardSrsSession';
import { VocabPracticeSession } from './vocab/VocabPracticeSession';
import { VocabPracticeSetupModal } from './vocab/VocabPracticeSetupModal';
import { DrillCompoundSeed, InteractiveDrillsModal } from './InteractiveDrillsModal';
import { Trans, useTranslation } from 'react-i18next';
import { useLocale } from '../context/LocaleContext';
import { getEnglishMeaningsSync } from '../services/kanjiEnService';

export const DecksView: React.FC = () => {
  const navigate = useNavigate();
  const { isEn, toLocalePath } = useLocale();
  const { t } = useTranslation(['srs', 'common']);
  const {
    folders,
    items,
    getFolderPath,
    getDueCountForFolderRecursive,
    getItemsForFolderRecursive,
    buildExportBundle,
    buildFullExportBundle,
    renameFolder,
    moveFolder,
    cloudUser,
    supabaseEnabled,
    isSyncing,
    syncStatus,
    lastSyncedVersion,
    hasUnsyncedChanges,
    triggerAnkiSync,
    openCloudInspector,
    syncMessage,
    syncError,
    clearSyncMessage,
  } = useDecks();
  const { openKanjiPracticeModal } = useKanji();
  const { cards: vocabCards } = useVocab();

  const [activeTab, setActiveTab] = useState<'folders' | 'shares'>('folders');
  const [unifiedReviewSession, setUnifiedReviewSession] = useState<{
    folderId: string;
    mode: ReviewFilterMode;
    onlyDue: boolean;
  } | null>(null);
  const [vocabPracticeSetup, setVocabPracticeSetup] = useState<{
    title: string;
    cards: VocabCard[];
  } | null>(null);
  const [vocabPracticeSession, setVocabPracticeSession] = useState<{
    title: string;
    cards: VocabCard[];
    modes: VocabPracticeMode[];
    shuffleCards: boolean;
    shuffleModes: boolean;
  } | null>(null);
  const [isDrillsModalOpen, setIsDrillsModalOpen] = useState(false);
  const [writingStudioFolderId, setWritingStudioFolderId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    folders.forEach((f) => {
      if (f.parentId === null) initial[f.id] = true;
    });
    return initial;
  });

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

  // 3-dot dropdown menu & Right-click Context Menu
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const menuContainerRef = useRef<HTMLDivElement | null>(null);

  const [contextMenu, setContextMenu] = useState<{
    folder: StudyFolder;
    x: number;
    y: number;
  } | null>(null);
  const contextMenuRef = useRef<HTMLDivElement | null>(null);

  // Drag & Drop state
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dropTargetId, setDropTargetId] = useState<string | '__ROOT__' | null>(null);
  const [autoExpandingId, setAutoExpandingId] = useState<string | null>(null);
  const hoverExpandTimerRef = useRef<{ folderId: string; timerId: number } | null>(null);
  const dragGhostRef = useRef<HTMLDivElement | null>(null);
  const dragGhostLabelRef = useRef<HTMLSpanElement | null>(null);

  const clearHoverExpand = useCallback(() => {
    if (hoverExpandTimerRef.current) {
      window.clearTimeout(hoverExpandTimerRef.current.timerId);
      hoverExpandTimerRef.current = null;
    }
    setAutoExpandingId(null);
  }, []);

  useEffect(() => () => clearHoverExpand(), [clearHoverExpand]);

  // Toast feedback for drag-drop / quick actions
  const [actionToast, setActionToast] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const rowRefs = useRef<Record<string, HTMLDivElement | null>>({});

  // Modals state
  const [folderModal, setFolderModal] = useState<{
    isOpen: boolean;
    mode: 'create' | 'rename';
    parentId: string | null;
    folder: StudyFolder | null;
  }>({ isOpen: false, mode: 'create', parentId: null, folder: null });

  const [moveTarget, setMoveTarget] = useState<StudyFolder | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<StudyFolder | null>(null);
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [isCloudOpen, setIsCloudOpen] = useState(false);
  const [isUtilityMenuOpen, setIsUtilityMenuOpen] = useState(false);
  const utilityMenuRef = useRef<HTMLDivElement | null>(null);

  const showToast = useCallback((type: 'success' | 'error', message: string) => {
    setActionToast({ type, message });
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setActionToast(null);
    }, 3200);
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
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (menuContainerRef.current && !menuContainerRef.current.contains(target)) {
        setOpenMenuId(null);
      }
      if (contextMenuRef.current && !contextMenuRef.current.contains(target)) {
        setContextMenu(null);
      }
      if (utilityMenuRef.current && !utilityMenuRef.current.contains(target)) {
        setIsUtilityMenuOpen(false);
      }
    };
    const handleViewportChange = () => {
      setContextMenu(null);
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('scroll', handleViewportChange, true);
    window.addEventListener('resize', handleViewportChange);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('scroll', handleViewportChange, true);
      window.removeEventListener('resize', handleViewportChange);
    };
  }, []);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const matchingFolders = useMemo(
    () =>
      normalizedQuery
        ? folders.filter((f) => f.name.toLowerCase().includes(normalizedQuery))
        : null,
    [folders, normalizedQuery]
  );

  const matchingKanjiItems = useMemo(
    () =>
      normalizedQuery
        ? items.filter((it) => doesKanjiItemMatchQuery(it, searchQuery)).slice(0, 30)
        : [],
    [items, normalizedQuery, searchQuery]
  );

  const folderIdSet = useMemo(
    () => new Set(folders.map((f) => f.id)),
    [folders]
  );

  const rootFolders = useMemo(
    () =>
      folders
        .filter((f) => !f.parentId || !folderIdSet.has(f.parentId))
        .sort((a, b) => a.sortOrder - b.sortOrder),
    [folders, folderIdSet]
  );

  // Flattened list of currently visible folders for ArrowUp/ArrowDown keyboard navigation
  const visibleFolders = useMemo(() => {
    if (matchingFolders) return matchingFolders;
    const result: StudyFolder[] = [];
    const walk = (list: StudyFolder[]) => {
      for (const child of list) {
        result.push(child);
        if (expandedIds[child.id]) {
          const children = folders
            .filter((f) => f.parentId === child.id)
            .sort((a, b) => a.sortOrder - b.sortOrder);
          walk(children);
        }
      }
    };
    walk(rootFolders);
    return result;
  }, [folders, rootFolders, expandedIds, matchingFolders]);

  // Check if targetId is sourceId or a descendant of sourceId (invalid drag target)
  const isDescendantOrSelf = useCallback(
    (sourceId: string, targetId: string): boolean => {
      if (sourceId === targetId) return true;
      const childrenMap = new Map<string | null, string[]>();
      for (const f of folders) {
        const list = childrenMap.get(f.parentId) || [];
        list.push(f.id);
        childrenMap.set(f.parentId, list);
      }
      const stack = [sourceId];
      while (stack.length > 0) {
        const curr = stack.pop()!;
        const kids = childrenMap.get(curr) || [];
        for (const kid of kids) {
          if (kid === targetId) return true;
          stack.push(kid);
        }
      }
      return false;
    },
    [folders]
  );

  const startInlineRename = useCallback((folder: StudyFolder) => {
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
    if (!trimmed || trimmed === targetFolder.name) {
      setRenamingId(null);
      setRenameError(null);
      return;
    }
    const res = renameFolder(renamingId, trimmed, targetFolder.description);
    if (!res.ok) {
      setRenameError(res.error || t('decks.renameError'));
      window.setTimeout(() => renameInputRef.current?.focus(), 0);
      return;
    }
    setRenamingId(null);
    setRenameError(null);
  }, [renamingId, renameValue, folders, renameFolder, t]);

  const cancelInlineRename = useCallback(() => {
    isCancellingRenameRef.current = true;
    setRenamingId(null);
    setRenameError(null);
  }, []);

  const toggleExpand = useCallback((id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  }, []);

  const handleExportFolder = useCallback(
    (folderId: string) => {
      const bundle = buildExportBundle(folderId);
      if (!bundle) return;

      const folder = folders.find((f) => f.id === folderId);
      const safeName = (folder?.name || 'kanji-deck')
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');

      const json = JSON.stringify(bundle, null, 2);
      const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${safeName || 'kanji-deck'}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    },
    [buildExportBundle, folders]
  );

  const handleExportAllFolders = useCallback(() => {
    const bundle = buildFullExportBundle();
    if (!bundle) {
      showToast('error', t('decks.exportEmpty'));
      return;
    }

    const json = JSON.stringify(bundle, null, 2);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = t('decks.exportFilename');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast('success', t('decks.exportDone', { count: bundle.folders.length }));
  }, [buildFullExportBundle, showToast, t]);

  // Global keyboard shortcuts for Google Drive-like navigation
  const anyModalOpen =
    folderModal.isOpen ||
    Boolean(moveTarget) ||
    Boolean(deleteTarget) ||
    isImportOpen ||
    isCloudOpen;

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (anyModalOpen || renamingId || activeTab !== 'folders') return;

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
          .sort((a, b) => a.sortOrder - b.sortOrder);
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
        navigate(toLocalePath(`/decks/${selectedFolder.id}`));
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
    startInlineRename,
    activeTab,
  ]);

  const handleOpenContextMenu = (e: React.MouseEvent, folder: StudyFolder) => {
    e.preventDefault();
    e.stopPropagation();
    setSelectedId(folder.id);
    setOpenMenuId(null);

    const menuWidth = 228;
    const menuHeight = 270;
    const x = Math.min(e.clientX, window.innerWidth - menuWidth - 12);
    const y = Math.min(e.clientY, window.innerHeight - menuHeight - 12);

    setContextMenu({ folder, x: Math.max(8, x), y: Math.max(8, y) });
  };

  const handleDropOnTarget = (targetParentId: string | null) => {
    clearHoverExpand();
    if (!draggingId) return;
    const sourceFolder = folders.find((f) => f.id === draggingId);
    if (!sourceFolder) return;

    if (targetParentId !== null && isDescendantOrSelf(draggingId, targetParentId)) {
      showToast('error', t('decks.moveSelfError'));
      setDraggingId(null);
      setDropTargetId(null);
      return;
    }

    const res = moveFolder(draggingId, targetParentId);
    if (!res.ok) {
      showToast('error', res.error || t('decks.moveError'));
    } else {
      if (targetParentId) {
        setExpandedIds((prev) => ({ ...prev, [targetParentId]: true }));
        const targetFolder = folders.find((f) => f.id === targetParentId);
        showToast(
          'success',
          t('decks.movedInto', {
            source: sourceFolder.name,
            target: targetFolder?.name || t('decks.destFolder'),
          })
        );
      } else {
        showToast('success', t('decks.movedRoot', { source: sourceFolder.name }));
      }
      setSelectedId(draggingId);
    }

    setDraggingId(null);
    setDropTargetId(null);
  };

  const renderFolderRow = (folder: StudyFolder, depth = 0) => {
    const children = folders
      .filter((f) => f.parentId === folder.id)
      .sort((a, b) => a.sortOrder - b.sortOrder);
    const hasChildren = children.length > 0;
    const isExpanded = !!expandedIds[folder.id];
    const dueCount = getDueCountForFolderRecursive(folder.id);
    const totalKanji = getItemsForFolderRecursive(folder.id).length;
    const isMenuOpen = openMenuId === folder.id;
    const isSelected = selectedId === folder.id;
    const isRenaming = renamingId === folder.id;
    const isDragging = draggingId === folder.id;
    const isDropOver = dropTargetId === folder.id && draggingId !== null;
    const isInvalidDrop =
      isDropOver && draggingId ? isDescendantOrSelf(draggingId, folder.id) : false;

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
            if (dragGhostLabelRef.current && dragGhostRef.current) {
              dragGhostLabelRef.current.textContent = folder.name;
              e.dataTransfer.setDragImage(dragGhostRef.current, 20, 18);
            }
            setDraggingId(folder.id);
            setSelectedId(folder.id);
            setContextMenu(null);
            setOpenMenuId(null);
          }}
          onDragEnd={() => {
            clearHoverExpand();
            setDraggingId(null);
            setDropTargetId(null);
          }}
          onDragOver={(e) => {
            if (!draggingId || draggingId === folder.id) return;
            e.preventDefault();
            const invalid = isDescendantOrSelf(draggingId, folder.id);
            e.dataTransfer.dropEffect = invalid ? 'none' : 'move';
            if (dropTargetId !== folder.id) {
              setDropTargetId(folder.id);
            }
            if (!invalid && hasChildren && !isExpanded && !matchingFolders) {
              if (hoverExpandTimerRef.current?.folderId !== folder.id) {
                clearHoverExpand();
                setAutoExpandingId(folder.id);
                const targetId = folder.id;
                const timerId = window.setTimeout(() => {
                  setExpandedIds((prev) => ({ ...prev, [targetId]: true }));
                  hoverExpandTimerRef.current = null;
                  setAutoExpandingId(null);
                }, 500);
                hoverExpandTimerRef.current = { folderId: folder.id, timerId };
              }
            } else if (hoverExpandTimerRef.current?.folderId === folder.id) {
              clearHoverExpand();
            }
          }}
          onDragLeave={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node)) {
              if (dropTargetId === folder.id) {
                setDropTargetId(null);
              }
              if (hoverExpandTimerRef.current?.folderId === folder.id) {
                clearHoverExpand();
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
              navigate(toLocalePath(`/decks/${folder.id}`));
            } else {
              setSelectedId(folder.id);
            }
          }}
          onDoubleClick={() => {
            if (isRenaming || isCoarsePointer) return;
            navigate(toLocalePath(`/decks/${folder.id}`));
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
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <span
              className="hidden sm:inline-flex items-center justify-center text-slate-300 dark:text-slate-600 group-hover:text-slate-500 dark:group-hover:text-slate-300 transition-colors shrink-0 cursor-grab active:cursor-grabbing"
              title={t('decks.dragHandleTitle')}
              aria-hidden="true"
            >
              <GripVertical className="w-4 h-4" />
            </span>

            {/* Expand/Collapse chevron */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                if (hasChildren) toggleExpand(folder.id);
              }}
              onDoubleClick={(e) => e.stopPropagation()}
              className={`p-1 rounded-lg transition-colors shrink-0 ${
                hasChildren
                  ? 'text-slate-500 dark:text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-700 cursor-pointer'
                  : 'text-transparent pointer-events-none'
              }`}
              aria-label={isExpanded ? t('decks.collapse') : t('decks.expand')}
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
                <div className="flex items-center gap-2 min-w-0">
                  <div
                    className={`text-sm font-semibold transition-colors truncate ${
                      isSelected
                        ? 'text-teal-900 dark:text-teal-200'
                        : 'text-slate-900 dark:text-slate-100 group-hover:text-teal-800'
                    }`}
                  >
                    {folder.name}
                  </div>
                  {isDropOver && !isInvalidDrop && (
                    <span className="text-[11px] font-semibold text-teal-700 dark:text-teal-400 shrink-0">
                      ·{' '}
                      {autoExpandingId === folder.id
                        ? t('decks.holdToExpand')
                        : t('decks.dropHere')}
                    </span>
                  )}
                </div>
              )}

              <div className="flex items-center flex-wrap gap-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
                <span>{t('decks.kanjiCount', { count: totalKanji })}</span>
                {hasChildren && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{t('decks.subdeckCount', { count: children.length })}</span>
                  </>
                )}
                {dueCount > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-teal-700 dark:text-teal-400 font-semibold">
                      {t('decks.dueCards', { count: dueCount })}
                    </span>
                  </>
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
            {dueCount > 0 && (
              <button
                type="button"
                onClick={() => navigate(toLocalePath(`/decks/${folder.id}?review=1`))}
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-teal-800 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/50 border border-teal-200 dark:border-teal-800/70 rounded-xl transition-colors cursor-pointer whitespace-nowrap"
              >
                <Play className="w-3 h-3 fill-current" />
                <span>{t('decks.studyDue', { count: dueCount })}</span>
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
              title={t('decks.folderActions')}
              aria-label={t('decks.folderActions')}
            >
              <MoreVertical className="w-4 h-4" />
            </button>

            {isMenuOpen && (
              <div
                ref={menuContainerRef}
                className="absolute right-0 top-full pt-1 z-30"
              >
                <div className="w-56 bg-white dark:bg-[#131c2e] rounded-xl border border-slate-200 dark:border-slate-700/80 shadow-xl py-1.5 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setOpenMenuId(null);
                    navigate(toLocalePath(`/decks/${folder.id}`));
                  }}
                  className="w-full px-3.5 py-2 text-left text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/70 hover:text-teal-800 dark:hover:text-teal-300 flex items-center justify-between gap-2 cursor-pointer"
                >
                  <span className="flex items-center gap-2.5">
                    <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
                    <span>{t('decks.openDeck')}</span>
                  </span>
                  <span className="text-[10px] text-slate-400 hidden sm:inline">Enter</span>
                </button>

                {totalKanji > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setOpenMenuId(null);
                      setWritingStudioFolderId(folder.id);
                    }}
                    className="w-full px-3.5 py-2 text-left text-teal-800 dark:text-teal-300 hover:bg-teal-50 dark:hover:bg-teal-950/60 flex items-center gap-2.5 cursor-pointer font-semibold"
                  >
                    <PenTool className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400 shrink-0" />
                    <span>{t('kanjiTable.writingStudioBtn', { count: totalKanji })}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setOpenMenuId(null);
                    setExpandedIds((prev) => ({ ...prev, [folder.id]: true }));
                    setFolderModal({
                      isOpen: true,
                      mode: 'create',
                      parentId: folder.id,
                      folder: null,
                    });
                  }}
                  className="w-full px-3.5 py-2 text-left text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/70 hover:text-teal-800 dark:hover:text-teal-300 flex items-center gap-2.5 cursor-pointer"
                >
                  <FolderPlus className="w-3.5 h-3.5 text-slate-400" />
                  <span>{t('decks.addSubfolder')}</span>
                </button>

                <button
                  type="button"
                  onClick={() => startInlineRename(folder)}
                  className="w-full px-3.5 py-2 text-left text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/70 hover:text-teal-800 dark:hover:text-teal-300 flex items-center justify-between gap-2 cursor-pointer"
                >
                  <span className="flex items-center gap-2.5">
                    <Pencil className="w-3.5 h-3.5 text-slate-400" />
                    <span>{t('decks.renameFolder')}</span>
                  </span>
                  <span className="text-[10px] text-slate-400 hidden sm:inline">F2</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setOpenMenuId(null);
                    setMoveTarget(folder);
                  }}
                  className="w-full px-3.5 py-2 text-left text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/70 hover:text-teal-800 dark:hover:text-teal-300 flex items-center gap-2.5 cursor-pointer"
                >
                  <FolderInput className="w-3.5 h-3.5 text-slate-400" />
                  <span>{t('decks.moveTo')}</span>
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
                  <span>{t('decks.exportJson')}</span>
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
                    <span>{t('decks.deleteFolder')}</span>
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
    <div className="w-full space-y-4 sm:space-y-5">
      {/* Top Workspace Header & Utility Toolbar */}
      <div className="bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200/90 dark:border-slate-700/80 p-3.5 sm:p-5 space-y-3 sm:space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="min-w-0 flex-1 space-y-0.5 sm:space-y-1">
            <h1 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">
              {t('decks.title')}
            </h1>
            <p className="text-xs sm:text-[13px] text-slate-500 dark:text-slate-400 leading-relaxed">
              {t('decks.subtitle')}
              <span className="hidden sm:inline">
                {t('decks.subtitleDesktop')}
              </span>
            </p>
          </div>

          <div className="shrink-0 flex items-center gap-2">
            {/* Mobile Cloud Sync Button (leftmost priority action) */}
            <button
              type="button"
              disabled={isSyncing}
              onClick={() => triggerAnkiSync()}
              className={`sm:hidden flex-1 min-w-0 justify-center px-3 py-2.5 min-h-[42px] text-xs font-bold border rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap disabled:opacity-60 ${
                cloudUser
                  ? 'text-teal-800 dark:text-teal-300 bg-teal-50/90 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/50 border-teal-200 dark:border-teal-800/70'
                  : 'text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border-slate-200 dark:border-slate-700/80'
              }`}
              title={
                cloudUser
                  ? t('decks.syncTitleSignedIn')
                  : t('decks.syncTitleGuest')
              }
            >
              <Cloud
                className={`w-4 h-4 shrink-0 ${
                  isSyncing
                    ? 'animate-spin text-teal-700 dark:text-teal-400'
                    : cloudUser
                    ? 'text-teal-700 dark:text-teal-400'
                    : 'text-slate-400'
                }`}
              />
              <span className="truncate tabular-nums">
                {isSyncing
                  ? t('decks.syncingShort')
                  : cloudUser && hasUnsyncedChanges
                  ? t('decks.syncPendingShort')
                  : cloudUser && syncStatus === 'error'
                  ? t('decks.syncRetryShort')
                  : cloudUser && lastSyncedVersion > 0
                  ? `${t('decks.syncedShort')} · v${lastSyncedVersion}`
                  : t('decks.sync')}
              </span>
            </button>

            <button
              type="button"
              onClick={() =>
                setFolderModal({
                  isOpen: true,
                  mode: 'create',
                  parentId: null,
                  folder: null,
                })
              }
              className="flex-1 sm:flex-none min-w-0 justify-center px-3 sm:px-4 py-2.5 sm:py-2 min-h-[42px] sm:min-h-0 text-xs sm:text-[13px] font-bold text-white bg-teal-700 hover:bg-teal-800 rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap shadow-2xs"
            >
              <FolderPlus className="w-4 h-4 shrink-0" />
              <span className="truncate">{t('decks.newFolder')}</span>
            </button>

            {/* Mobile Overflow Menu for Cloud inspect & JSON actions */}
            <div className="relative sm:hidden shrink-0" ref={utilityMenuRef}>
              <button
                type="button"
                onClick={() => setIsUtilityMenuOpen((prev) => !prev)}
                className="w-[42px] h-[42px] rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 flex items-center justify-center cursor-pointer transition-colors"
                aria-label={t('decks.moreActions')}
                aria-expanded={isUtilityMenuOpen}
                aria-haspopup="menu"
              >
                <MoreHorizontal className="w-5 h-5" />
              </button>

              {isUtilityMenuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 top-full mt-2 w-52 bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200 dark:border-slate-700/80 shadow-xl py-1.5 z-40 animate-in fade-in zoom-in-95 duration-100"
                >
                  <button
                    type="button"
                    role="menuitem"
                    disabled={isSyncing}
                    onClick={() => {
                      setIsUtilityMenuOpen(false);
                      openCloudInspector();
                    }}
                    className="w-full px-3.5 py-2.5 min-h-[44px] text-left text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/70 disabled:opacity-60 flex items-center gap-2.5 cursor-pointer"
                  >
                    <Eye className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0" />
                    <span>{t('decks.inspectCloud')}</span>
                  </button>

                  <div className="my-1 border-t border-slate-100 dark:border-slate-800" />

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setIsUtilityMenuOpen(false);
                      setIsImportOpen(true);
                    }}
                    className="w-full px-3.5 py-2.5 min-h-[44px] text-left text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/70 flex items-center gap-2.5 cursor-pointer"
                  >
                    <Upload className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0" />
                    <span>{t('decks.importJson')}</span>
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    disabled={folders.length === 0}
                    onClick={() => {
                      setIsUtilityMenuOpen(false);
                      handleExportAllFolders();
                    }}
                    className="w-full px-3.5 py-2.5 min-h-[44px] text-left text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/70 disabled:opacity-45 flex items-center gap-2.5 cursor-pointer"
                  >
                    <Download className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" />
                    <span>{t('decks.exportAll')}</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="hidden sm:flex pt-3.5 border-t border-slate-100 dark:border-slate-800 flex-wrap items-center justify-between gap-2">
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
                  ? t('decks.syncTitleSignedIn')
                  : t('decks.syncTitleGuest')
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
                  ? t('decks.syncing')
                  : cloudUser && hasUnsyncedChanges
                  ? t('decks.syncPending')
                  : cloudUser && syncStatus === 'error'
                  ? t('decks.syncRetry')
                  : cloudUser && lastSyncedVersion > 0
                  ? `${t('decks.synced')} · v${lastSyncedVersion}`
                  : t('decks.cloudSync')}
              </span>
            </button>

            <button
              type="button"
              disabled={isSyncing}
              onClick={() => openCloudInspector()}
              className="px-3.5 py-2 text-xs sm:text-[13px] font-semibold text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700/80 rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap disabled:opacity-60"
              title={t('decks.inspectCloudTitle')}
            >
              <Eye className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400 shrink-0" />
              <span>{t('decks.inspectCloud')}</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setIsImportOpen(true)}
              className="px-3.5 py-2 text-xs sm:text-[13px] font-semibold text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700/80 rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Upload className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400 shrink-0" />
              <span>{t('decks.importJson')}</span>
            </button>

            <button
              type="button"
              onClick={handleExportAllFolders}
              disabled={folders.length === 0}
              className="px-3.5 py-2 text-xs sm:text-[13px] font-semibold text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-45 border border-slate-200 dark:border-slate-700/80 rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
              title={t('decks.exportAllTitle')}
            >
              <Download className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400 shrink-0" />
              <span>{t('decks.exportAll')}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Action Toast */}
      {actionToast && (
        <div
          className={`px-4 py-2.5 rounded-xl border text-xs font-medium flex items-center gap-2 ${
            actionToast.type === 'error'
              ? 'bg-rose-50 dark:bg-rose-950/45 border-rose-200 dark:border-rose-800/70 text-rose-800 dark:text-rose-300'
              : 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800/70 text-emerald-800 dark:text-emerald-300'
          }`}
        >
          {actionToast.type === 'error' ? (
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-600 dark:text-rose-400" />
          ) : (
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
          )}
          <span>{actionToast.message}</span>
        </div>
      )}

      {/* Daily Review Hub: Unified Today Queue, Duolingo Flame Streak + Leaderboard & JLPT Mastery */}
      <DailyReviewHub
        onStartUnifiedReview={(targetFolderId, mode, onlyDue) =>
          setUnifiedReviewSession({ folderId: targetFolderId, mode, onlyDue })
        }
        onStartInteractiveDrills={() => setIsDrillsModalOpen(true)}
        onStartVocabReview={(dueVocab) =>
          setVocabPracticeSetup({
            title: t('decks.dueVocabTitle'),
            cards: dueVocab,
          })
        }
        onStartVocabMistakeReview={(mistakeVocab) =>
          setVocabPracticeSetup({
            title: t('decks.mistakeVocabTitle'),
            cards: mistakeVocab,
          })
        }
      />

      {/* View Switcher: Thư mục của tôi | Quản lý chia sẻ */}
      <div className="flex items-center justify-between gap-3">
        <div className="inline-flex p-1 bg-slate-200/70 dark:bg-slate-700 rounded-xl">
          <button
            type="button"
            onClick={() => setActiveTab('folders')}
            className={`px-3.5 py-1.5 text-xs sm:text-[13px] font-semibold rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
              activeTab === 'folders'
                ? 'bg-white dark:bg-[#131c2e] text-slate-900 dark:text-slate-100 shadow-2xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Folder className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
            <span>{t('decks.tabFolders')}</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('shares')}
            className={`px-3.5 py-1.5 text-xs sm:text-[13px] font-semibold rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
              activeTab === 'shares'
                ? 'bg-white dark:bg-[#131c2e] text-slate-900 dark:text-slate-100 shadow-2xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Globe className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
            <span>{t('decks.tabShares')}</span>
          </button>
        </div>
      </div>

      {activeTab === 'shares' ? (
        <SharedDecksManager />
      ) : writingStudioFolderId ? (() => {
        const studioFolder = folders.find((f) => f.id === writingStudioFolderId);
        const studioRawItems = getItemsForFolderRecursive(writingStudioFolderId);
        const seenChars = new Set<string>();
        const studioEntries: WritingStudioKanjiEntry[] = [];
        for (const it of studioRawItems) {
          if (seenChars.has(it.kanji)) continue;
          seenChars.add(it.kanji);
          studioEntries.push({
            kanji: it.kanji,
            hanViet: it.hanViet,
            onReadings: cleanReadingsList(it.onReadings),
            kunReadings: cleanReadingsList(it.kunReadings),
            meanings: cleanMeaningsList(it.meanings),
            strokeCount: it.strokeCount,
            compoundSamples: (it.compoundWords || []).slice(0, 3).map((cw) => ({
              word: cw.word,
              reading: cw.reading,
              meaning: cw.meaning,
            })),
            srsItem: it,
          });
        }
        if (!studioFolder || studioEntries.length === 0) {
          return null;
        }
        return (
          <BatchKanjiWritingStudio
            title={studioFolder.name}
            entries={studioEntries}
            sourceMode="deck"
            folderId={studioFolder.id}
            onInspectKanji={(char, allChars) => openKanjiPracticeModal(char, allChars)}
            onClose={() => setWritingStudioFolderId(null)}
          />
        );
      })() : (
        <>
          {/* Search & Folder List */}
          <div className="bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200/90 dark:border-slate-700/80 overflow-visible">
        <div className="p-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center gap-2.5">
          <Search className="w-4 h-4 text-slate-400 shrink-0 ml-1" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t('decks.searchPlaceholder')}
            className="flex-1 text-xs sm:text-sm bg-transparent focus:outline-none text-slate-800 dark:text-slate-100 placeholder:text-slate-400"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="text-xs text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 px-2 cursor-pointer"
            >
              {t('common:clear')}
            </button>
          )}
        </div>

        {/* Compact Offscreen Drag Ghost Preview */}
        <div
          ref={dragGhostRef}
          aria-hidden="true"
          className="fixed -top-96 -left-96 pointer-events-none z-50 inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-white dark:bg-[#131c2e] border border-teal-500 shadow-lg text-xs font-semibold text-slate-900 dark:text-slate-100 max-w-[240px]"
        >
          <Folder className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0" />
          <span ref={dragGhostLabelRef} className="truncate" />
        </div>

        {/* Dynamic Sticky Root Drop Zone when dragging a nested folder */}
        {showRootDropZone && (
          <div
            onDragOver={(e) => {
              e.preventDefault();
              e.dataTransfer.dropEffect = 'move';
              clearHoverExpand();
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
            className={`sticky top-16 sm:top-[72px] z-30 mx-3 sm:mx-4 my-2.5 px-4 py-3 rounded-xl border-2 border-dashed text-xs font-semibold flex items-center justify-center gap-2 transition-colors shadow-md backdrop-blur-sm ${
              dropTargetId === '__ROOT__'
                ? 'border-teal-600 bg-teal-50/95 dark:bg-teal-950/90 text-teal-800 dark:text-teal-200'
                : 'border-slate-300 dark:border-slate-600 bg-slate-50/95 dark:bg-slate-900/95 text-slate-600 dark:text-slate-300'
            }`}
          >
            <ArrowUpToLine className="w-4 h-4 text-teal-700 dark:text-teal-400" />
            <span>{t('decks.dropRoot')}</span>
          </div>
        )}

        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {matchingFolders ? (
            matchingFolders.length > 0 || matchingKanjiItems.length > 0 ? (
              <>
                {matchingFolders.map((folder) => renderFolderRow(folder, 0))}
                {matchingKanjiItems.length > 0 && (
                  <div className="bg-slate-50/50 dark:bg-slate-900">
                    <div className="px-4 py-2 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 border-b border-slate-100 dark:border-slate-800">
                      {t('decks.matchingCards')} ({matchingKanjiItems.length}
                      {items.filter((it) => doesKanjiItemMatchQuery(it, searchQuery)).length > 30 ? '+' : ''})
                    </div>
                    <div className="divide-y divide-slate-100 dark:divide-slate-800">
                      {matchingKanjiItems.map((it) => {
                        const pathLabel = getFolderPath(it.folderId)
                          .map((p) => p.name)
                          .join(' › ');
                        const enMeanings = isEn ? getEnglishMeaningsSync(it.kanji) : [];
                        const meaningsLabel = isEn
                          ? enMeanings.join(', ')
                          : cleanMeaningsList(it.meanings).join(', ');
                        return (
                          <button
                            key={it.id}
                            type="button"
                            onClick={() =>
                              navigate(
                                toLocalePath(
                                  `/decks/${it.folderId}?q=${encodeURIComponent(searchQuery.trim())}`
                                )
                              )
                            }
                            className="w-full px-4 py-2.5 text-left hover:bg-teal-50/60 dark:hover:bg-teal-950/60 transition-colors flex items-center justify-between gap-3 cursor-pointer"
                          >
                            <div className="flex items-center gap-3 min-w-0 flex-1">
                              <span className="w-9 h-9 rounded-xl bg-white dark:bg-[#131c2e] border border-slate-200 dark:border-slate-700/80 flex items-center justify-center font-kanji text-xl font-black text-slate-900 dark:text-slate-100 shrink-0">
                                {it.kanji}
                              </span>
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-2 min-w-0">
                                  {!isEn && (
                                    <span className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                                      {it.hanViet || '—'}
                                    </span>
                                  )}
                                  {isEn && (
                                    <span className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                                      {meaningsLabel || '—'}
                                    </span>
                                  )}
                                  {pathLabel && (
                                    <span className="text-[11px] text-teal-700 dark:text-teal-400 font-medium truncate">
                                      · {pathLabel}
                                    </span>
                                  )}
                                </div>
                                {!isEn && (
                                  <p className="text-xs text-slate-600 dark:text-slate-300 truncate">
                                    {meaningsLabel || t('decks.noMeaning')}
                                  </p>
                                )}
                              </div>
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
              <div className="p-10 text-center text-xs text-slate-500 dark:text-slate-400">
                {t('decks.noSearchMatch', { query: searchQuery })}
              </div>
            )
          ) : rootFolders.length > 0 ? (
            rootFolders.map((folder) => renderFolderRow(folder, 0))
          ) : (
            <div className="p-12 text-center space-y-2">
              <Folder className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto" />
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                {t('decks.emptyTitle')}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t('decks.emptyDesc')}
              </p>
            </div>
          )}
        </div>

        {/* Subtle Desktop Shortcut Hint Bar */}
        {visibleFolders.length > 0 && (
          <div className="hidden sm:flex items-center justify-between gap-3 px-4 py-2.5 bg-slate-50/70 dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400 rounded-b-2xl">
            <span>
              <Trans
                i18nKey="decks.shortcutHint"
                ns="srs"
                components={{
                  key: <strong className="font-semibold text-slate-700 dark:text-slate-200" />,
                }}
              />
            </span>
          </div>
        )}
          </div>
        </>
      )}

      {/* Floating Right-Click Context Menu */}
      {contextMenu && (
        <div
          ref={contextMenuRef}
          onMouseLeave={() => setContextMenu(null)}
          style={{ left: contextMenu.x, top: contextMenu.y }}
          className="fixed w-56 bg-white dark:bg-[#131c2e] rounded-xl border border-slate-200 dark:border-slate-700/80 shadow-xl py-1.5 z-50 text-xs"
        >
          <button
            type="button"
            onClick={() => {
              const id = contextMenu.folder.id;
              setContextMenu(null);
              navigate(toLocalePath(`/decks/${id}`));
            }}
            className="w-full px-3.5 py-2 text-left text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/70 hover:text-teal-800 dark:hover:text-teal-300 flex items-center justify-between gap-2 cursor-pointer"
          >
            <span className="flex items-center gap-2.5">
              <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
              <span>{t('decks.openDeck')}</span>
            </span>
            <span className="text-[10px] text-slate-400">Enter</span>
          </button>

          {getItemsForFolderRecursive(contextMenu.folder.id).length > 0 && (
            <button
              type="button"
              onClick={() => {
                const id = contextMenu.folder.id;
                setContextMenu(null);
                setWritingStudioFolderId(id);
              }}
              className="w-full px-3.5 py-2 text-left text-teal-800 dark:text-teal-300 hover:bg-teal-50 dark:hover:bg-teal-950/60 flex items-center gap-2.5 cursor-pointer font-semibold"
            >
              <PenTool className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400 shrink-0" />
              <span>
                {t('kanjiTable.writingStudioBtn', {
                  count: getItemsForFolderRecursive(contextMenu.folder.id).length,
                })}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              const folder = contextMenu.folder;
              setContextMenu(null);
              setExpandedIds((prev) => ({ ...prev, [folder.id]: true }));
              setFolderModal({
                isOpen: true,
                mode: 'create',
                parentId: folder.id,
                folder: null,
              });
            }}
            className="w-full px-3.5 py-2 text-left text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/70 hover:text-teal-800 dark:hover:text-teal-300 flex items-center gap-2.5 cursor-pointer"
          >
            <FolderPlus className="w-3.5 h-3.5 text-slate-400" />
            <span>{t('decks.addSubfolder')}</span>
          </button>

          <button
            type="button"
            onClick={() => startInlineRename(contextMenu.folder)}
            className="w-full px-3.5 py-2 text-left text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/70 hover:text-teal-800 dark:hover:text-teal-300 flex items-center justify-between gap-2 cursor-pointer"
          >
            <span className="flex items-center gap-2.5">
              <Pencil className="w-3.5 h-3.5 text-slate-400" />
              <span>{t('decks.renameFolder')}</span>
            </span>
            <span className="text-[10px] text-slate-400">F2</span>
          </button>

          <button
            type="button"
            onClick={() => {
              const folder = contextMenu.folder;
              setContextMenu(null);
              setMoveTarget(folder);
            }}
            className="w-full px-3.5 py-2 text-left text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/70 hover:text-teal-800 dark:hover:text-teal-300 flex items-center gap-2.5 cursor-pointer"
          >
            <FolderInput className="w-3.5 h-3.5 text-slate-400" />
            <span>{t('decks.moveTo')}</span>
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
            <span>{t('decks.exportJson')}</span>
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
              <span>{t('decks.deleteFolder')}</span>
            </span>
            <span className="text-[10px] text-rose-400">Del</span>
          </button>
        </div>
      )}

      {/* Modals */}
      <FolderFormModal
        isOpen={folderModal.isOpen}
        mode={folderModal.mode}
        parentId={folderModal.parentId}
        folder={folderModal.folder}
        onClose={() =>
          setFolderModal((prev) => ({ ...prev, isOpen: false }))
        }
      />

      <MoveFolderModal
        isOpen={Boolean(moveTarget)}
        folder={moveTarget}
        onClose={() => setMoveTarget(null)}
      />

      <DeleteFolderConfirmModal
        isOpen={Boolean(deleteTarget)}
        folder={deleteTarget}
        onClose={() => setDeleteTarget(null)}
      />

      <JsonImportModal
        isOpen={isImportOpen}
        onClose={() => setIsImportOpen(false)}
      />

      <SupabaseCloudModal
        isOpen={isCloudOpen}
        shareFolderId={null}
        onClose={() => setIsCloudOpen(false)}
      />

      {unifiedReviewSession && (
        <FlashcardSrsSession
          folderId={unifiedReviewSession.folderId}
          initialMode={unifiedReviewSession.mode}
          onlyDue={unifiedReviewSession.onlyDue}
          onExit={() => setUnifiedReviewSession(null)}
        />
      )}

      {vocabPracticeSetup && (
        <VocabPracticeSetupModal
          isOpen
          title={vocabPracticeSetup.title}
          cards={vocabPracticeSetup.cards}
          defaultOnlyDue={false}
          onClose={() => setVocabPracticeSetup(null)}
          onStart={(config) => {
            setVocabPracticeSession({
              title: vocabPracticeSetup.title,
              cards: vocabPracticeSetup.cards,
              modes: config.modes,
              shuffleCards: config.shuffleCards,
              shuffleModes: config.shuffleModes,
            });
            setVocabPracticeSetup(null);
          }}
        />
      )}

      {vocabPracticeSession && (
        <VocabPracticeSession
          title={vocabPracticeSession.title}
          cards={vocabPracticeSession.cards}
          allPoolCards={vocabCards}
          modes={vocabPracticeSession.modes}
          shuffleCards={vocabPracticeSession.shuffleCards}
          shuffleModes={vocabPracticeSession.shuffleModes}
          onExit={() => setVocabPracticeSession(null)}
        />
      )}

      <InteractiveDrillsModal
        isOpen={isDrillsModalOpen}
        title={t('decks.allPersonalFolders')}
        seedChars={items.map((it) => it.kanji)}
        compoundSeeds={items.flatMap<DrillCompoundSeed>((it) =>
          (it.compoundWords || []).map((cw) => ({
            word: cw.word,
            reading: cw.reading,
            hanViet: cw.hanViet,
            meaning: cw.meaning,
            kanji: it.kanji,
          }))
        )}
        onInspectChar={(ch) =>
          openKanjiPracticeModal(
            ch,
            items.map((it) => it.kanji)
          )
        }
        onClose={() => setIsDrillsModalOpen(false)}
      />
    </div>
  );
};
