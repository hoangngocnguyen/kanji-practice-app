import React, { useEffect, useMemo, useState } from 'react';
import {
  FolderPlus,
  Folder,
  X,
  Check,
  AlertCircle,
  Plus,
  Layers3,
  ExternalLink,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Trans, useTranslation } from 'react-i18next';
import { KanjiDetail } from '../types/kanji';
import { CardStudyMode } from '../types/deck';
import { useDecks } from '../context/DeckContext';
import { useLocale } from '../context/LocaleContext';
import { CardStudyModeSelector } from './CardStudyModeSelector';

interface AddKanjiToDeckModalProps {
  isOpen: boolean;
  entries: KanjiDetail[];
  suggestedDeckName?: string;
  onClose: () => void;
  onSuccess?: (result: {
    addedCount: number;
    skippedCount: number;
    folderId: string;
    folderName: string;
  }) => void;
}

export const AddKanjiToDeckModal: React.FC<AddKanjiToDeckModalProps> = ({
  isOpen,
  entries,
  suggestedDeckName: suggestedDeckNameProp,
  onClose,
  onSuccess,
}) => {
  const { t } = useTranslation(['srs', 'common']);
  const { showHanViet, toLocalePath } = useLocale();
  const navigate = useNavigate();
  const { folders, items, createFolder, addCatalogKanjiToFolder } = useDecks();

  const suggestedDeckName = suggestedDeckNameProp ?? t('addKanjiModal.suggestedDeckDefault');

  const [mode, setMode] = useState<'existing' | 'new'>('existing');
  const [selectedFolderId, setSelectedFolderId] = useState<string>('');
  const [newFolderName, setNewFolderName] = useState<string>(suggestedDeckName);
  const [newParentId, setNewParentId] = useState<string | null>(null);
  const [newDescription, setNewDescription] = useState<string>('');
  const [cardMode, setCardMode] = useState<CardStudyMode>('one-way');
  const [error, setError] = useState<string | null>(null);
  const [completedInfo, setCompletedInfo] = useState<{
    addedCount: number;
    skippedCount: number;
    folderId: string;
    folderName: string;
  } | null>(null);

  const selectedCharsSet = useMemo(
    () => new Set(entries.map((e) => e.kanji)),
    [entries]
  );

  // Build hierarchical folder tree options with current card & overlap counts
  const folderOptions = useMemo(() => {
    const folderIdSet = new Set(folders.map((f) => f.id));

    const itemsByFolder = new Map<string, Set<string>>();
    for (const it of items) {
      let set = itemsByFolder.get(it.folderId);
      if (!set) {
        set = new Set<string>();
        itemsByFolder.set(it.folderId, set);
      }
      set.add(it.kanji);
    }

    const walk = (
      parentId: string | null,
      depth = 0
    ): Array<{
      id: string;
      name: string;
      depth: number;
      totalCount: number;
      alreadyHasCount: number;
    }> => {
      const children = folders
        .filter((f) =>
          parentId === null
            ? !f.parentId || !folderIdSet.has(f.parentId)
            : f.parentId === parentId
        )
        .sort((a, b) => a.sortOrder - b.sortOrder);

      const list: Array<{
        id: string;
        name: string;
        depth: number;
        totalCount: number;
        alreadyHasCount: number;
      }> = [];

      for (const child of children) {
        const set = itemsByFolder.get(child.id);
        let overlap = 0;
        if (set) {
          selectedCharsSet.forEach((ch) => {
            if (set.has(ch)) overlap += 1;
          });
        }
        list.push({
          id: child.id,
          name: child.name,
          depth,
          totalCount: set ? set.size : 0,
          alreadyHasCount: overlap,
        });
        list.push(...walk(child.id, depth + 1));
      }
      return list;
    };

    return walk(null, 0);
  }, [folders, items, selectedCharsSet]);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    setCompletedInfo(null);
    setNewFolderName(suggestedDeckName);
    setNewDescription('');
    setNewParentId(null);
    if (folderOptions.length > 0) {
      setMode('existing');
      setSelectedFolderId((prev) =>
        folderOptions.some((o) => o.id === prev) ? prev : folderOptions[0].id
      );
    } else {
      setMode('new');
      setSelectedFolderId('');
    }
  }, [isOpen, suggestedDeckName, folderOptions.length]);

  if (!isOpen || entries.length === 0) return null;

  const handleConfirm = () => {
    setError(null);

    if (mode === 'existing') {
      if (!selectedFolderId) {
        setError(t('addKanjiModal.selectTargetError'));
        return;
      }
      const target = folders.find((f) => f.id === selectedFolderId);
      const res = addCatalogKanjiToFolder(selectedFolderId, entries, cardMode);
      const result = {
        ...res,
        folderId: selectedFolderId,
        folderName: target?.name || t('addKanjiModal.folderFallback'),
      };
      setCompletedInfo(result);
      onSuccess?.(result);
      return;
    }

    // Create new folder then populate it
    const trimmed = newFolderName.trim();
    if (!trimmed) {
      setError(t('addKanjiModal.emptyNameError'));
      return;
    }

    const createRes = createFolder(trimmed, newParentId, newDescription);
    if (!createRes.ok || !createRes.folder) {
      setError(createRes.error || t('addKanjiModal.createError'));
      return;
    }

    const addRes = addCatalogKanjiToFolder(createRes.folder.id, entries, cardMode);
    const result = {
      ...addRes,
      folderId: createRes.folder.id,
      folderName: createRes.folder.name,
    };
    setCompletedInfo(result);
    onSuccess?.(result);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-[#131c2e] rounded-2xl max-w-lg w-full p-5 sm:p-6 border border-slate-200 dark:border-slate-700/80 shadow-2xl space-y-4 animate-in zoom-in-95 duration-150 max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3 shrink-0">
          <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <FolderPlus className="w-4 h-4 text-teal-700 dark:text-teal-400" />
            <span>{t('addKanjiModal.title', { count: entries.length })}</span>
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg cursor-pointer"
            aria-label={t('common:close')}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Selected Preview */}
        <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700/80 flex flex-wrap gap-1.5 shrink-0">
          {entries.slice(0, 14).map((entry) => (
            <span
              key={entry.kanji}
              className="w-8 h-8 rounded-lg bg-white dark:bg-[#131c2e] border border-slate-200 dark:border-slate-700/80 flex items-center justify-center font-kanji text-base font-bold text-slate-900 dark:text-slate-100"
              title={`${entry.kanji}${showHanViet && entry.hanViet ? ` · ${entry.hanViet}` : ''}`}
            >
              {entry.kanji}
            </span>
          ))}
          {entries.length > 14 && (
            <span className="px-2.5 h-8 rounded-lg bg-slate-200/80 dark:bg-slate-700 flex items-center justify-center text-xs font-semibold text-slate-700 dark:text-slate-200 tabular-nums">
              +{entries.length - 14}
            </span>
          )}
        </div>

        {completedInfo ? (
          <div className="py-4 space-y-4">
            <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800/70 text-emerald-950 dark:text-emerald-100 space-y-1.5">
              <div className="flex items-center gap-2 font-bold text-sm text-emerald-800 dark:text-emerald-300">
                <Check className="w-4 h-4 shrink-0" />
                <span>{t('addKanjiModal.savedTitle', { name: completedInfo.folderName })}</span>
              </div>
              <p className="text-xs text-emerald-800/90 dark:text-emerald-300 tabular-nums">
                {completedInfo.skippedCount > 0 ? (
                  <Trans
                    i18nKey="addKanjiModal.savedDesc"
                    ns="srs"
                    values={{ added: completedInfo.addedCount, skippedCount: completedInfo.skippedCount }}
                    components={{ bold: <strong />, skipped: <span /> }}
                  />
                ) : (
                  <Trans
                    i18nKey="addKanjiModal.savedDescNoSkip"
                    ns="srs"
                    values={{ added: completedInfo.addedCount }}
                    components={{ bold: <strong /> }}
                  />
                )}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-3.5 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl cursor-pointer"
              >
                {t('addKanjiModal.continueLevel')}
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  navigate(toLocalePath(`/decks/${completedInfo.folderId}`));
                }}
                className="px-4 py-2 text-xs font-bold text-white bg-teal-700 hover:bg-teal-800 rounded-xl flex items-center gap-1.5 cursor-pointer"
              >
                <span>{t('addKanjiModal.openDeckNow')}</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Mode Switcher */}
            <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700/80 text-xs font-semibold shrink-0">
              <button
                type="button"
                onClick={() => {
                  setMode('existing');
                  setError(null);
                }}
                className={`py-2 px-3 rounded-lg flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  mode === 'existing'
                    ? 'bg-white dark:bg-[#131c2e] text-teal-900 dark:text-teal-200 shadow-xs font-bold'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Layers3 className="w-3.5 h-3.5" />
                <span>{t('addKanjiModal.tabExisting')}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('new');
                  setError(null);
                }}
                className={`py-2 px-3 rounded-lg flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  mode === 'new'
                    ? 'bg-white dark:bg-[#131c2e] text-teal-900 dark:text-teal-200 shadow-xs font-bold'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{t('addKanjiModal.tabNew')}</span>
              </button>
            </div>

            <div className="flex-1 overflow-y-auto min-h-0 space-y-3 text-xs">
              <div className="pb-2.5 border-b border-slate-100 dark:border-slate-800">
                <CardStudyModeSelector
                  compact
                  value={cardMode}
                  onChange={setCardMode}
                  label={t('addKanjiModal.cardModeLabel')}
                />
              </div>

              {mode === 'existing' ? (
                folderOptions.length === 0 ? (
                  <div className="p-5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 text-center space-y-2 text-slate-600 dark:text-slate-300">
                    <p>{t('addKanjiModal.noExistingDecks')}</p>
                  </div>
                ) : (
                  <div className="max-h-60 overflow-y-auto border border-slate-200 dark:border-slate-700/80 rounded-xl divide-y divide-slate-100 dark:divide-slate-800">
                    {folderOptions.map((opt) => (
                      <label
                        key={opt.id}
                        className={`flex items-center justify-between gap-2 px-3 py-2.5 cursor-pointer transition-colors ${
                          selectedFolderId === opt.id
                            ? 'bg-teal-50/75 dark:bg-teal-950/60 text-teal-950 dark:text-teal-100'
                            : 'hover:bg-slate-50 dark:hover:bg-slate-800/70 text-slate-800 dark:text-slate-100'
                        }`}
                        style={{ paddingLeft: `${opt.depth * 16 + 12}px` }}
                      >
                        <span className="flex items-center gap-2 min-w-0">
                          <input
                            type="radio"
                            name="add-kanji-target-folder"
                            checked={selectedFolderId === opt.id}
                            onChange={() => {
                              setSelectedFolderId(opt.id);
                              setError(null);
                            }}
                            className="text-teal-700 dark:text-teal-400 focus:ring-teal-600 shrink-0"
                          />
                          <Folder className="w-3.5 h-3.5 text-teal-700/75 dark:text-teal-400 shrink-0" />
                          <span className="truncate font-medium">{opt.name}</span>
                        </span>
                        <span className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
                          {t('addKanjiModal.cardCount', { count: opt.totalCount })}
                          {opt.alreadyHasCount > 0 && (
                            <span className="text-amber-700 dark:text-amber-300 font-medium">
                              {t('addKanjiModal.alreadyHasCount', { count: opt.alreadyHasCount })}
                            </span>
                          )}
                        </span>
                      </label>
                    ))}
                  </div>
                )
              ) : (
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                      {t('addKanjiModal.newFolderLabel')} <span className="text-rose-600 dark:text-rose-400">*</span>
                    </label>
                    <input
                      type="text"
                      value={newFolderName}
                      onChange={(e) => {
                        setNewFolderName(e.target.value);
                        setError(null);
                      }}
                      placeholder={t('addKanjiModal.newFolderPlaceholder')}
                      className="w-full px-3 py-2 text-xs sm:text-sm bg-slate-50 dark:bg-slate-900 focus:bg-white dark:focus:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700/80 focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-700"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                      {t('addKanjiModal.parentFolderLabel')}
                    </label>
                    <select
                      value={newParentId || ''}
                      onChange={(e) => setNewParentId(e.target.value || null)}
                      className="w-full px-3 py-2 text-xs sm:text-sm bg-slate-50 dark:bg-slate-900 focus:bg-white dark:focus:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700/80 focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-700"
                    >
                      <option value="">{t('addKanjiModal.rootOption')}</option>
                      {folderOptions.map((opt) => (
                        <option key={opt.id} value={opt.id}>
                          {'— '.repeat(opt.depth)}
                          {opt.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                      {t('addKanjiModal.descLabel')}
                    </label>
                    <input
                      type="text"
                      value={newDescription}
                      onChange={(e) => setNewDescription(e.target.value)}
                      placeholder={t('addKanjiModal.descPlaceholder')}
                      className="w-full px-3 py-2 text-xs sm:text-sm bg-slate-50 dark:bg-slate-900 focus:bg-white dark:focus:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700/80 focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-700"
                    />
                  </div>
                </div>
              )}

              {error && (
                <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/45 border border-rose-200 dark:border-rose-800/70 text-rose-700 dark:text-rose-400 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}
            </div>

            {/* Footer Buttons */}
            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 shrink-0">
              <button
                type="button"
                onClick={onClose}
                className="px-3.5 py-2 min-h-[38px] text-xs font-semibold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl cursor-pointer whitespace-nowrap"
              >
                {t('common:cancel')}
              </button>
              <button
                type="button"
                onClick={handleConfirm}
                disabled={mode === 'existing' && !selectedFolderId}
                className="px-4 py-2 min-h-[38px] text-xs font-bold text-white bg-teal-700 hover:bg-teal-800 disabled:bg-slate-200 dark:disabled:bg-slate-800 disabled:text-slate-400 dark:disabled:text-slate-500 rounded-xl flex items-center gap-1.5 cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
              >
                <Check className="w-3.5 h-3.5" />
                <span>
                  {mode === 'new'
                    ? t('addKanjiModal.createAndSave', { count: entries.length })
                    : t('addKanjiModal.saveHere', { count: entries.length })}
                </span>
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
