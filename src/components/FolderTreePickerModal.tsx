import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  ChevronDown,
  ChevronRight,
  Folder,
  FolderInput,
  FolderOpen,
  Home,
  Search,
  X,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';

export interface FolderTreePickerOption {
  id: string;
  name: string;
  parentId: string | null;
  sortOrder: number;
  createdAt?: number;
  itemCount?: number;
}

interface FolderTreePickerModalProps {
  isOpen: boolean;
  title: string;
  description?: string;
  folders: FolderTreePickerOption[];
  allowRoot?: boolean;
  rootLabel?: string;
  initialSelectedId?: string;
  disabledIds?: Record<string, string>;
  headerPreview?: React.ReactNode;
  headerIcon?: React.ReactNode;
  rootIcon?: React.ReactNode;
  countLabelFormatter?: (count: number) => string;
  zIndexClass?: string;
  autoExpandSelected?: boolean;
  confirmLabel: string;
  searchPlaceholder?: string;
  emptyText?: string;
  noMatchText?: string;
  error?: string | null;
  onClearError?: () => void;
  onConfirm: (targetFolderId: string | null) => void;
  onClose: () => void;
}

interface TreeNode {
  folder: FolderTreePickerOption;
  children: TreeNode[];
  pathNames: string[];
}

function normalizeText(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

const DEPTH_SPACER_CAP = 6;

export const FolderTreePickerModal: React.FC<FolderTreePickerModalProps> = ({
  isOpen,
  title,
  description,
  folders,
  allowRoot = false,
  rootLabel,
  initialSelectedId,
  disabledIds = {},
  headerPreview,
  headerIcon,
  rootIcon,
  countLabelFormatter,
  zIndexClass = 'z-50',
  autoExpandSelected = false,
  confirmLabel,
  searchPlaceholder,
  emptyText,
  noMatchText,
  error,
  onClearError,
  onConfirm,
  onClose,
}) => {
  const { t } = useTranslation(['srs', 'common']);
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const [selectedId, setSelectedId] = useState<string>('');
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (isOpen && !wasOpenRef.current) {
      setSearchQuery('');
      const nextExpanded: Record<string, boolean> = {};
      if (autoExpandSelected && initialSelectedId && initialSelectedId !== '__ROOT__') {
        const byId = new Map(folders.map((f) => [f.id, f]));
        let cursor = byId.get(initialSelectedId);
        const visited = new Set<string>();
        while (cursor?.parentId && !visited.has(cursor.parentId)) {
          visited.add(cursor.parentId);
          nextExpanded[cursor.parentId] = true;
          cursor = byId.get(cursor.parentId);
        }
      }
      setExpandedIds(nextExpanded);
      setSelectedId(initialSelectedId ?? (allowRoot ? '__ROOT__' : ''));
      const timer = window.setTimeout(() => {
        searchInputRef.current?.focus();
      }, 40);
      wasOpenRef.current = true;
      return () => window.clearTimeout(timer);
    }
    if (!isOpen) {
      wasOpenRef.current = false;
    }
  }, [isOpen, initialSelectedId, allowRoot, autoExpandSelected, folders]);

  const { rootNodes, flatByPath } = useMemo(() => {
    const idSet = new Set(folders.map((f) => f.id));
    const childrenMap = new Map<string | null, FolderTreePickerOption[]>();

    for (const f of folders) {
      const normalizedParent = f.parentId && idSet.has(f.parentId) ? f.parentId : null;
      const list = childrenMap.get(normalizedParent) || [];
      list.push(f);
      childrenMap.set(normalizedParent, list);
    }

    for (const list of childrenMap.values()) {
      list.sort(
        (a, b) =>
          (a.sortOrder ?? 0) - (b.sortOrder ?? 0) ||
          (a.createdAt ?? 0) - (b.createdAt ?? 0) ||
          a.name.localeCompare(b.name)
      );
    }

    const flatList: TreeNode[] = [];
    const buildNodes = (parentId: string | null, ancestorNames: string[]): TreeNode[] => {
      const list = childrenMap.get(parentId) || [];
      return list.map((folder) => {
        const pathNames = [...ancestorNames, folder.name];
        const node: TreeNode = {
          folder,
          children: [],
          pathNames,
        };
        flatList.push(node);
        node.children = buildNodes(folder.id, pathNames);
        return node;
      });
    };

    const roots = buildNodes(null, []);
    return { rootNodes: roots, flatByPath: flatList };
  }, [folders]);

  const normalizedQuery = normalizeText(searchQuery);
  const isSearching = normalizedQuery.length > 0;

  const searchMatches = useMemo(() => {
    if (!isSearching) return [];
    return flatByPath.filter((node) => {
      const pathText = node.pathNames.join(' ');
      return (
        normalizeText(node.folder.name).includes(normalizedQuery) ||
        normalizeText(pathText).includes(normalizedQuery)
      );
    });
  }, [flatByPath, isSearching, normalizedQuery]);

  const hasAnySelectableFolder = useMemo(() => {
    if (allowRoot) return true;
    return folders.some((f) => !disabledIds[f.id]);
  }, [allowRoot, folders, disabledIds]);

  const isSelectionValid = useMemo(() => {
    if (allowRoot && selectedId === '__ROOT__') return true;
    if (!selectedId) return false;
    return folders.some((f) => f.id === selectedId) && !disabledIds[selectedId];
  }, [allowRoot, selectedId, folders, disabledIds]);

  const handleSelect = (id: string) => {
    if (id !== '__ROOT__' && disabledIds[id]) return;
    setSelectedId(id);
    onClearError?.();
  };

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleConfirm = () => {
    if (!isSelectionValid) return;
    onConfirm(selectedId === '__ROOT__' ? null : selectedId);
  };

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const effectiveSearchPlaceholder =
    searchPlaceholder || t('srs:deckModals.moveFolder.searchPlaceholder');
  const effectiveRootLabel = rootLabel || t('srs:deckModals.moveFolder.rootOption');
  const effectiveEmptyText = emptyText || t('srs:moveModal.noOtherFolders');

  const renderRadioIndicator = (checked: boolean, disabled?: boolean) => (
    <span
      className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 transition-colors ${
        disabled
          ? 'border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800/60'
          : checked
          ? 'border-teal-700 dark:border-teal-500 bg-teal-700 dark:bg-teal-500'
          : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900'
      }`}
      aria-hidden="true"
    >
      {checked && !disabled && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
    </span>
  );

  const renderTreeNodes = (nodes: TreeNode[], depth = 0): React.ReactNode =>
    nodes.map((node) => {
      const { folder, children } = node;
      const hasChildren = children.length > 0;
      const isExpanded = Boolean(expandedIds[folder.id]);
      const disabledReason = disabledIds[folder.id];
      const isDisabled = Boolean(disabledReason);
      const isSelected = selectedId === folder.id && !isDisabled;

      return (
        <div key={folder.id}>
          <div
            role="treeitem"
            aria-expanded={hasChildren ? isExpanded : undefined}
            aria-selected={isSelected}
            aria-disabled={isDisabled}
            onClick={() => {
              if (!isDisabled) {
                handleSelect(folder.id);
              } else if (hasChildren) {
                toggleExpand(folder.id);
              }
            }}
            onDoubleClick={() => {
              if (hasChildren) {
                toggleExpand(folder.id);
              }
              if (!isDisabled) {
                handleSelect(folder.id);
              }
            }}
            className={`group flex items-center justify-between gap-2 px-3 py-2.5 min-h-[42px] select-none transition-colors ${
              isDisabled
                ? 'bg-slate-50/60 dark:bg-slate-900/60 text-slate-400 dark:text-slate-500 cursor-not-allowed'
                : isSelected
                ? 'bg-teal-50/85 dark:bg-teal-950/60 text-teal-950 dark:text-teal-100 cursor-pointer'
                : 'hover:bg-slate-50 dark:hover:bg-slate-800/70 text-slate-800 dark:text-slate-100 cursor-pointer'
            }`}
          >
            <div className="flex items-center gap-1.5 min-w-0 flex-1">
              {depth > 0 && (
                <div className="flex items-stretch self-stretch shrink-0" aria-hidden="true">
                  {Array.from({ length: Math.min(depth, DEPTH_SPACER_CAP) }).map((_, idx) => (
                    <span
                      key={idx}
                      className="w-4 shrink-0 ml-2 border-l border-slate-200 dark:border-slate-700/70"
                    />
                  ))}
                </div>
              )}

              {hasChildren ? (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleExpand(folder.id);
                  }}
                  onDoubleClick={(e) => e.stopPropagation()}
                  className="w-6 h-6 rounded-md flex items-center justify-center text-slate-500 dark:text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-700 hover:text-slate-900 dark:hover:text-slate-100 transition-colors shrink-0 cursor-pointer"
                  aria-label={isExpanded ? t('srs:decks.collapse') : t('srs:decks.expand')}
                >
                  {isExpanded ? (
                    <ChevronDown className="w-3.5 h-3.5" />
                  ) : (
                    <ChevronRight className="w-3.5 h-3.5" />
                  )}
                </button>
              ) : (
                <span className="w-6 h-6 shrink-0" aria-hidden="true" />
              )}

              {renderRadioIndicator(isSelected, isDisabled)}

              {isExpanded && hasChildren ? (
                <FolderOpen
                  className={`w-4 h-4 shrink-0 ml-1 ${
                    isDisabled
                      ? 'text-slate-300 dark:text-slate-600'
                      : 'text-teal-700 dark:text-teal-400'
                  }`}
                />
              ) : (
                <Folder
                  className={`w-4 h-4 shrink-0 ml-1 ${
                    isDisabled
                      ? 'text-slate-300 dark:text-slate-600'
                      : 'text-teal-700/80 dark:text-teal-400'
                  }`}
                />
              )}

              <span className="truncate font-medium ml-0.5">{folder.name}</span>
            </div>

            <div className="flex items-center gap-2 shrink-0 text-[11px] tabular-nums">
              {disabledReason ? (
                <span className="text-slate-400 dark:text-slate-500">{disabledReason}</span>
              ) : (
                <>
                  {hasChildren && (
                    <span className="text-slate-400 dark:text-slate-500">
                      {t('srs:deckModals.moveFolder.childCount', { count: children.length })}
                    </span>
                  )}
                  {typeof folder.itemCount === 'number' && folder.itemCount > 0 && (
                    <>
                      {hasChildren && (
                        <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">
                          ·
                        </span>
                      )}
                      <span className="text-slate-400 dark:text-slate-500">
                        {countLabelFormatter
                          ? countLabelFormatter(folder.itemCount)
                          : t('srs:deckModals.moveFolder.cardCountShort', { count: folder.itemCount })}
                      </span>
                    </>
                  )}
                </>
              )}
            </div>
          </div>

          {hasChildren && isExpanded && (
            <div className="divide-y divide-slate-100 dark:divide-slate-800 border-t border-slate-100 dark:border-slate-800">
              {renderTreeNodes(children, depth + 1)}
            </div>
          )}
        </div>
      );
    });

  return (
    <div
      className={`fixed inset-0 ${zIndexClass} bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150`}
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="bg-white dark:bg-[#131c2e] rounded-2xl max-w-md w-full p-5 sm:p-6 border border-slate-200 dark:border-slate-700/80 shadow-2xl space-y-4 animate-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => {
          if (
            e.key === 'Enter' &&
            (e.target as HTMLElement)?.tagName !== 'BUTTON' &&
            isSelectionValid
          ) {
            e.preventDefault();
            handleConfirm();
          }
        }}
      >
        <div className="flex items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2 min-w-0">
            {headerIcon || <FolderInput className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0" />}
            <span className="truncate">{title}</span>
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('common:close')}
            className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {headerPreview}

        <div className="space-y-2.5 text-xs">
          {description && (
            <p className="text-slate-600 dark:text-slate-300 leading-relaxed">{description}</p>
          )}

          {/* Quick search input */}
          {(folders.length > 0 || allowRoot) && hasAnySelectableFolder && (
            <div className="relative flex items-center">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 pointer-events-none" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={effectiveSearchPlaceholder}
                className="w-full pl-8 pr-8 py-2 text-xs bg-slate-50 dark:bg-slate-900 focus:bg-white dark:focus:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 border border-slate-200 dark:border-slate-700/80 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-600"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    searchInputRef.current?.focus();
                  }}
                  aria-label={t('common:clear')}
                  className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 absolute right-2 rounded-md cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          )}

          {!hasAnySelectableFolder ? (
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 text-center text-slate-500 dark:text-slate-400">
              {effectiveEmptyText}
            </div>
          ) : (
            <div
              role="tree"
              className="max-h-72 overflow-y-auto border border-slate-200 dark:border-slate-700/80 rounded-xl divide-y divide-slate-100 dark:divide-slate-800 bg-white dark:bg-[#131c2e]"
            >
              {isSearching ? (
                <>
                  {allowRoot &&
                    normalizeText(effectiveRootLabel).includes(normalizedQuery) && (
                      <div
                        role="treeitem"
                        aria-selected={selectedId === '__ROOT__'}
                        onClick={() => handleSelect('__ROOT__')}
                        className={`flex items-center justify-between gap-2 px-3 py-2.5 min-h-[42px] cursor-pointer transition-colors ${
                          selectedId === '__ROOT__'
                            ? 'bg-teal-50/85 dark:bg-teal-950/60 text-teal-950 dark:text-teal-100'
                            : 'hover:bg-slate-50 dark:hover:bg-slate-800/70 text-slate-800 dark:text-slate-100'
                        }`}
                      >
                        <span className="flex items-center gap-2 min-w-0">
                          {renderRadioIndicator(selectedId === '__ROOT__')}
                          {rootIcon || <Home className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0" />}
                          <span className="font-semibold truncate">{effectiveRootLabel}</span>
                        </span>
                      </div>
                    )}

                  {searchMatches.length > 0 ? (
                    searchMatches.map((node) => {
                      const { folder, pathNames } = node;
                      const disabledReason = disabledIds[folder.id];
                      const isDisabled = Boolean(disabledReason);
                      const isSelected = selectedId === folder.id && !isDisabled;
                      const parentPath =
                        pathNames.length > 1 ? pathNames.slice(0, -1).join(' › ') : '';

                      return (
                        <div
                          key={folder.id}
                          role="treeitem"
                          aria-selected={isSelected}
                          aria-disabled={isDisabled}
                          onClick={() => !isDisabled && handleSelect(folder.id)}
                          className={`flex items-center justify-between gap-2 px-3 py-2.5 min-h-[42px] select-none transition-colors ${
                            isDisabled
                              ? 'bg-slate-50/60 dark:bg-slate-900/60 text-slate-400 dark:text-slate-500 cursor-not-allowed'
                              : isSelected
                              ? 'bg-teal-50/85 dark:bg-teal-950/60 text-teal-950 dark:text-teal-100 cursor-pointer'
                              : 'hover:bg-slate-50 dark:hover:bg-slate-800/70 text-slate-800 dark:text-slate-100 cursor-pointer'
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0 flex-1">
                            {renderRadioIndicator(isSelected, isDisabled)}
                            <Folder
                              className={`w-4 h-4 shrink-0 ${
                                isDisabled
                                  ? 'text-slate-300 dark:text-slate-600'
                                  : 'text-teal-700/80 dark:text-teal-400'
                              }`}
                            />
                            <div className="min-w-0 flex-1">
                              <div className="truncate font-medium">{folder.name}</div>
                              {parentPath && (
                                <div className="text-[11px] text-slate-400 dark:text-slate-500 truncate">
                                  {parentPath}
                                </div>
                              )}
                            </div>
                          </div>

                          <div className="shrink-0 text-[11px] tabular-nums text-slate-400 dark:text-slate-500">
                            {disabledReason
                              ? disabledReason
                              : typeof folder.itemCount === 'number' && folder.itemCount > 0
                              ? countLabelFormatter
                                ? countLabelFormatter(folder.itemCount)
                                : t('srs:deckModals.moveFolder.cardCountShort', {
                                    count: folder.itemCount,
                                  })
                              : null}
                          </div>
                        </div>
                      );
                    })
                  ) : !(
                      allowRoot && normalizeText(effectiveRootLabel).includes(normalizedQuery)
                    ) ? (
                    <div className="py-8 px-4 text-center text-slate-500 dark:text-slate-400">
                      {noMatchText ||
                        t('srs:deckModals.moveFolder.noMatch', { query: searchQuery.trim() })}
                    </div>
                  ) : null}
                </>
              ) : (
                <>
                  {allowRoot && (
                    <div
                      role="treeitem"
                      aria-selected={selectedId === '__ROOT__'}
                      onClick={() => handleSelect('__ROOT__')}
                      className={`flex items-center justify-between gap-2 px-3 py-2.5 min-h-[42px] select-none cursor-pointer transition-colors ${
                        selectedId === '__ROOT__'
                          ? 'bg-teal-50/85 dark:bg-teal-950/60 text-teal-950 dark:text-teal-100'
                          : 'hover:bg-slate-50 dark:hover:bg-slate-800/70 text-slate-800 dark:text-slate-100'
                      }`}
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <span className="w-6 h-6 shrink-0 flex items-center justify-center">
                          {rootIcon || <Home className="w-4 h-4 text-teal-700 dark:text-teal-400" />}
                        </span>
                        {renderRadioIndicator(selectedId === '__ROOT__')}
                        <span className="font-semibold truncate ml-1">{effectiveRootLabel}</span>
                      </span>
                    </div>
                  )}

                  {rootNodes.length > 0 ? (
                    renderTreeNodes(rootNodes, 0)
                  ) : (
                    <div className="py-6 px-4 text-center text-slate-500 dark:text-slate-400">
                      {effectiveEmptyText}
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {hasAnySelectableFolder && rootNodes.length > 0 && !isSearching && (
            <p className="text-[11px] text-slate-400 dark:text-slate-500">
              {t('srs:deckModals.moveFolder.treeHint')}
            </p>
          )}

          {error && (
            <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/45 border border-rose-200 dark:border-rose-800/70 text-rose-700 dark:text-rose-400 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}
        </div>

        <div className="flex justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl cursor-pointer whitespace-nowrap"
          >
            {t('common:cancel')}
          </button>
          <button
            type="button"
            disabled={!hasAnySelectableFolder || !isSelectionValid}
            onClick={handleConfirm}
            className="px-4 py-2 text-xs font-bold text-white bg-teal-700 hover:bg-teal-800 disabled:bg-slate-200 dark:disabled:bg-slate-800 disabled:text-slate-400 dark:disabled:text-slate-600 rounded-xl flex items-center gap-1.5 cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
          >
            <Check className="w-3.5 h-3.5" />
            <span>{confirmLabel}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
