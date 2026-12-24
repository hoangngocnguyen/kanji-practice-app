import React, { useEffect, useMemo, useState } from 'react';
import { Trans, useTranslation } from 'react-i18next';
import {
  AlertTriangle,
  BookMarked,
  Check,
  Cloud,
  Download,
  Eye,
  Folder,
  GitMerge,
  Laptop,
  Loader2,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useDecks } from '../../context/DeckContext';
import { useVocab } from '../../context/VocabContext';
import { computeSyncDiff } from '../../services/syncService';
import { formatUserError } from '../../utils/errorFormatter';

function formatSyncTime(
  ts: number | null | undefined,
  lang: string,
  neverLabel: string
): string {
  if (!ts) return neverLabel;
  return new Date(ts).toLocaleString(lang === 'en' ? 'en-US' : 'vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

export const SyncConflictModal: React.FC = () => {
  const { t, i18n } = useTranslation(['auth', 'common']);
  const {
    folders,
    items,
    syncConflict,
    isSyncing,
    cloudSnapshot,
    isLoadingCloudSnapshot,
    openCloudInspector,
    resolveSelectiveCollisions,
    resolveConflictUnionMerge,
    resolveConflictPush,
    resolveConflictPull,
    dismissConflict,
  } = useDecks();

  const { folders: vocabFolders, cards: vocabCards } = useVocab();

  const [pendingAction, setPendingAction] = useState<
    'selective' | 'merge' | 'push' | 'pull' | null
  >(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [resolutions, setResolutions] = useState<Record<string, 'keep' | 'delete'>>({});

  const collisions = syncConflict?.collisions || [];
  const hasSelectiveCollisions = collisions.length > 0;

  useEffect(() => {
    if (!syncConflict) {
      setPendingAction(null);
      setActionError(null);
      setResolutions({});
      return;
    }
    if (syncConflict.collisions?.length) {
      const defaults: Record<string, 'keep' | 'delete'> = {};
      syncConflict.collisions.forEach((c) => {
        defaults[c.key] = 'keep';
      });
      setResolutions(defaults);
    }
  }, [syncConflict]);

  const quickDiff = useMemo(() => {
    if (!syncConflict || !cloudSnapshot || hasSelectiveCollisions) return null;
    return computeSyncDiff(
      folders,
      items,
      cloudSnapshot.folders,
      cloudSnapshot.items,
      vocabFolders,
      vocabCards,
      cloudSnapshot.vocabFolders || [],
      cloudSnapshot.vocabCards || []
    );
  }, [
    syncConflict,
    cloudSnapshot,
    folders,
    items,
    vocabFolders,
    vocabCards,
    hasSelectiveCollisions,
  ]);

  useEffect(() => {
    if (!syncConflict) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSyncing) dismissConflict();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [syncConflict, isSyncing, dismissConflict]);

  if (!syncConflict) return null;

  const { reason, localSummary, serverSummary, pendingMergeDraft } = syncConflict;

  const handleApplySelective = async () => {
    setActionError(null);
    setPendingAction('selective');
    try {
      await resolveSelectiveCollisions(resolutions);
    } catch (err: any) {
      setActionError(
        formatUserError(err?.message, t('conflict.mergeError'))
      );
    } finally {
      setPendingAction(null);
    }
  };

  const handleUnionMerge = async () => {
    setActionError(null);
    setPendingAction('merge');
    try {
      await resolveConflictUnionMerge();
    } catch (err: any) {
      setActionError(
        formatUserError(err?.message, t('conflict.merge2DeviceError'))
      );
    } finally {
      setPendingAction(null);
    }
  };

  const handleUploadLocal = async () => {
    setActionError(null);
    setPendingAction('push');
    try {
      await resolveConflictPush();
    } catch (err: any) {
      setActionError(
        formatUserError(err?.message, t('conflict.pushError'))
      );
    } finally {
      setPendingAction(null);
    }
  };

  const handleDownloadCloud = async () => {
    setActionError(null);
    setPendingAction('pull');
    try {
      await resolveConflictPull();
    } catch (err: any) {
      setActionError(
        formatUserError(err?.message, t('conflict.pullError'))
      );
    } finally {
      setPendingAction(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[68] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150"
      onClick={() => !isSyncing && dismissConflict()}
    >
      <div
        className="bg-white dark:bg-[#131c2e] rounded-2xl max-w-2xl w-full max-h-[90vh] border border-slate-200 dark:border-slate-700/80 shadow-2xl flex flex-col overflow-hidden animate-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-slate-100 dark:border-slate-800 bg-amber-50/70 dark:bg-amber-950/40 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-amber-100 dark:bg-amber-900/45 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800/70 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100 truncate">
                {hasSelectiveCollisions
                  ? t('conflict.titleSelective', { count: collisions.length })
                  : t('conflict.titleMismatch')}
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                {hasSelectiveCollisions
                  ? t('conflict.subtitleSelective')
                  : t('conflict.subtitleMismatch')}
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={isSyncing}
            onClick={dismissConflict}
            className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-700 rounded-lg transition-colors cursor-pointer disabled:opacity-40 shrink-0"
            aria-label={t('common:close')}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="p-5 sm:p-6 space-y-4 overflow-y-auto">
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
            <strong className="text-slate-900 dark:text-slate-100">{t('conflict.detailsLabel')}</strong>
            {reason}
          </div>

          {hasSelectiveCollisions && pendingMergeDraft ? (
            <>
              {/* Auto-merge safe stats */}
              <div className="px-3.5 py-2.5 rounded-xl bg-teal-50/60 dark:bg-teal-950/60 border border-teal-200/80 dark:border-teal-800/70 text-xs text-teal-900 dark:text-teal-200 flex flex-wrap items-center gap-x-3 gap-y-1 tabular-nums">
                <span className="font-bold flex items-center gap-1.5">
                  <GitMerge className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
                  <span>{t('conflict.autoMergeLabel')}</span>
                </span>
                <span>{t('conflict.addedFromCloud', { count: pendingMergeDraft.summaryStats.addedFromCloud })}</span>
                <span aria-hidden="true">·</span>
                <span>{t('conflict.addedFromLocal', { count: pendingMergeDraft.summaryStats.addedFromLocal })}</span>
                {(pendingMergeDraft.summaryStats.srsUpdatedFromCloud > 0 ||
                  pendingMergeDraft.summaryStats.srsKeptFromLocal > 0) && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>
                      {t('conflict.srsMergedCount', {
                        count:
                          pendingMergeDraft.summaryStats.srsUpdatedFromCloud +
                          pendingMergeDraft.summaryStats.srsKeptFromLocal,
                      })}
                    </span>
                  </>
                )}
              </div>

              {/* Per-item Selective Collision List */}
              <div className="space-y-3">
                {collisions.map((col) => {
                  const selected = resolutions[col.key] || 'keep';
                  const isFolderCollision =
                    col.entityType === 'folder' || col.entityType === 'vocab_folder';
                  const isVocabCardCollision = col.entityType === 'vocab_card';
                  return (
                    <div
                      key={col.key}
                      className="rounded-xl border border-slate-200 dark:border-slate-700/80 p-3.5 bg-white dark:bg-[#131c2e] space-y-3"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                            {isFolderCollision ? (
                              <Folder className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0" />
                            ) : isVocabCardCollision ? (
                              <BookMarked className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0" />
                            ) : null}
                            <span className="truncate">{col.label}</span>
                          </div>
                          {col.subLabel && (
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                              {col.subLabel}
                            </div>
                          )}
                        </div>

                        <div className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl shrink-0 self-start sm:self-center">
                          <button
                            type="button"
                            disabled={isSyncing}
                            onClick={() =>
                              setResolutions((prev) => ({
                                ...prev,
                                [col.key]: 'keep',
                              }))
                            }
                            className={`px-3 py-1.5 text-xs sm:text-[13px] font-semibold rounded-lg transition-colors flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                              selected === 'keep'
                                ? 'bg-teal-700 text-white shadow-xs'
                                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                            }`}
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>{t('conflict.keepBtn')}</span>
                          </button>
                          <button
                            type="button"
                            disabled={isSyncing}
                            onClick={() =>
                              setResolutions((prev) => ({
                                ...prev,
                                [col.key]: 'delete',
                              }))
                            }
                            className={`px-3 py-1.5 text-xs sm:text-[13px] font-semibold rounded-lg transition-colors flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                              selected === 'delete'
                                ? 'bg-rose-600 text-white shadow-xs'
                                : 'text-slate-600 dark:text-slate-300 hover:text-rose-700'
                            }`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>{t('conflict.deleteBtn')}</span>
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                        <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700/80 text-slate-600 dark:text-slate-300">
                          <span className="font-bold text-slate-800 dark:text-slate-100">{t('conflict.localLabel')}</span>
                          {col.localDescription}
                        </div>
                        <div className="p-2.5 rounded-lg bg-teal-50/45 dark:bg-teal-950/60 border border-teal-200/70 dark:border-teal-800/70 text-slate-600 dark:text-slate-300">
                          <span className="font-bold text-teal-900 dark:text-teal-200">{t('conflict.cloudLabel')}</span>
                          {col.cloudDescription}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          ) : (
            <>
              {/* Account Mismatch / Side-by-side comparison */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="rounded-xl border border-slate-200 dark:border-slate-700/80 p-4 bg-white dark:bg-[#131c2e] space-y-3">
                  <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-slate-100">
                    <Laptop className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0" />
                    <span>{t('conflict.localMachineTitle')}</span>
                  </div>
                  <div className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                    <div className="flex justify-between">
                      <span>{t('conflict.kanjiFoldersRow')}</span>
                      <strong className="text-slate-900 dark:text-slate-100">
                        {t('conflict.kanjiFoldersVal', {
                          folders: localSummary.deckCount,
                          cards: localSummary.cardCount,
                        })}
                      </strong>
                    </div>
                    <div className="flex justify-between">
                      <span>{t('conflict.compoundsRow')}</span>
                      <strong className="text-slate-900 dark:text-slate-100">
                        {t('conflict.compoundsVal', { count: localSummary.compoundCount })}
                      </strong>
                    </div>
                    <div className="flex justify-between">
                      <span>{t('conflict.vocabRow')}</span>
                      <strong className="text-slate-900 dark:text-slate-100">
                        {t('conflict.vocabVal', {
                          decks: localSummary.vocabDeckCount,
                          cards: localSummary.vocabCardCount,
                        })}
                      </strong>
                    </div>
                    <div className="pt-1.5 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400">
                      {t('conflict.lastUpdated')}{' '}
                      <span className="font-medium text-slate-700 dark:text-slate-200">
                        {formatSyncTime(
                          localSummary.lastModifiedAt,
                          i18n.language,
                          t('conflict.neverSynced')
                        )}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="rounded-xl border border-teal-200 dark:border-teal-800/70 p-4 bg-teal-50/35 dark:bg-teal-950/60 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-slate-100">
                      <Cloud className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0" />
                      <span>{t('conflict.cloudServerTitle')}</span>
                    </div>
                    <span className="text-[11px] font-semibold text-teal-800 dark:text-teal-300 tabular-nums">
                      v{serverSummary.syncVersion ?? 0}
                    </span>
                  </div>
                  <div className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                    <div className="flex justify-between">
                      <span>{t('conflict.kanjiFoldersRow')}</span>
                      <strong className="text-slate-900 dark:text-slate-100">
                        {t('conflict.kanjiFoldersVal', {
                          folders: serverSummary.deckCount,
                          cards: serverSummary.cardCount,
                        })}
                      </strong>
                    </div>
                    <div className="flex justify-between">
                      <span>{t('conflict.compoundsRow')}</span>
                      <strong className="text-slate-900 dark:text-slate-100">
                        {t('conflict.compoundsVal', { count: serverSummary.compoundCount })}
                      </strong>
                    </div>
                    <div className="flex justify-between">
                      <span>{t('conflict.vocabRow')}</span>
                      <strong className="text-slate-900 dark:text-slate-100">
                        {t('conflict.vocabVal', {
                          decks: serverSummary.vocabDeckCount,
                          cards: serverSummary.vocabCardCount,
                        })}
                      </strong>
                    </div>
                    <div className="pt-1.5 border-t border-teal-200/60 dark:border-teal-800/70 text-[11px] text-slate-500 dark:text-slate-400">
                      {t('conflict.lastSynced')}{' '}
                      <span className="font-medium text-slate-700 dark:text-slate-200">
                        {formatSyncTime(
                          serverSummary.lastModifiedAt,
                          i18n.language,
                          t('conflict.neverSynced')
                        )}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-900 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="text-[11px] text-slate-600 dark:text-slate-300 tabular-nums">
                  {isLoadingCloudSnapshot && !quickDiff ? (
                    <span>{t('conflict.comparingDiff')}</span>
                  ) : quickDiff ? (
                    <Trans
                      i18nKey="conflict.diffSummary"
                      ns="auth"
                      values={{
                        localKanji: quickDiff.cardStats.localOnly,
                        localVocab: quickDiff.vocabCardStats.localOnly,
                        cloudKanji: quickDiff.cardStats.cloudOnly,
                        cloudVocab: quickDiff.vocabCardStats.cloudOnly,
                        modified:
                          quickDiff.cardStats.modified + quickDiff.vocabCardStats.modified,
                      }}
                      components={{
                        sky: <strong className="text-sky-800 dark:text-sky-300" />,
                        amber: <strong className="text-amber-800 dark:text-amber-300" />,
                        violet: <strong className="text-violet-800 dark:text-violet-300" />,
                      }}
                    />
                  ) : (
                    <span>{t('conflict.diffHint')}</span>
                  )}
                </div>

                <button
                  type="button"
                  disabled={isSyncing}
                  onClick={() => openCloudInspector()}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs sm:text-[13px] font-semibold text-teal-800 dark:text-teal-300 bg-white dark:bg-[#131c2e] hover:bg-teal-50 dark:hover:bg-teal-950/60 border border-teal-200 dark:border-teal-800/70 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>{t('conflict.viewCompareCloud')}</span>
                </button>
              </div>
            </>
          )}

          {actionError && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/45 border border-rose-200 dark:border-rose-800/70 text-xs text-rose-700 dark:text-rose-400">
              {actionError}
            </div>
          )}

          {/* Action Buttons */}
          {hasSelectiveCollisions ? (
            <div className="flex flex-col sm:flex-row sm:items-center justify-end gap-2 pt-1">
              <button
                type="button"
                disabled={isSyncing}
                onClick={dismissConflict}
                className="px-4 py-2 text-xs sm:text-[13px] font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl transition-colors cursor-pointer whitespace-nowrap"
              >
                {t('conflict.laterLocal')}
              </button>
              <button
                type="button"
                disabled={isSyncing}
                onClick={handleApplySelective}
                className="px-4 py-2 text-xs sm:text-[13px] font-bold text-white bg-teal-700 hover:bg-teal-800 disabled:bg-slate-300 dark:disabled:bg-slate-800 dark:disabled:text-slate-500 rounded-xl transition-colors flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                {pendingAction === 'selective' ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <GitMerge className="w-4 h-4" />
                )}
                <span>{t('conflict.applyComplete')}</span>
              </button>
            </div>
          ) : (
            <div className="space-y-2.5 pt-1">
              <button
                type="button"
                disabled={isSyncing}
                onClick={handleUnionMerge}
                className="w-full p-3.5 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:bg-slate-300 dark:disabled:bg-slate-800 dark:disabled:text-slate-500 text-white text-left transition-colors cursor-pointer flex items-start gap-3"
              >
                {pendingAction === 'merge' ? (
                  <Loader2 className="w-5 h-5 shrink-0 animate-spin mt-0.5" />
                ) : (
                  <GitMerge className="w-5 h-5 shrink-0 mt-0.5" />
                )}
                <div>
                  <div className="text-xs sm:text-[13px] font-bold">
                    {t('conflict.unionMergeTitle')}
                  </div>
                  <div className="text-[11px] text-teal-100 mt-0.5">
                    {t('conflict.unionMergeDesc')}
                  </div>
                </div>
              </button>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  disabled={isSyncing}
                  onClick={handleUploadLocal}
                  className="p-3 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-50 text-slate-900 dark:text-slate-100 text-left transition-colors cursor-pointer flex items-start gap-2.5 border border-slate-200 dark:border-slate-700/80"
                >
                  {pendingAction === 'push' ? (
                    <Loader2 className="w-4 h-4 shrink-0 animate-spin mt-0.5" />
                  ) : (
                    <Upload className="w-4 h-4 shrink-0 mt-0.5 text-teal-700 dark:text-teal-400" />
                  )}
                  <div>
                    <div className="text-xs sm:text-[13px] font-bold">
                      {t('conflict.keepLocalOnly')}
                    </div>
                    <div className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5">
                      {t('conflict.keepLocalOnlyDesc', {
                        kanji: localSummary.cardCount,
                        vocab: localSummary.vocabCardCount,
                      })}
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  disabled={isSyncing}
                  onClick={handleDownloadCloud}
                  className="p-3 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-50 text-slate-900 dark:text-slate-100 text-left transition-colors cursor-pointer flex items-start gap-2.5 border border-slate-200 dark:border-slate-700/80"
                >
                  {pendingAction === 'pull' ? (
                    <Loader2 className="w-4 h-4 shrink-0 animate-spin mt-0.5" />
                  ) : (
                    <Download className="w-4 h-4 shrink-0 mt-0.5 text-slate-700 dark:text-slate-200" />
                  )}
                  <div>
                    <div className="text-xs sm:text-[13px] font-bold">
                      {t('conflict.keepCloudOnly')}
                    </div>
                    <div className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5">
                      {t('conflict.keepCloudOnlyDesc', {
                        kanji: serverSummary.cardCount,
                        vocab: serverSummary.vocabCardCount,
                      })}
                    </div>
                  </div>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
