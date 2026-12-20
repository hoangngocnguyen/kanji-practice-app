import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  BookMarked,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Cloud,
  CloudDownload,
  Folder,
  FolderOpen,
  GitCompare,
  Laptop,
  Loader2,
  RefreshCw,
  Search,
  X,
} from 'lucide-react';
import { useDecks } from '../../context/DeckContext';
import { useVocab } from '../../context/VocabContext';
import {
  computeSyncDiff,
  DiffFolderEntry,
  DiffStatus,
  DiffVocabFolderEntry,
} from '../../services/syncService';
import { FolderKanjiItem, StudyFolder } from '../../types/deck';
import { VocabCard, VocabFolder } from '../../types/vocab';

function formatInspectorTime(ts: number | null | undefined): string {
  if (!ts) return 'Chưa từng đồng bộ';
  return new Date(ts).toLocaleString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

const STATUS_META: Record<
  DiffStatus,
  {
    label: string;
    shortLabel: string;
    rowClass: string;
    badgeClass: string;
    icon: React.FC<{ className?: string }>;
  }
> = {
  local_only: {
    label: 'Chỉ có trên Máy',
    shortLabel: 'Chỉ trên Máy',
    rowClass: 'bg-sky-50/40 dark:bg-sky-950/45',
    badgeClass: 'bg-sky-50 dark:bg-sky-950/45 text-sky-800 dark:text-sky-300 border-sky-200 dark:border-sky-800/70',
    icon: Laptop,
  },
  cloud_only: {
    label: 'Chỉ có trên Cloud',
    shortLabel: 'Chỉ trên Cloud',
    rowClass: 'bg-amber-50/45 dark:bg-amber-950/40',
    badgeClass: 'bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800/70',
    icon: CloudDownload,
  },
  modified: {
    label: 'Khác nội dung / SRS',
    shortLabel: 'Khác biệt',
    rowClass: 'bg-violet-50/35',
    badgeClass: 'bg-violet-50 text-violet-800 border-violet-200',
    icon: GitCompare,
  },
  matched: {
    label: 'Khớp 100%',
    shortLabel: 'Khớp',
    rowClass: 'bg-white dark:bg-[#131c2e]',
    badgeClass: 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/70',
    icon: CheckCircle2,
  },
};

export const CloudInspectorModal: React.FC = () => {
  const {
    folders: localFolders,
    items: localItems,
    isCloudInspectorOpen,
    cloudSnapshot,
    isLoadingCloudSnapshot,
    cloudSnapshotError,
    refreshCloudSnapshot,
    closeCloudInspector,
    syncConflict,
  } = useDecks();

  const {
    folders: localVocabFolders,
    cards: localVocabCards,
  } = useVocab();

  const [activeTab, setActiveTab] = useState<'diff' | 'cloud_tree'>('diff');
  const [moduleFilter, setModuleFilter] = useState<'all' | 'kanji' | 'vocab'>('all');
  const [diffFilter, setDiffFilter] = useState<'all' | DiffStatus>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedDiffIds, setExpandedDiffIds] = useState<Record<string, boolean>>({});
  const [expandedCloudIds, setExpandedCloudIds] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (!isCloudInspectorOpen) return;
    setActiveTab('diff');
    setModuleFilter('all');
    setDiffFilter('all');
    setSearchQuery('');
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeCloudInspector();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isCloudInspectorOpen, syncConflict, closeCloudInspector]);

  const diffReport = useMemo(() => {
    if (!cloudSnapshot) return null;
    return computeSyncDiff(
      localFolders,
      localItems,
      cloudSnapshot.folders,
      cloudSnapshot.items,
      localVocabFolders,
      localVocabCards,
      cloudSnapshot.vocabFolders || [],
      cloudSnapshot.vocabCards || []
    );
  }, [localFolders, localItems, localVocabFolders, localVocabCards, cloudSnapshot]);

  // Auto-expand folders with differences when snapshot loads
  useEffect(() => {
    if (!diffReport) return;
    const autoExpand: Record<string, boolean> = {};
    let count = 0;
    for (const fd of diffReport.folderDiffs) {
      if (fd.status !== 'matched' && count < 4) {
        autoExpand[`kanji:${fd.id}`] = true;
        count += 1;
      }
    }
    for (const vfd of diffReport.vocabFolderDiffs) {
      if (vfd.status !== 'matched' && count < 6) {
        autoExpand[`vocab:${vfd.id}`] = true;
        count += 1;
      }
    }
    setExpandedDiffIds(autoExpand);
  }, [diffReport]);

  // Auto-expand root Cloud folders in tree view
  useEffect(() => {
    if (!cloudSnapshot) return;
    const roots: Record<string, boolean> = {};
    cloudSnapshot.folders
      .filter((f) => f.parentId === null)
      .forEach((f) => {
        roots[`kanji:${f.id}`] = true;
      });
    (cloudSnapshot.vocabFolders || [])
      .filter((f) => f.parentId === null)
      .forEach((f) => {
        roots[`vocab:${f.id}`] = true;
      });
    setExpandedCloudIds(roots);
  }, [cloudSnapshot]);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredDiffFolders = useMemo(() => {
    if (!diffReport || moduleFilter === 'vocab') return [];
    return diffReport.folderDiffs.filter((fd) => {
      if (diffFilter !== 'all' && fd.status !== diffFilter) {
        return false;
      }
      if (!normalizedQuery) return true;
      if (fd.pathLabel.toLowerCase().includes(normalizedQuery)) return true;
      return fd.cardDiffs.some(
        (c) =>
          c.kanji.toLowerCase().includes(normalizedQuery) ||
          c.hanViet.toLowerCase().includes(normalizedQuery)
      );
    });
  }, [diffReport, diffFilter, normalizedQuery, moduleFilter]);

  const filteredDiffVocabFolders = useMemo(() => {
    if (!diffReport || moduleFilter === 'kanji') return [];
    return diffReport.vocabFolderDiffs.filter((fd) => {
      if (diffFilter !== 'all' && fd.status !== diffFilter) {
        return false;
      }
      if (!normalizedQuery) return true;
      if (fd.pathLabel.toLowerCase().includes(normalizedQuery)) return true;
      return fd.cardDiffs.some(
        (c) =>
          c.word.toLowerCase().includes(normalizedQuery) ||
          c.reading.toLowerCase().includes(normalizedQuery) ||
          c.meaning.toLowerCase().includes(normalizedQuery)
      );
    });
  }, [diffReport, diffFilter, normalizedQuery, moduleFilter]);

  const activeFilterCounts = useMemo(() => {
    if (!diffReport) {
      return { total: 0, localOnly: 0, cloudOnly: 0, modified: 0, matched: 0 };
    }
    const k = diffReport.folderStats;
    const v = diffReport.vocabFolderStats;
    if (moduleFilter === 'kanji') return k;
    if (moduleFilter === 'vocab') return v;
    return {
      total: k.total + v.total,
      localOnly: k.localOnly + v.localOnly,
      cloudOnly: k.cloudOnly + v.cloudOnly,
      modified: k.modified + v.modified,
      matched: k.matched + v.matched,
    };
  }, [diffReport, moduleFilter]);

  const cloudStats = useMemo(() => {
    if (!cloudSnapshot) {
      return {
        deckCount: 0,
        cardCount: 0,
        compoundCount: 0,
        vocabDeckCount: 0,
        vocabCardCount: 0,
      };
    }
    const compoundCount = cloudSnapshot.items.reduce(
      (sum, it) => sum + (it.compoundWords?.length || 0),
      0
    );
    const vocabFolders = cloudSnapshot.vocabFolders || [];
    const vocabCards = cloudSnapshot.vocabCards || [];
    return {
      deckCount: cloudSnapshot.folders.length,
      cardCount: cloudSnapshot.items.length,
      compoundCount,
      vocabDeckCount: vocabFolders.length,
      vocabCardCount: vocabCards.length,
    };
  }, [cloudSnapshot]);

  const cloudItemsByFolder = useMemo(() => {
    const map = new Map<string, FolderKanjiItem[]>();
    if (!cloudSnapshot) return map;
    for (const item of cloudSnapshot.items) {
      const list = map.get(item.folderId) || [];
      list.push(item);
      map.set(item.folderId, list);
    }
    return map;
  }, [cloudSnapshot]);

  const cloudVocabCardsByFolder = useMemo(() => {
    const map = new Map<string, VocabCard[]>();
    if (!cloudSnapshot) return map;
    for (const card of cloudSnapshot.vocabCards || []) {
      const list = map.get(card.folderId) || [];
      list.push(card);
      map.set(card.folderId, list);
    }
    return map;
  }, [cloudSnapshot]);

  const matchingCloudFolders = useMemo(() => {
    if (!cloudSnapshot || !normalizedQuery || moduleFilter === 'vocab') return null;
    return cloudSnapshot.folders.filter((f) => {
      if (f.name.toLowerCase().includes(normalizedQuery)) return true;
      const folderItems = cloudItemsByFolder.get(f.id) || [];
      return folderItems.some(
        (it) =>
          it.kanji.toLowerCase().includes(normalizedQuery) ||
          (it.hanViet || '').toLowerCase().includes(normalizedQuery) ||
          (it.meanings || []).some((m) => m.toLowerCase().includes(normalizedQuery))
      );
    });
  }, [cloudSnapshot, normalizedQuery, cloudItemsByFolder, moduleFilter]);

  const matchingCloudVocabFolders = useMemo(() => {
    if (!cloudSnapshot || !normalizedQuery || moduleFilter === 'kanji') return null;
    return (cloudSnapshot.vocabFolders || []).filter((f) => {
      if (f.name.toLowerCase().includes(normalizedQuery)) return true;
      const folderCards = cloudVocabCardsByFolder.get(f.id) || [];
      return folderCards.some(
        (c) =>
          c.word.toLowerCase().includes(normalizedQuery) ||
          (c.reading || '').toLowerCase().includes(normalizedQuery) ||
          (c.meaning || '').toLowerCase().includes(normalizedQuery)
      );
    });
  }, [cloudSnapshot, normalizedQuery, cloudVocabCardsByFolder, moduleFilter]);

  if (!isCloudInspectorOpen) return null;

  const renderDiffFolderRow = (fd: DiffFolderEntry) => {
    const expandKey = `kanji:${fd.id}`;
    const isExpanded = Boolean(expandedDiffIds[expandKey]);
    const meta = STATUS_META[fd.status];
    const StatusIcon = meta.icon;

    const visibleCards = normalizedQuery
      ? fd.cardDiffs.filter(
          (c) =>
            fd.pathLabel.toLowerCase().includes(normalizedQuery) ||
            c.kanji.toLowerCase().includes(normalizedQuery) ||
            c.hanViet.toLowerCase().includes(normalizedQuery)
        )
      : fd.cardDiffs;

    return (
      <div key={expandKey} className="border border-slate-200 dark:border-slate-700/80 rounded-xl overflow-hidden">
        <button
          type="button"
          onClick={() =>
            setExpandedDiffIds((prev) => ({ ...prev, [expandKey]: !prev[expandKey] }))
          }
          className={`w-full px-4 py-3 text-left flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 transition-colors hover:bg-slate-50/80 dark:hover:bg-slate-800/70 cursor-pointer ${meta.rowClass}`}
        >
          <div className="flex items-start sm:items-center gap-2.5 min-w-0">
            <span className="p-0.5 text-slate-400 shrink-0 mt-0.5 sm:mt-0">
              {isExpanded ? (
                <ChevronDown className="w-4 h-4" />
              ) : (
                <ChevronRight className="w-4 h-4" />
              )}
            </span>
            <Folder className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0 mt-0.5 sm:mt-0" />
            <div className="min-w-0">
              <div className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                {fd.pathLabel}
              </div>
              {fd.nameConflictHint && (
                <div className="text-[11px] text-amber-700 mt-0.5">
                  Lưu ý: {fd.nameConflictHint}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center flex-wrap gap-2.5 shrink-0 pl-7 sm:pl-0">
            <div className="text-[11px] text-slate-600 dark:text-slate-300 tabular-nums flex items-center gap-2">
              <span>
                Máy: <strong className="text-slate-900 dark:text-slate-100">{fd.localCardCount}</strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Cloud: <strong className="text-slate-900 dark:text-slate-100">{fd.cloudCardCount}</strong>
              </span>
            </div>

            <span
              className={`inline-flex items-center gap-1 px-2.5 py-0.5 text-[11px] font-semibold border rounded-md whitespace-nowrap ${meta.badgeClass}`}
            >
              <StatusIcon className="w-3 h-3 shrink-0" />
              <span>{meta.shortLabel}</span>
            </span>
          </div>
        </button>

        {isExpanded && (
          <div className="border-t border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#131c2e] divide-y divide-slate-100 dark:divide-slate-800">
            {visibleCards.length === 0 ? (
              <div className="px-4 py-3 text-xs text-slate-500 dark:text-slate-400">
                Thư mục này chưa có chữ Kanji nào.
              </div>
            ) : (
              visibleCards.map((card) => {
                const cMeta = STATUS_META[card.status];
                const CardIcon = cMeta.icon;
                return (
                  <div
                    key={card.id}
                    className="px-4 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs hover:bg-slate-50/70 dark:hover:bg-slate-800/70"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700/80 text-slate-900 dark:text-slate-100 font-japanese text-base font-bold flex items-center justify-center shrink-0">
                        {card.kanji}
                      </span>
                      <div className="min-w-0">
                        <div className="font-semibold text-slate-800 dark:text-slate-100 truncate">
                          {card.hanViet || 'Chưa có Hán Việt'}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          {card.changeDetails.length > 0
                            ? card.changeDetails.join(' · ')
                            : 'Nội dung và tiến độ SRS khớp nhau'}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0 pl-11 sm:pl-0 tabular-nums">
                      <span className="text-[11px] text-slate-500 dark:text-slate-400">
                        Từ ghép: {card.localCompoundCount} / {card.cloudCompoundCount}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold border rounded-md whitespace-nowrap ${cMeta.badgeClass}`}
                      >
                        <CardIcon className="w-3 h-3 shrink-0" />
                        <span>{cMeta.shortLabel}</span>
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>
    );
  };

  const renderDiffVocabFolderRow = (fd: DiffVocabFolderEntry) => {
    const expandKey = `vocab:${fd.id}`;
    const isExpanded = Boolean(expandedDiffIds[expandKey]);
    const meta = STATUS_META[fd.status];
    const StatusIcon = meta.icon;

    const visibleCards = normalizedQuery
      ? fd.cardDiffs.filter(
          (c) =>
            fd.pathLabel.toLowerCase().includes(normalizedQuery) ||
            c.word.toLowerCase().includes(normalizedQuery) ||
            c.reading.toLowerCase().includes(normalizedQuery) ||
            c.meaning.toLowerCase().includes(normalizedQuery)
        )
      : fd.cardDiffs;

    return (
      <div key={expandKey} className="border border-slate-200 dark:border-slate-700/80 rounded-xl overflow-hidden">
        <button
          type="button"
          onClick={() =>
            setExpandedDiffIds((prev) => ({ ...prev, [expandKey]: !prev[expandKey] }))
          }
          className={`w-full px-4 py-3 text-left flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 transition-colors hover:bg-slate-50/80 dark:hover:bg-slate-800/70 cursor-pointer ${meta.rowClass}`}
        >
          <div className="flex items-start sm:items-center gap-2.5 min-w-0">
            <span className="p-0.5 text-slate-400 shrink-0 mt-0.5 sm:mt-0">
              {isExpanded ? (
                <ChevronDown className="w-4 h-4" />
              ) : (
                <ChevronRight className="w-4 h-4" />
              )}
            </span>
            <BookMarked className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0 mt-0.5 sm:mt-0" />
            <div className="min-w-0">
              <div className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                {fd.pathLabel}
              </div>
              {fd.nameConflictHint && (
                <div className="text-[11px] text-amber-700 mt-0.5">
                  Lưu ý: {fd.nameConflictHint}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center flex-wrap gap-2.5 shrink-0 pl-7 sm:pl-0">
            <div className="text-[11px] text-slate-600 dark:text-slate-300 tabular-nums flex items-center gap-2">
              <span>
                Máy: <strong className="text-slate-900 dark:text-slate-100">{fd.localCardCount}</strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Cloud: <strong className="text-slate-900 dark:text-slate-100">{fd.cloudCardCount}</strong>
              </span>
            </div>

            <span
              className={`inline-flex items-center gap-1 px-2.5 py-0.5 text-[11px] font-semibold border rounded-md whitespace-nowrap ${meta.badgeClass}`}
            >
              <StatusIcon className="w-3 h-3 shrink-0" />
              <span>{meta.shortLabel}</span>
            </span>
          </div>
        </button>

        {isExpanded && (
          <div className="border-t border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#131c2e] divide-y divide-slate-100 dark:divide-slate-800">
            {visibleCards.length === 0 ? (
              <div className="px-4 py-3 text-xs text-slate-500 dark:text-slate-400">
                Chủ đề này chưa có từ vựng nào.
              </div>
            ) : (
              visibleCards.map((card) => {
                const cMeta = STATUS_META[card.status];
                const CardIcon = cMeta.icon;
                return (
                  <div
                    key={card.id}
                    className="px-4 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs hover:bg-slate-50/70 dark:hover:bg-slate-800/70"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex items-baseline gap-2 flex-wrap">
                        <span className="font-kanji text-sm font-bold text-slate-900 dark:text-slate-100">
                          {card.word}
                        </span>
                        {card.reading && (
                          <span className="text-[11px] text-slate-500 dark:text-slate-400">{card.reading}</span>
                        )}
                        <span className="font-medium text-teal-800 dark:text-teal-300">
                          · {card.meaning || 'Chưa có nghĩa'}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        {card.changeDetails.length > 0
                          ? card.changeDetails.join(' · ')
                          : 'Nội dung và tiến độ SRS khớp nhau'}
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0 tabular-nums">
                      <span className="text-[11px] text-slate-500 dark:text-slate-400">
                        Ví dụ: {card.localExampleCount} / {card.cloudExampleCount}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold border rounded-md whitespace-nowrap ${cMeta.badgeClass}`}
                      >
                        <CardIcon className="w-3 h-3 shrink-0" />
                        <span>{cMeta.shortLabel}</span>
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>
    );
  };

  const renderCloudTreeFolder = (folder: StudyFolder, depth = 0) => {
    if (!cloudSnapshot) return null;
    const expandKey = `kanji:${folder.id}`;
    const children = cloudSnapshot.folders
      .filter((f) => f.parentId === folder.id)
      .sort((a, b) => a.sortOrder - b.sortOrder);
    const folderItems = cloudItemsByFolder.get(folder.id) || [];
    const isExpanded = Boolean(expandedCloudIds[expandKey]);
    const hasChildrenOrItems = children.length > 0 || folderItems.length > 0;

    return (
      <div key={expandKey}>
        <div
          onClick={() =>
            setExpandedCloudIds((prev) => ({
              ...prev,
              [expandKey]: !prev[expandKey],
            }))
          }
          style={{ paddingLeft: `${depth * 20 + 14}px` }}
          className="flex items-center justify-between gap-3 px-4 py-2.5 hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors cursor-pointer select-none"
        >
          <div className="flex items-center gap-2 min-w-0">
            <span className="p-0.5 text-slate-400 shrink-0">
              {hasChildrenOrItems ? (
                isExpanded ? (
                  <ChevronDown className="w-4 h-4" />
                ) : (
                  <ChevronRight className="w-4 h-4" />
                )
              ) : (
                <span className="w-4 h-4 inline-block" />
              )}
            </span>
            {isExpanded ? (
              <FolderOpen className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0" />
            ) : (
              <Folder className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0" />
            )}
            <span className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
              {folder.name}
            </span>
          </div>

          <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
            <span>{folderItems.length} chữ Kanji</span>
            {children.length > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span>{children.length} bài con</span>
              </>
            )}
          </div>
        </div>

        {isExpanded && (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {folderItems.length > 0 && (
              <div
                style={{ paddingLeft: `${depth * 20 + 44}px` }}
                className="pr-4 py-2 bg-slate-50/60 dark:bg-slate-900 flex flex-wrap gap-2"
              >
                {folderItems.map((it) => (
                  <div
                    key={it.id}
                    className="inline-flex items-center gap-2 px-2.5 py-1.5 bg-white dark:bg-[#131c2e] border border-slate-200 dark:border-slate-700/80 rounded-lg text-xs"
                  >
                    <span className="font-japanese text-sm font-bold text-slate-900 dark:text-slate-100">
                      {it.kanji}
                    </span>
                    <span className="text-slate-700 dark:text-slate-200 font-medium">
                      {it.hanViet || '—'}
                    </span>
                    <span className="text-[11px] text-slate-400 tabular-nums">
                      · {it.compoundWords?.length || 0} từ · Ôn {it.srsState?.repetitions || 0}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {!matchingCloudFolders &&
              children.map((child) => renderCloudTreeFolder(child, depth + 1))}
          </div>
        )}
      </div>
    );
  };

  const renderCloudVocabTreeFolder = (folder: VocabFolder, depth = 0) => {
    if (!cloudSnapshot) return null;
    const vocabFolders = cloudSnapshot.vocabFolders || [];
    const expandKey = `vocab:${folder.id}`;
    const children = vocabFolders
      .filter((f) => f.parentId === folder.id)
      .sort((a, b) => a.sortOrder - b.sortOrder);
    const folderCards = cloudVocabCardsByFolder.get(folder.id) || [];
    const isExpanded = Boolean(expandedCloudIds[expandKey]);
    const hasChildrenOrCards = children.length > 0 || folderCards.length > 0;

    return (
      <div key={expandKey}>
        <div
          onClick={() =>
            setExpandedCloudIds((prev) => ({
              ...prev,
              [expandKey]: !prev[expandKey],
            }))
          }
          style={{ paddingLeft: `${depth * 20 + 14}px` }}
          className="flex items-center justify-between gap-3 px-4 py-2.5 hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors cursor-pointer select-none"
        >
          <div className="flex items-center gap-2 min-w-0">
            <span className="p-0.5 text-slate-400 shrink-0">
              {hasChildrenOrCards ? (
                isExpanded ? (
                  <ChevronDown className="w-4 h-4" />
                ) : (
                  <ChevronRight className="w-4 h-4" />
                )
              ) : (
                <span className="w-4 h-4 inline-block" />
              )}
            </span>
            <BookMarked className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0" />
            <span className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
              {folder.name}
            </span>
          </div>

          <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
            <span>{folderCards.length} từ vựng</span>
            {children.length > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span>{children.length} chủ đề con</span>
              </>
            )}
          </div>
        </div>

        {isExpanded && (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {folderCards.length > 0 && (
              <div
                style={{ paddingLeft: `${depth * 20 + 44}px` }}
                className="pr-4 py-2 bg-slate-50/60 dark:bg-slate-900 flex flex-wrap gap-2"
              >
                {folderCards.map((c) => (
                  <div
                    key={c.id}
                    className="inline-flex items-center gap-2 px-2.5 py-1.5 bg-white dark:bg-[#131c2e] border border-slate-200 dark:border-slate-700/80 rounded-lg text-xs"
                  >
                    <span className="font-kanji text-sm font-bold text-slate-900 dark:text-slate-100">
                      {c.word}
                    </span>
                    <span className="text-slate-700 dark:text-slate-200 font-medium truncate max-w-[160px]">
                      {c.meaning || '—'}
                    </span>
                    <span className="text-[11px] text-slate-400 tabular-nums">
                      · {c.examples?.length || 0} vd · Ôn {c.srsState?.repetitions || 0}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {!matchingCloudVocabFolders &&
              children.map((child) => renderCloudVocabTreeFolder(child, depth + 1))}
          </div>
        )}
      </div>
    );
  };

  const cloudFolderIdSet = cloudSnapshot
    ? new Set(cloudSnapshot.folders.map((f) => f.id))
    : new Set<string>();

  const rootCloudFolders = cloudSnapshot
    ? cloudSnapshot.folders
        .filter((f) => !f.parentId || !cloudFolderIdSet.has(f.parentId))
        .sort((a, b) => a.sortOrder - b.sortOrder)
    : [];

  const cloudVocabFolderIdSet = cloudSnapshot
    ? new Set((cloudSnapshot.vocabFolders || []).map((f) => f.id))
    : new Set<string>();

  const rootCloudVocabFolders = cloudSnapshot
    ? (cloudSnapshot.vocabFolders || [])
        .filter((f) => !f.parentId || !cloudVocabFolderIdSet.has(f.parentId))
        .sort((a, b) => a.sortOrder - b.sortOrder)
    : [];

  const showKanjiSectionInTree =
    moduleFilter !== 'vocab' &&
    (matchingCloudFolders ? matchingCloudFolders.length > 0 : rootCloudFolders.length > 0);
  const showVocabSectionInTree =
    moduleFilter !== 'kanji' &&
    (matchingCloudVocabFolders
      ? matchingCloudVocabFolders.length > 0
      : rootCloudVocabFolders.length > 0);

  return (
    <div
      className="fixed inset-0 z-[60] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-150"
      onClick={closeCloudInspector}
    >
      <div
        className="bg-white dark:bg-[#131c2e] rounded-2xl max-w-4xl w-full max-h-[90vh] border border-slate-200 dark:border-slate-700/80 shadow-2xl flex flex-col overflow-hidden animate-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 sm:px-6 py-4 border-b border-slate-200 dark:border-slate-700/80 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-400 border border-teal-200 dark:border-teal-800/70 flex items-center justify-center shrink-0">
              <Cloud className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 truncate">
                Kiểm tra dữ liệu trên Cloud
              </h3>
              <div className="text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-x-2 gap-y-0.5 tabular-nums">
                <span>
                  Phiên bản Cloud:{' '}
                  <strong className="text-slate-800 dark:text-slate-100">
                    v{cloudSnapshot?.syncVersion ?? 0}
                  </strong>
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {cloudStats.deckCount} thư mục · {cloudStats.cardCount} Kanji
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {cloudStats.vocabDeckCount} chủ đề · {cloudStats.vocabCardCount} từ vựng
                </span>
                {cloudSnapshot?.syncedAt ? (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>
                      Cập nhật {formatInspectorTime(cloudSnapshot.syncedAt)}
                    </span>
                  </>
                ) : null}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={isLoadingCloudSnapshot}
              onClick={() => refreshCloudSnapshot()}
              className="px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700/80 rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-50 whitespace-nowrap"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${
                  isLoadingCloudSnapshot ? 'animate-spin text-teal-700 dark:text-teal-400' : ''
                }`}
              />
              <span className="hidden sm:inline">Làm mới</span>
            </button>
            <button
              type="button"
              onClick={closeCloudInspector}
              className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
              aria-label="Đóng"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4">
          {isLoadingCloudSnapshot && !cloudSnapshot ? (
            <div className="py-16 flex flex-col items-center justify-center gap-3 text-slate-500 dark:text-slate-400">
              <Loader2 className="w-6 h-6 animate-spin text-teal-700 dark:text-teal-400" />
              <span className="text-xs sm:text-sm">
                Đang tải bản dữ liệu hiện có trên Cloud...
              </span>
            </div>
          ) : cloudSnapshotError ? (
            <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/45 border border-rose-200 dark:border-rose-800/70 text-xs text-rose-800 dark:text-rose-300 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-600 dark:text-rose-400" />
                <span>{cloudSnapshotError}</span>
              </div>
              <button
                type="button"
                onClick={() => refreshCloudSnapshot()}
                className="px-3 py-1.5 bg-white dark:bg-[#131c2e] border border-rose-200 dark:border-rose-800/70 rounded-lg font-semibold hover:bg-rose-100 cursor-pointer shrink-0"
              >
                Thử lại
              </button>
            </div>
          ) : cloudSnapshot && diffReport ? (
            <>
              {/* Diff Summary Banner */}
              {diffReport.isExactMatch ? (
                <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800/70 text-xs text-emerald-900 dark:text-emerald-200 flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
                  <span>
                    <strong>Khớp 100%:</strong> Bộ thẻ Kanji và Từ vựng trên máy và trên
                    Cloud đang giống hệt nhau, không có dữ liệu bị thiếu hay sai lệch.
                  </span>
                </div>
              ) : (
                <div className="p-3.5 rounded-xl bg-amber-50/80 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 text-xs text-amber-950 dark:text-amber-100 space-y-1.5">
                  <div className="font-bold flex items-center gap-2">
                    <GitCompare className="w-4 h-4 text-amber-700 shrink-0" />
                    <span>Phát hiện chênh lệch giữa Máy và Cloud</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-slate-700 dark:text-slate-200 tabular-nums">
                    <span>
                      Chỉ trên Máy:{' '}
                      <strong className="text-sky-800 dark:text-sky-300">
                        {diffReport.folderStats.localOnly} thư mục ·{' '}
                        {diffReport.cardStats.localOnly} Kanji ·{' '}
                        {diffReport.vocabFolderStats.localOnly} chủ đề ·{' '}
                        {diffReport.vocabCardStats.localOnly} từ vựng
                      </strong>
                    </span>
                    <span>
                      Chỉ trên Cloud:{' '}
                      <strong className="text-amber-800 dark:text-amber-300">
                        {diffReport.folderStats.cloudOnly} thư mục ·{' '}
                        {diffReport.cardStats.cloudOnly} Kanji ·{' '}
                        {diffReport.vocabFolderStats.cloudOnly} chủ đề ·{' '}
                        {diffReport.vocabCardStats.cloudOnly} từ vựng
                      </strong>
                    </span>
                    <span>
                      Khác nội dung / SRS:{' '}
                      <strong className="text-violet-800">
                        {diffReport.cardStats.modified} Kanji ·{' '}
                        {diffReport.vocabCardStats.modified} từ vựng
                      </strong>
                    </span>
                  </div>
                </div>
              )}

              {/* Tabs, Module Switcher & Search */}
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <div className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
                    <button
                      type="button"
                      onClick={() => setActiveTab('diff')}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
                        activeTab === 'diff'
                          ? 'bg-white dark:bg-[#131c2e] text-slate-900 dark:text-slate-100 shadow-xs'
                          : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      <GitCompare className="w-3.5 h-3.5" />
                      <span>So sánh Máy vs Cloud</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('cloud_tree')}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
                        activeTab === 'cloud_tree'
                          ? 'bg-white dark:bg-[#131c2e] text-slate-900 dark:text-slate-100 shadow-xs'
                          : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      <Folder className="w-3.5 h-3.5" />
                      <span>
                        Cây Cloud ({cloudStats.deckCount + cloudStats.vocabDeckCount})
                      </span>
                    </button>
                  </div>

                  <div className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
                    {(
                      [
                        { id: 'all', label: 'Tất cả' },
                        { id: 'kanji', label: 'Kanji' },
                        { id: 'vocab', label: 'Từ vựng' },
                      ] as const
                    ).map((mod) => (
                      <button
                        key={mod.id}
                        type="button"
                        onClick={() => setModuleFilter(mod.id)}
                        className={`px-2.5 py-1 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                          moduleFilter === mod.id
                            ? 'bg-white dark:bg-[#131c2e] text-teal-800 dark:text-teal-300 shadow-xs'
                            : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                        }`}
                      >
                        {mod.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="relative flex-1 md:max-w-xs">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Tìm thư mục, Kanji hoặc từ vựng..."
                    className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-900 focus:bg-white dark:focus:bg-slate-900 border border-slate-200 dark:border-slate-700/80 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-700"
                  />
                </div>
              </div>

              {activeTab === 'diff' ? (
                <div className="space-y-4">
                  {/* Diff Filter Bar */}
                  <div className="flex items-center flex-wrap gap-1.5 tabular-nums">
                    {(
                      [
                        {
                          id: 'all',
                          label: `Tất cả (${activeFilterCounts.total})`,
                        },
                        {
                          id: 'local_only',
                          label: `Chỉ trên Máy (${activeFilterCounts.localOnly})`,
                        },
                        {
                          id: 'cloud_only',
                          label: `Chỉ trên Cloud (${activeFilterCounts.cloudOnly})`,
                        },
                        {
                          id: 'modified',
                          label: `Khác biệt (${activeFilterCounts.modified})`,
                        },
                        {
                          id: 'matched',
                          label: `Khớp (${activeFilterCounts.matched})`,
                        },
                      ] as const
                    ).map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setDiffFilter(f.id)}
                        className={`px-2.5 py-1 text-[11px] font-semibold rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
                          diffFilter === f.id
                            ? 'bg-teal-700 text-white border-teal-700'
                            : 'bg-white dark:bg-[#131c2e] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700/80 hover:bg-slate-50 dark:hover:bg-slate-800/70'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>

                  {filteredDiffFolders.length === 0 &&
                  filteredDiffVocabFolders.length === 0 ? (
                    <div className="p-8 text-center border border-slate-200 dark:border-slate-700/80 rounded-xl text-xs text-slate-500 dark:text-slate-400">
                      Không có thư mục hoặc chủ đề nào thuộc bộ lọc hiện tại.
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {filteredDiffFolders.length > 0 && (
                        <div className="space-y-2">
                          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                            <Folder className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
                            <span>Thư mục Kanji ({filteredDiffFolders.length})</span>
                          </div>
                          <div className="space-y-2.5">
                            {filteredDiffFolders.map(renderDiffFolderRow)}
                          </div>
                        </div>
                      )}

                      {filteredDiffVocabFolders.length > 0 && (
                        <div className="space-y-2">
                          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                            <BookMarked className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
                            <span>
                              Chủ đề Từ vựng ({filteredDiffVocabFolders.length})
                            </span>
                          </div>
                          <div className="space-y-2.5">
                            {filteredDiffVocabFolders.map(renderDiffVocabFolderRow)}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-4">
                  {cloudStats.deckCount === 0 && cloudStats.vocabDeckCount === 0 ? (
                    <div className="border border-slate-200 dark:border-slate-700/80 rounded-xl p-10 text-center space-y-1.5">
                      <Cloud className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto" />
                      <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                        Cloud hiện đang trống (0 thư mục / 0 thẻ)
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Khi bạn bấm Đồng bộ Cloud, dữ liệu Kanji và Từ vựng từ máy sẽ
                        được đẩy lên đây để lưu trữ.
                      </p>
                    </div>
                  ) : !showKanjiSectionInTree && !showVocabSectionInTree ? (
                    <div className="border border-slate-200 dark:border-slate-700/80 rounded-xl p-8 text-center text-xs text-slate-500 dark:text-slate-400">
                      Không tìm thấy thư mục, chữ Kanji hoặc từ vựng nào phù hợp.
                    </div>
                  ) : (
                    <>
                      {showKanjiSectionInTree && (
                        <div className="space-y-1.5">
                          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                            <Folder className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
                            <span>Thư mục Kanji ({cloudStats.deckCount})</span>
                          </div>
                          <div className="border border-slate-200 dark:border-slate-700/80 rounded-xl divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden">
                            {matchingCloudFolders
                              ? matchingCloudFolders.map((f) => renderCloudTreeFolder(f, 0))
                              : rootCloudFolders.map((f) => renderCloudTreeFolder(f, 0))}
                          </div>
                        </div>
                      )}

                      {showVocabSectionInTree && (
                        <div className="space-y-1.5">
                          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                            <BookMarked className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
                            <span>
                              Chủ đề Từ vựng ({cloudStats.vocabDeckCount})
                            </span>
                          </div>
                          <div className="border border-slate-200 dark:border-slate-700/80 rounded-xl divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden">
                            {matchingCloudVocabFolders
                              ? matchingCloudVocabFolders.map((f) =>
                                  renderCloudVocabTreeFolder(f, 0)
                                )
                              : rootCloudVocabFolders.map((f) =>
                                  renderCloudVocabTreeFolder(f, 0)
                                )}
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}
            </>
          ) : null}
        </div>

        {/* Footer */}
        <div className="px-5 sm:px-6 py-3.5 border-t border-slate-200 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-900 flex flex-col sm:flex-row sm:items-center justify-between gap-2 shrink-0">
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Chế độ chỉ đọc — việc xem dữ liệu không làm thay đổi bộ thẻ trên máy hay
            trên Cloud.
          </p>
          <button
            type="button"
            onClick={closeCloudInspector}
            className="px-4 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-[#131c2e] hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700/80 rounded-lg transition-colors cursor-pointer self-end sm:self-auto"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
};
