import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Globe,
  Heart,
  Download,
  Copy,
  Check,
  ExternalLink,
  RefreshCw,
  Trash2,
  Loader2,
  ChevronDown,
  ChevronUp,
  AlertCircle,
  LogIn,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useDecks } from '../context/DeckContext';
import { useVocab } from '../context/VocabContext';
import { usePageLoadingIndicator } from '../context/LoadingContext';
import { SharedDecksManagerSkeleton } from './PageSkeletons';
import {
  apiGetMyShares,
  apiUnpublishShareBySlug,
  MySharedDeckItem,
} from '../services/communityService';
import { UserAvatar } from './UserAvatar';
import { Trans, useTranslation } from 'react-i18next';
import { useLocale } from '../context/LocaleContext';

export const SharedDecksManager: React.FC = () => {
  const { t } = useTranslation(['srs', 'common']);
  const { toLocalePath, isEn } = useLocale();
  const { user, openAuthModal, supabaseEnabled } = useAuth();
  const { folders, publishFolderPublicly, unpublishFolderPublicly } = useDecks();
  const {
    folders: vocabFolders,
    publishVocabFolderPublicly,
    unpublishVocabFolderPublicly,
  } = useVocab();

  const [shares, setShares] = useState<MySharedDeckItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);
  const [expandedLikesSlug, setExpandedLikesSlug] = useState<string | null>(null);
  const [confirmUnpublishSlug, setConfirmUnpublishSlug] = useState<string | null>(null);
  const [busySlug, setBusySlug] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const loadShares = useCallback(async () => {
    if (!user) {
      setShares([]);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await apiGetMyShares();
      setShares(res.shares || []);
    } catch (err: any) {
      setError(err?.message || t('srs:sharedManager.loadError'));
    } finally {
      setLoading(false);
    }
  }, [user, t]);

  useEffect(() => {
    void loadShares();
  }, [loadShares]);

  usePageLoadingIndicator('shared-decks', loading);

  const totalLikes = useMemo(
    () => shares.reduce((sum, s) => sum + (s.likesCount || 0), 0),
    [shares]
  );
  const totalDownloads = useMemo(
    () => shares.reduce((sum, s) => sum + (s.downloadsCount || 0), 0),
    [shares]
  );

  const localFolderBySlug = useMemo(() => {
    const map = new Map<string, { id: string; isVocab: boolean }>();
    folders.forEach((f) => {
      if (f.shareSlug) map.set(f.shareSlug, { id: f.id, isVocab: false });
    });
    vocabFolders.forEach((f) => {
      if (f.shareSlug) map.set(f.shareSlug, { id: f.id, isVocab: true });
    });
    return map;
  }, [folders, vocabFolders]);

  const resolveLocalFolder = (share: MySharedDeckItem): { id: string; isVocab: boolean } | null => {
    const preferVocab = share.deckType === 'vocab';
    if (preferVocab) {
      if (share.rootFolderId && vocabFolders.some((f) => f.id === share.rootFolderId)) {
        return { id: share.rootFolderId, isVocab: true };
      }
      return localFolderBySlug.get(share.slug) || null;
    }
    if (share.rootFolderId && folders.some((f) => f.id === share.rootFolderId)) {
      return { id: share.rootFolderId, isVocab: false };
    }
    if (share.rootFolderId && vocabFolders.some((f) => f.id === share.rootFolderId)) {
      return { id: share.rootFolderId, isVocab: true };
    }
    return localFolderBySlug.get(share.slug) || null;
  };

  const handleCopyShareLink = async (slug: string) => {
    const url = `${window.location.origin}${toLocalePath(`/share/${slug}`)}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedSlug(slug);
      window.setTimeout(() => {
        setCopiedSlug((prev) => (prev === slug ? null : prev));
      }, 2000);
    } catch {
      setNotice(t('srs:sharedManager.shareLinkFallback', { url }));
    }
  };

  const handleRepublish = async (share: MySharedDeckItem) => {
    const resolved = resolveLocalFolder(share);
    if (!resolved) return;

    setBusySlug(share.slug);
    setError(null);
    setNotice(null);
    try {
      if (resolved.isVocab) {
        await publishVocabFolderPublicly(resolved.id);
      } else {
        await publishFolderPublicly(resolved.id);
      }
      await loadShares();
      setNotice(t('srs:sharedManager.republishSuccess', { title: share.title }));
    } catch (err: any) {
      setError(err?.message || t('srs:sharedManager.republishError'));
    } finally {
      setBusySlug(null);
    }
  };

  const handleUnpublish = async (share: MySharedDeckItem) => {
    const resolved = resolveLocalFolder(share);

    setBusySlug(share.slug);
    setError(null);
    setNotice(null);
    try {
      if (resolved) {
        if (resolved.isVocab) {
          await unpublishVocabFolderPublicly(resolved.id);
        } else {
          await unpublishFolderPublicly(resolved.id);
        }
      } else {
        await apiUnpublishShareBySlug(share.slug);
      }
      setShares((prev) => prev.filter((s) => s.slug !== share.slug));
      setConfirmUnpublishSlug(null);
      setNotice(t('srs:sharedManager.unpublishSuccess', { title: share.title }));
    } catch (err: any) {
      setError(err?.message || t('srs:sharedManager.unpublishError'));
    } finally {
      setBusySlug(null);
    }
  };

  if (!supabaseEnabled) {
    return (
      <div className="bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200/90 dark:border-slate-700/80 p-6 text-center text-xs text-slate-500 dark:text-slate-400">
        {t('srs:sharedManager.supabaseRequired')}
      </div>
    );
  }

  if (!user) {
    return (
      <div className="bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200/90 dark:border-slate-700/80 p-8 text-center space-y-3">
        <div className="w-11 h-11 rounded-2xl bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800/70 text-teal-700 dark:text-teal-400 flex items-center justify-center mx-auto">
          <Globe className="w-5 h-5" />
        </div>
        <div className="space-y-1">
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            {t('srs:sharedManager.loginHeading')}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            {t('srs:sharedManager.loginDesc')}
          </p>
        </div>
        <button
          type="button"
          onClick={() => openAuthModal('login')}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-teal-700 hover:bg-teal-800 rounded-xl transition-colors cursor-pointer"
        >
          <LogIn className="w-3.5 h-3.5" />
          <span>{t('srs:sharedManager.loginBtn')}</span>
        </button>
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200/90 dark:border-slate-700/80 p-4 sm:p-6 space-y-5">
      {/* Header + Summary metrics */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
        <div className="space-y-1 min-w-0">
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Globe className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0" />
            <span>{t('srs:sharedManager.title')}</span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {t('srs:sharedManager.subtitle')}
          </p>
        </div>

        <button
          type="button"
          disabled={loading}
          onClick={() => void loadShares()}
          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700/80 rounded-xl transition-colors cursor-pointer whitespace-nowrap self-start sm:self-auto min-h-[38px]"
        >
          <RefreshCw className={`w-3.5 h-3.5 text-teal-700 dark:text-teal-400 ${loading ? 'animate-spin' : ''}`} />
          <span>{t('srs:sharedManager.refreshBtn')}</span>
        </button>
      </div>

      {loading && shares.length === 0 ? (
        <SharedDecksManagerSkeleton />
      ) : (
        <>
          {/* Metrics Strip */}
          <div className="grid grid-cols-3 gap-2 sm:gap-3 p-3 sm:p-3.5 rounded-xl bg-slate-50/80 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700/80 tabular-nums text-xs">
            <div className="min-w-0">
              <div className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 truncate">
                {t('srs:sharedManager.metricShared')}
              </div>
              <div className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100 mt-0.5">{shares.length}</div>
            </div>
            <div className="min-w-0">
              <div className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 truncate">
                {t('srs:sharedManager.metricLikes')}
              </div>
              <div className="text-base sm:text-lg font-bold text-rose-600 dark:text-rose-400 mt-0.5">{totalLikes}</div>
            </div>
            <div className="min-w-0">
              <div className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 truncate">
                {t('srs:sharedManager.metricDownloads')}
              </div>
              <div className="text-base sm:text-lg font-bold text-teal-700 dark:text-teal-400 mt-0.5">{totalDownloads}</div>
            </div>
          </div>

          {notice && (
            <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800/70 text-xs text-emerald-800 dark:text-emerald-300">
              {notice}
            </div>
          )}

          {error && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/45 border border-rose-200 dark:border-rose-800/70 text-xs text-rose-700 dark:text-rose-400 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {shares.length === 0 ? (
        <div className="py-10 px-4 text-center space-y-2 border border-dashed border-slate-200 dark:border-slate-700/80 rounded-xl bg-slate-50/50 dark:bg-slate-900">
          <Globe className="w-7 h-7 text-slate-300 dark:text-slate-600 mx-auto" />
          <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
            {t('srs:sharedManager.emptyTitle')}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            <Trans
              i18nKey="sharedManager.emptyDesc"
              ns="srs"
              components={{ bold: <strong /> }}
            />
          </p>
        </div>
      ) : (
        <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-700/80 rounded-xl overflow-hidden">
          {shares.map((share) => {
            const isLikesExpanded = expandedLikesSlug === share.slug;
            const isConfirmingUnpublish = confirmUnpublishSlug === share.slug;
            const isBusy = busySlug === share.slug;
            const hasLocalFolder = Boolean(resolveLocalFolder(share));
            const isVocabShare = share.deckType === 'vocab';
            const updatedLabel = new Date(share.updatedAt).toLocaleDateString(isEn ? 'en-US' : 'vi-VN', {
              day: '2-digit',
              month: '2-digit',
              year: 'numeric',
            });

            return (
              <div key={share.slug} className="p-3.5 sm:p-4 space-y-3 bg-white dark:bg-[#131c2e] hover:bg-slate-50/40 dark:hover:bg-slate-800/70 transition-colors">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2 min-w-0">
                      <Link
                        to={toLocalePath(`/share/${share.slug}`)}
                        className="text-sm font-bold text-slate-900 dark:text-slate-100 hover:text-teal-800 dark:hover:text-teal-300 truncate"
                      >
                        {share.title}
                      </Link>
                      <span className="text-[11px] font-semibold text-teal-700 dark:text-teal-400 shrink-0">
                        · {isVocabShare ? t('srs:sharedManager.typeVocab') : t('srs:sharedManager.typeKanji')}
                      </span>
                    </div>
                    <div className="flex items-center flex-wrap gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      {isVocabShare ? (
                        <span>{t('srs:sharedManager.vocabCount', { count: share.cardCount })}</span>
                      ) : (
                        <>
                          <span>{t('srs:decks.kanjiCount', { count: share.kanjiCount })}</span>
                          <span aria-hidden="true">·</span>
                          <span>{t('srs:folderExplorer.flashcardCount', { count: share.cardCount })}</span>
                        </>
                      )}
                      <span aria-hidden="true">·</span>
                      <span>{t('srs:sharedManager.updatedAt', { date: updatedLabel })}</span>
                    </div>
                  </div>

                  {/* Stats + Actions */}
                  <div className="flex items-center flex-wrap gap-1.5 sm:gap-2 shrink-0">
                    {/* Likes toggle button to inspect WHO liked */}
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedLikesSlug((prev) =>
                          prev === share.slug ? null : share.slug
                        )
                      }
                      className={`px-2.5 py-1.5 min-h-[36px] text-xs font-semibold rounded-lg border transition-colors inline-flex items-center gap-1.5 cursor-pointer tabular-nums whitespace-nowrap ${
                        isLikesExpanded
                          ? 'bg-rose-50 dark:bg-rose-950/45 border-rose-200 dark:border-rose-800/70 text-rose-700 dark:text-rose-400'
                          : 'bg-slate-50 dark:bg-slate-900 hover:bg-rose-50/60 dark:hover:bg-rose-950/50 border-slate-200 dark:border-slate-700/80 text-slate-700 dark:text-slate-200'
                      }`}
                      title={t('srs:sharedManager.viewLikersTitle')}
                    >
                      <Heart
                        className={`w-3.5 h-3.5 ${
                          share.likesCount > 0
                            ? 'text-rose-500 fill-rose-500'
                            : 'text-slate-400'
                        }`}
                      />
                      <span>{share.likesCount}</span>
                      {isLikesExpanded ? (
                        <ChevronUp className="w-3 h-3 text-slate-400" />
                      ) : (
                        <ChevronDown className="w-3 h-3 text-slate-400" />
                      )}
                    </button>

                    {/* Downloads count */}
                    <span
                      className="px-2.5 py-1.5 min-h-[36px] text-xs font-semibold rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 tabular-nums whitespace-nowrap"
                      title={t('srs:sharedManager.downloadsCountTitle')}
                    >
                      <Download className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
                      <span>{share.downloadsCount}</span>
                    </span>

                    <button
                      type="button"
                      onClick={() => void handleCopyShareLink(share.slug)}
                      className="px-2.5 py-1.5 min-h-[36px] text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-[#131c2e] hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700/80 rounded-lg inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                    >
                      {copiedSlug === share.slug ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                          <span className="text-emerald-700 dark:text-emerald-400">{t('common:copied')}</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
                          <span>{t('srs:sharedManager.copyLinkBtn')}</span>
                        </>
                      )}
                    </button>

                    <Link
                      to={toLocalePath(`/share/${share.slug}`)}
                      className="px-2.5 py-1.5 min-h-[36px] text-xs font-semibold text-teal-800 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/50 border border-teal-200 dark:border-teal-800/70 rounded-lg inline-flex items-center gap-1 whitespace-nowrap"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>{t('srs:sharedManager.openBtn')}</span>
                    </Link>

                    {hasLocalFolder && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleRepublish(share)}
                        className="px-2.5 py-1.5 min-h-[36px] text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-[#131c2e] hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50 border border-slate-200 dark:border-slate-700/80 rounded-lg inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                        title={t('srs:sharedManager.updateTitle')}
                      >
                        <RefreshCw className={`w-3.5 h-3.5 text-teal-700 dark:text-teal-400 ${isBusy ? 'animate-spin' : ''}`} />
                        <span>{t('srs:sharedManager.updateBtn')}</span>
                      </button>
                    )}

                    {isConfirmingUnpublish ? (
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleUnpublish(share)}
                          className="px-2.5 py-1.5 min-h-[36px] text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-lg cursor-pointer whitespace-nowrap"
                        >
                          {t('srs:sharedManager.confirmUnpublish')}
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => setConfirmUnpublishSlug(null)}
                          className="px-2 py-1.5 min-h-[36px] text-xs font-semibold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg cursor-pointer whitespace-nowrap"
                        >
                          {t('common:cancel')}
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => setConfirmUnpublishSlug(share.slug)}
                        className="p-2 min-h-[36px] min-w-[36px] text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 rounded-lg cursor-pointer inline-flex items-center justify-center"
                        title={t('srs:sharedManager.unpublishTitle')}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Expandable list of WHO liked this shared deck */}
                {isLikesExpanded && (
                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
                    <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-2">
                      {t('srs:sharedManager.likedByTitle', { count: share.likedBy?.length || 0 })}
                    </div>
                    {!share.likedBy || share.likedBy.length === 0 ? (
                      <p className="text-xs text-slate-400 italic">
                        {t('srs:sharedManager.noLikesYet')}
                      </p>
                    ) : (
                      <div className="flex flex-wrap gap-2">
                        {share.likedBy.map((liker) => (
                          <Link
                            key={liker.id}
                            to={toLocalePath(`/u/${liker.id}`)}
                            className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-900 hover:bg-teal-50 dark:hover:bg-teal-950/60 border border-slate-200 dark:border-slate-700/80 hover:border-teal-200 text-xs transition-colors"
                          >
                            <UserAvatar
                              name={liker.displayName}
                              avatarUrl={liker.avatarUrl}
                              sizeClass="w-6 h-6"
                              textSizeClass="text-[10px]"
                            />
                            <span className="font-semibold text-slate-800 dark:text-slate-100 hover:text-teal-800 dark:hover:text-teal-300">
                              {liker.displayName}
                            </span>
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
        </>
      )}
    </div>
  );
};
