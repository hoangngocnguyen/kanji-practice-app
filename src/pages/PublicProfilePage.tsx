import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  Download,
  ExternalLink,
  Flame,
  Globe,
  Heart,
  Loader2,
  UserCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';
import { useLocale } from '../context/LocaleContext';
import { usePageLoadingIndicator } from '../context/LoadingContext';
import { PublicProfilePageSkeleton } from '../components/PageSkeletons';
import {
  apiGetPublicProfile,
  apiToggleFollowUser,
  PublicProfileData,
} from '../services/communityService';
import { apiCreateFriendStreakInvite } from '../services/friendStreakService';
import { FollowListModal, FollowModalTab } from '../components/auth/FollowListModal';
import { UserAvatar } from '../components/UserAvatar';

type PublicProfileTab = 'decks' | 'followers' | 'following';

export const PublicProfilePage: React.FC = () => {
  const { t } = useTranslation('social');
  const { isEn, toLocalePath } = useLocale();
  const { userId } = useParams<{ userId: string }>();
  const { user, displayName, avatarUrl, openAuthGuard } = useAuth();

  const [data, setData] = useState<PublicProfileData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<PublicProfileTab>('decks');

  const [followModalOpen, setFollowModalOpen] = useState(false);
  const [followModalTab, setFollowModalTab] = useState<FollowModalTab>('followers');
  const [streakInviteBusy, setStreakInviteBusy] = useState(false);
  const [streakInviteStatus, setStreakInviteStatus] = useState<string | null>(null);

  const followSeqRef = useRef(0);

  const loadProfile = useCallback(async () => {
    if (!userId) {
      setError(t('publicProfile.missingUserId'));
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    setActionError(null);
    try {
      const res = await apiGetPublicProfile(userId);
      setData(res);
    } catch (err: any) {
      setError(err?.message || t('publicProfile.loadError'));
    } finally {
      setLoading(false);
    }
  }, [userId, t]);

  useEffect(() => {
    setActiveTab('decks');
    setFollowModalOpen(false);
    void loadProfile();
  }, [loadProfile, user?.id]);

  const handleToggleFollow = () => {
    if (!userId || !data) return;
    if (!user) {
      openAuthGuard(t('publicProfile.authFollowAction'));
      return;
    }
    if (data.isSelf) return;

    const prevSnapshot = data;
    const nextFollowing = !data.viewerIsFollowing;
    const nextFollowersCount = Math.max(
      0,
      data.followersCount + (nextFollowing ? 1 : -1)
    );

    const filteredFollowers = data.followers.filter((f) => f.id !== user.id);
    const nextFollowers = nextFollowing
      ? [
          {
            id: user.id,
            displayName: displayName || t('publicProfile.memberFallback'),
            avatarUrl: avatarUrl || null,
            followedAt: new Date().toISOString(),
          },
          ...filteredFollowers,
        ]
      : filteredFollowers;

    // 1. Instant Optimistic UI (<16ms)
    setActionError(null);
    setData({
      ...data,
      viewerIsFollowing: nextFollowing,
      followersCount: nextFollowersCount,
      followers: nextFollowers,
    });

    // 2. Persist in background with latest-intent sequencing (no redundant blocking refetch)
    const reqSeq = ++followSeqRef.current;
    void apiToggleFollowUser(userId, nextFollowing)
      .then((res) => {
        if (followSeqRef.current !== reqSeq) return;
        setData((curr) =>
          curr
            ? {
                ...curr,
                viewerIsFollowing: res.isFollowing,
                followersCount: res.followersCount,
              }
            : curr
        );
      })
      .catch((err: any) => {
        if (followSeqRef.current !== reqSeq) return;
        setData(prevSnapshot);
        setActionError(err?.message || t('publicProfile.followError'));
      });
  };

  const handleInviteFriendStreak = async () => {
    if (!userId || !data || data.isSelf) return;
    if (!user) {
      openAuthGuard(t('publicProfile.authStreakInviteAction'));
      return;
    }
    setStreakInviteBusy(true);
    setActionError(null);
    try {
      const res = await apiCreateFriendStreakInvite(userId);
      setStreakInviteStatus(
        res.alreadyPending
          ? t('publicProfile.invitePending')
          : t('publicProfile.inviteSent')
      );
    } catch (err: any) {
      setActionError(err?.message || t('publicProfile.inviteError'));
    } finally {
      setStreakInviteBusy(false);
    }
  };

  usePageLoadingIndicator('public-profile', loading);

  if (loading) {
    return <PublicProfilePageSkeleton />;
  }

  if (error || !data) {
    return (
      <div className="max-w-xl mx-auto bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200 dark:border-slate-700/80 p-8 text-center space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-rose-50 dark:bg-rose-950/45 border border-rose-200 dark:border-rose-800/70 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto">
          <AlertCircle className="w-6 h-6" />
        </div>
        <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
          {t('publicProfile.notFoundTitle')}
        </h2>
        <p className="text-xs text-slate-600 dark:text-slate-300">{error}</p>
        <Link
          to={toLocalePath('/decks')}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-teal-700 hover:bg-teal-800 rounded-xl transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>{t('publicProfile.backToMyDecks')}</span>
        </Link>
      </div>
    );
  }

  const joinedLabel = data.profile.createdAt
    ? new Date(data.profile.createdAt).toLocaleDateString(isEn ? 'en-US' : 'vi-VN', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      })
    : null;

  return (
    <div className="w-full space-y-5">
      {/* Header Profile Card */}
      <section className="bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200/90 dark:border-slate-700/80 p-5 sm:p-8 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3.5 sm:gap-4 min-w-0">
            <UserAvatar
              name={data.profile.displayName}
              avatarUrl={data.profile.avatarUrl}
              sizeClass="w-14 h-14 sm:w-16 sm:h-16"
              textSizeClass="text-lg sm:text-xl"
              className="ring-4 ring-teal-50"
            />
            <div className="space-y-1.5 min-w-0">
              <h1 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-100 truncate">
                {data.profile.displayName}
              </h1>

              {/* Instagram/Facebook-style clickable followers & following counts */}
              <div className="flex items-center flex-wrap gap-x-2.5 gap-y-1 text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                <button
                  type="button"
                  onClick={() => {
                    setFollowModalTab('followers');
                    setFollowModalOpen(true);
                  }}
                  className="hover:text-teal-800 dark:hover:text-teal-300 transition-colors cursor-pointer py-0.5"
                >
                  <strong className="text-slate-900 dark:text-slate-100">{data.followersCount}</strong>{' '}
                  {t('publicProfile.followersCount')}
                </button>
                <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">·</span>
                <button
                  type="button"
                  onClick={() => {
                    setFollowModalTab('following');
                    setFollowModalOpen(true);
                  }}
                  className="hover:text-teal-800 dark:hover:text-teal-300 transition-colors cursor-pointer py-0.5"
                >
                  {t('publicProfile.followingPrefix')}{' '}
                  <strong className="text-slate-900 dark:text-slate-100">{data.followingCount}</strong>
                </button>
                <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">·</span>
                <span>
                  <strong className="text-teal-700 dark:text-teal-400">{data.sharedDecks.length}</strong>{' '}
                  {t('publicProfile.sharedDecksCount')}
                </span>
              </div>

              {joinedLabel && (
                <div className="inline-flex items-center gap-1.5 text-[11px] text-slate-400 tabular-nums">
                  <Calendar className="w-3.5 h-3.5 text-slate-400" />
                  <span>{t('publicProfile.joinedOn', { date: joinedLabel })}</span>
                </div>
              )}
            </div>
          </div>

          <div className="shrink-0 flex flex-wrap items-center gap-2">
            {data.isSelf ? (
              <Link
                to={toLocalePath('/profile')}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-teal-800 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/50 border border-teal-200 dark:border-teal-800/70 rounded-xl transition-colors whitespace-nowrap min-h-[40px]"
              >
                <span>{t('publicProfile.manageOwnProfile')}</span>
              </Link>
            ) : (
              <>
                <button
                  type="button"
                  disabled={streakInviteBusy || Boolean(streakInviteStatus)}
                  onClick={() => void handleInviteFriendStreak()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-xl border border-orange-200 dark:border-orange-800/70 bg-orange-50 dark:bg-orange-950/45 hover:bg-orange-100 dark:hover:bg-orange-900/60 text-orange-800 dark:text-orange-200 transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap min-h-[40px]"
                >
                  <Flame className="w-4 h-4 text-orange-500" />
                  <span>{streakInviteStatus || t('publicProfile.inviteStreakBtn')}</span>
                </button>

                <button
                  type="button"
                  onClick={handleToggleFollow}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-xl border transition-colors cursor-pointer whitespace-nowrap min-h-[40px] active:scale-95 ${
                    data.viewerIsFollowing
                      ? 'bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300 border-teal-200 dark:border-teal-800/70 hover:bg-teal-100 dark:hover:bg-teal-900/50'
                      : 'bg-teal-700 text-white border-teal-700 hover:bg-teal-800'
                  }`}
                >
                  {data.viewerIsFollowing ? (
                    <>
                      <UserCheck className="w-4 h-4" />
                      <span>{t('publicProfile.followingBtn')}</span>
                    </>
                  ) : (
                    <>
                      <UserPlus className="w-4 h-4" />
                      <span>{t('publicProfile.followBtn')}</span>
                    </>
                  )}
                </button>
              </>
            )}
          </div>
        </div>

        {actionError && (
          <div className="px-3 py-2 rounded-xl bg-rose-50 dark:bg-rose-950/45 border border-rose-200 dark:border-rose-800/70 text-xs text-rose-700 dark:text-rose-400 flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span>{actionError}</span>
            </span>
            <button
              type="button"
              onClick={() => setActionError(null)}
              className="text-rose-500 hover:text-rose-700 p-0.5 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Navigation Tabs */}
        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl w-full sm:w-fit overflow-x-auto">
          <button
            type="button"
            onClick={() => setActiveTab('decks')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer tabular-nums whitespace-nowrap min-h-[34px] ${
              activeTab === 'decks'
                ? 'bg-white dark:bg-[#131c2e] text-slate-900 dark:text-slate-100 shadow-2xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Globe className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
            <span>{t('publicProfile.tabDecks', { count: data.sharedDecks.length })}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('followers')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer tabular-nums whitespace-nowrap min-h-[34px] ${
              activeTab === 'followers'
                ? 'bg-white dark:bg-[#131c2e] text-slate-900 dark:text-slate-100 shadow-2xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Users className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
            <span>{t('publicProfile.tabFollowers', { count: data.followersCount })}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('following')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer tabular-nums whitespace-nowrap min-h-[34px] ${
              activeTab === 'following'
                ? 'bg-white dark:bg-[#131c2e] text-slate-900 dark:text-slate-100 shadow-2xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <UserCheck className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
            <span>{t('publicProfile.tabFollowing', { count: data.followingCount })}</span>
          </button>
        </div>
      </section>

      {/* Tab Content */}
      {activeTab === 'decks' && (
        <section className="bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200/90 dark:border-slate-700/80 overflow-hidden divide-y divide-slate-100 dark:divide-slate-800">
          {data.sharedDecks.length === 0 ? (
            <div className="p-10 text-center text-xs text-slate-500 dark:text-slate-400">
              {t('publicProfile.noDecks')}
            </div>
          ) : (
            data.sharedDecks.map((deck) => (
              <div
                key={deck.slug}
                className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/50 dark:hover:bg-slate-800/70 transition-colors"
              >
                <div className="space-y-1 min-w-0">
                  <Link
                    to={toLocalePath(`/share/${deck.slug}`)}
                    className="text-sm font-bold text-slate-900 dark:text-slate-100 hover:text-teal-800 dark:hover:text-teal-300 block truncate"
                  >
                    {deck.title}
                  </Link>
                  <div className="flex items-center flex-wrap gap-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    <span className="font-semibold text-teal-700 dark:text-teal-400">
                      {deck.deckType === 'vocab'
                        ? t('publicProfile.deckTypeVocab')
                        : t('publicProfile.deckTypeKanji')}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {deck.kanjiCount}{' '}
                      {deck.deckType === 'vocab'
                        ? t('publicProfile.unitVocab')
                        : t('publicProfile.unitKanji')}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1">
                      <Heart className="w-3.5 h-3.5 text-rose-500" />
                      <span>{deck.likesCount}</span>
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1">
                      <Download className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
                      <span>{deck.downloadsCount}</span>
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {new Date(deck.updatedAt).toLocaleDateString(isEn ? 'en-US' : 'vi-VN', {
                        day: '2-digit',
                        month: '2-digit',
                        year: 'numeric',
                      })}
                    </span>
                  </div>
                </div>

                <Link
                  to={toLocalePath(`/share/${deck.slug}`)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-teal-800 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/50 border border-teal-200 dark:border-teal-800/70 rounded-xl transition-colors shrink-0 self-start sm:self-center whitespace-nowrap min-h-[38px]"
                >
                  <span>{t('publicProfile.viewDeck')}</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </Link>
              </div>
            ))
          )}
        </section>
      )}

      {activeTab === 'followers' && (
        <section className="bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200/90 dark:border-slate-700/80 overflow-hidden divide-y divide-slate-100 dark:divide-slate-800">
          {data.followers.length === 0 ? (
            <div className="p-10 text-center text-xs text-slate-500 dark:text-slate-400">
              {t('publicProfile.noFollowers')}
            </div>
          ) : (
            data.followers.map((person) => (
              <Link
                key={person.id}
                to={toLocalePath(`/u/${person.id}`)}
                className="px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-slate-50/70 dark:hover:bg-slate-800/70 transition-colors min-h-[56px]"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <UserAvatar
                    name={person.displayName}
                    avatarUrl={person.avatarUrl}
                    sizeClass="w-9 h-9"
                    textSizeClass="text-xs"
                  />
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {person.displayName}
                    </div>
                    <div className="text-[11px] text-slate-400 tabular-nums">
                      {t('publicProfile.followedSince', {
                        date: new Date(person.followedAt).toLocaleDateString(
                          isEn ? 'en-US' : 'vi-VN',
                          {
                            day: '2-digit',
                            month: '2-digit',
                            year: 'numeric',
                          }
                        ),
                      })}
                    </div>
                  </div>
                </div>
                <span className="text-xs font-semibold text-teal-700 dark:text-teal-400 shrink-0">
                  {t('publicProfile.viewProfile')}
                </span>
              </Link>
            ))
          )}
        </section>
      )}

      {activeTab === 'following' && (
        <section className="bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200/90 dark:border-slate-700/80 overflow-hidden divide-y divide-slate-100 dark:divide-slate-800">
          {data.following.length === 0 ? (
            <div className="p-10 text-center text-xs text-slate-500 dark:text-slate-400">
              {t('publicProfile.noFollowing')}
            </div>
          ) : (
            data.following.map((person) => (
              <Link
                key={person.id}
                to={toLocalePath(`/u/${person.id}`)}
                className="px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-slate-50/70 dark:hover:bg-slate-800/70 transition-colors min-h-[56px]"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <UserAvatar
                    name={person.displayName}
                    avatarUrl={person.avatarUrl}
                    sizeClass="w-9 h-9"
                    textSizeClass="text-xs"
                  />
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {person.displayName}
                    </div>
                    <div className="text-[11px] text-slate-400 tabular-nums">
                      {t('publicProfile.followingSince', {
                        date: new Date(person.followedAt).toLocaleDateString(
                          isEn ? 'en-US' : 'vi-VN',
                          {
                            day: '2-digit',
                            month: '2-digit',
                            year: 'numeric',
                          }
                        ),
                      })}
                    </div>
                  </div>
                </div>
                <span className="text-xs font-semibold text-teal-700 dark:text-teal-400 shrink-0">
                  {t('publicProfile.viewProfile')}
                </span>
              </Link>
            ))
          )}
        </section>
      )}

      {/* Instagram/Facebook-style Follow Modal */}
      {userId && (
        <FollowListModal
          isOpen={followModalOpen}
          onClose={() => setFollowModalOpen(false)}
          targetUserId={userId}
          targetDisplayName={data.profile.displayName}
          isOwnProfile={data.isSelf}
          initialTab={followModalTab}
          initialFollowers={data.followers}
          initialFollowing={data.following}
        />
      )}
    </div>
  );
};
