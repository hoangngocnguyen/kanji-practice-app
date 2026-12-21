import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  BellRing,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Flame,
  Link2,
  Loader2,
  Plus,
  Search,
  Send,
  Shield,
  Snowflake,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';
import { useLocale } from '../context/LocaleContext';
import {
  apiCreateFriendStreakInvite,
  apiEndFriendStreak,
  apiGetFriendStreaksHub,
  apiNudgeFriendStreak,
  apiRescueFriendStreak,
  apiRespondFriendStreakInvite,
  FRIEND_STREAKS_UPDATED_EVENT,
  FriendStreakPair,
  FriendStreaksHubData,
} from '../services/friendStreakService';
import {
  apiGetMyFollows,
  apiSearchUsers,
  FollowUserItem,
  SearchUserResult,
} from '../services/communityService';
import {
  STUDY_STATS_UPDATED_EVENT,
  syncStudyStatsFromCloud,
} from '../services/studyStatsService';
import { UserAvatar } from './UserAvatar';

export const FriendStreaksSection: React.FC = () => {
  const { t } = useTranslation('social');
  const { toLocalePath } = useLocale();
  const { user, openAuthModal } = useAuth();

  const [hub, setHub] = useState<FriendStreaksHubData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [confirmEndPairId, setConfirmEndPairId] = useState<string | null>(null);

  // Invite Modal State
  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);
  const [inviteTab, setInviteTab] = useState<'direct' | 'link'>('direct');
  const [searchQuery, setSearchQuery] = useState('');
  const [followingList, setFollowingList] = useState<FollowUserItem[]>([]);
  const [searchResults, setSearchResults] = useState<SearchUserResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [generatedLink, setGeneratedLink] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const loadHub = useCallback(
    async (silent = false) => {
      if (!user) {
        setHub(null);
        return;
      }
      if (!silent) {
        setLoading(true);
      }
      setError(null);
      try {
        const data = await apiGetFriendStreaksHub();
        setHub(data);
      } catch (err: any) {
        if (!silent) {
          setError(err?.message || t('friendStreaks.loadError'));
        }
      } finally {
        if (!silent) {
          setLoading(false);
        }
      }
    },
    [user, t]
  );

  useEffect(() => {
    void loadHub(false);
  }, [loadHub]);

  useEffect(() => {
    if (!user) return;
    const onRefresh = () => {
      void loadHub(true);
    };
    window.addEventListener(FRIEND_STREAKS_UPDATED_EVENT, onRefresh);
    window.addEventListener(STUDY_STATS_UPDATED_EVENT, onRefresh);
    return () => {
      window.removeEventListener(FRIEND_STREAKS_UPDATED_EVENT, onRefresh);
      window.removeEventListener(STUDY_STATS_UPDATED_EVENT, onRefresh);
    };
  }, [user, loadHub]);

  // Load follow list & search users when Invite modal opens
  useEffect(() => {
    if (!isInviteModalOpen || !user) return;
    void apiGetMyFollows()
      .then((res) => setFollowingList(res.following || []))
      .catch(() => null);
  }, [isInviteModalOpen, user]);

  useEffect(() => {
    if (!isInviteModalOpen || inviteTab !== 'direct' || !user) return;
    const timer = window.setTimeout(() => {
      setSearching(true);
      void apiSearchUsers(searchQuery)
        .then((res) => setSearchResults(res.users || []))
        .catch(() => setSearchResults([]))
        .finally(() => setSearching(false));
    }, 220);
    return () => window.clearTimeout(timer);
  }, [isInviteModalOpen, inviteTab, searchQuery, user]);

  const copyInviteUrl = async (code: string, keyId: string) => {
    const url = `${window.location.origin}${toLocalePath(`/invite/streak/${code}`)}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedKey(keyId);
      window.setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      setFeedback({
        type: 'error',
        text: t('friendStreaks.copiedLinkFallback', { url }),
      });
    }
  };

  const handleCreateDirectInvite = async (targetUserId: string, targetName: string) => {
    setBusyKey(`invite-${targetUserId}`);
    setFeedback(null);
    try {
      const res = await apiCreateFriendStreakInvite(targetUserId);
      setFeedback({
        type: 'success',
        text: res.alreadyPending
          ? t('friendStreaks.inviteAlreadyPending', { name: targetName })
          : t('friendStreaks.inviteSent', { name: targetName }),
      });
      await loadHub();
    } catch (err: any) {
      setFeedback({
        type: 'error',
        text: err?.message || t('friendStreaks.inviteError'),
      });
    } finally {
      setBusyKey(null);
    }
  };

  const handleGenerateQuickLink = async () => {
    setBusyKey('quick-link');
    setFeedback(null);
    try {
      const res = await apiCreateFriendStreakInvite();
      const url = `${window.location.origin}${toLocalePath(`/invite/streak/${res.invite.inviteCode}`)}`;
      setGeneratedLink(url);
      await loadHub();
    } catch (err: any) {
      setFeedback({
        type: 'error',
        text: err?.message || t('friendStreaks.quickLinkError'),
      });
    } finally {
      setBusyKey(null);
    }
  };

  const handleRespondInvite = async (
    inviteId: string,
    decision: 'accept' | 'decline' | 'cancel'
  ) => {
    setBusyKey(`resp-${inviteId}-${decision}`);
    setFeedback(null);
    try {
      const res = await apiRespondFriendStreakInvite({ inviteId, decision });
      if (decision === 'accept') {
        setFeedback({
          type: 'success',
          text: res.alreadyConnected
            ? t('friendStreaks.alreadyConnectedMsg')
            : t('friendStreaks.connectedSuccessMsg'),
        });
      }
      await loadHub();
    } catch (err: any) {
      setFeedback({
        type: 'error',
        text: err?.message || t('friendStreaks.respondError'),
      });
    } finally {
      setBusyKey(null);
    }
  };

  const handleNudge = async (pair: FriendStreakPair) => {
    setBusyKey(`nudge-${pair.pairId}`);
    setFeedback(null);
    try {
      await apiNudgeFriendStreak(pair.pairId);
      setFeedback({
        type: 'success',
        text: t('friendStreaks.nudgedSuccess', { name: pair.partner.displayName }),
      });
      await loadHub();
    } catch (err: any) {
      setFeedback({
        type: 'error',
        text: err?.message || t('friendStreaks.nudgeError'),
      });
    } finally {
      setBusyKey(null);
    }
  };

  const handleRescue = async (pair: FriendStreakPair) => {
    setBusyKey(`rescue-${pair.pairId}`);
    setFeedback(null);
    try {
      const res = await apiRescueFriendStreak(pair.pairId);
      setFeedback({
        type: 'success',
        text: t('friendStreaks.rescuedSuccess', {
          name: pair.partner.displayName,
          remaining: res.remainingFreezes,
        }),
      });
      await Promise.all([loadHub(), syncStudyStatsFromCloud()]);
    } catch (err: any) {
      setFeedback({
        type: 'error',
        text: err?.message || t('friendStreaks.rescueError'),
      });
    } finally {
      setBusyKey(null);
    }
  };

  const handleEndPair = async (pairId: string) => {
    setBusyKey(`end-${pairId}`);
    setFeedback(null);
    try {
      await apiEndFriendStreak(pairId);
      setConfirmEndPairId(null);
      await loadHub();
    } catch (err: any) {
      setFeedback({
        type: 'error',
        text: err?.message || t('friendStreaks.endError'),
      });
    } finally {
      setBusyKey(null);
    }
  };

  if (!user) {
    return (
      <div className="bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200/90 dark:border-slate-700/80 p-8 text-center space-y-3">
        <div className="w-11 h-11 rounded-2xl bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800/70 text-teal-700 dark:text-teal-400 flex items-center justify-center mx-auto">
          <Users className="w-5 h-5" />
        </div>
        <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
          {t('friendStreaks.guestTitle')}
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
          {t('friendStreaks.guestDesc')}
        </p>
        <button
          type="button"
          onClick={() => openAuthModal('login')}
          className="px-5 py-2.5 min-h-[42px] text-xs font-bold text-white bg-teal-700 hover:bg-teal-800 rounded-xl cursor-pointer transition-colors"
        >
          {t('friendStreaks.loginNow')}
        </button>
      </div>
    );
  }

  if (loading && !hub) {
    return (
      <div className="bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200/90 dark:border-slate-700/80 p-8 flex items-center justify-center gap-2 text-xs text-slate-500 dark:text-slate-400">
        <Loader2 className="w-4 h-4 animate-spin text-teal-700 dark:text-teal-400" />
        <span>{t('friendStreaks.loadingHub')}</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white dark:bg-[#131c2e] rounded-2xl border border-rose-200 dark:border-rose-800/70 p-6 text-center space-y-2.5">
        <AlertCircle className="w-7 h-7 text-rose-600 dark:text-rose-400 mx-auto" />
        <p className="text-xs font-semibold text-rose-800 dark:text-rose-300">{error}</p>
        <button
          type="button"
          onClick={() => void loadHub()}
          className="px-4 py-2 text-xs font-bold text-rose-700 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/45 hover:bg-rose-100 border border-rose-200 dark:border-rose-800/70 rounded-xl cursor-pointer"
        >
          {t('friendStreaks.retry')}
        </button>
      </div>
    );
  }

  if (hub && !hub.tableReady) {
    return (
      <div className="bg-white dark:bg-[#131c2e] rounded-2xl border border-amber-200 dark:border-amber-800/70 p-6 space-y-2 text-xs sm:text-sm text-amber-900 dark:text-amber-200">
        <div className="flex items-center gap-2 font-bold text-base">
          <AlertCircle className="w-5 h-5 text-amber-600 shrink-0" />
          <span>{t('friendStreaks.tableMissingTitle')}</span>
        </div>
        <p className="text-amber-800 dark:text-amber-300 leading-relaxed">
          {t('friendStreaks.tableMissingDescBefore')}{' '}
          <code className="font-mono font-bold bg-amber-50 dark:bg-amber-950/40 px-1.5 py-0.5 rounded border border-amber-200 dark:border-amber-800/70">
            docs/supabase_friend_streak_notifications_migration.sql
          </code>{' '}
          {t('friendStreaks.tableMissingDescAfter')}
        </p>
      </div>
    );
  }

  const freeze = hub?.freezeState || {
    streakFreezes: 1,
    maxFreezes: 2,
    freezeRechargeDays: 0,
    rechargeTarget: 10,
    frozenDates: [],
  };
  const activePairs = hub?.activePairs || [];
  const incomingInvites = hub?.incomingInvites || [];
  const outgoingInvites = hub?.outgoingInvites || [];
  const maxSlots = hub?.maxSlots || 6;
  const emptySlotsCount = Math.max(0, maxSlots - activePairs.length);

  const connectedPartnerIds = new Set(activePairs.map((p) => p.partner.id));
  const pendingInviteeIds = new Set(
    outgoingInvites.map((i) => i.invitee?.id).filter(Boolean) as string[]
  );

  const rechargePct = Math.min(
    100,
    Math.round((freeze.freezeRechargeDays / Math.max(1, freeze.rechargeTarget)) * 100)
  );

  return (
    <div className="space-y-4">
      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`px-4 py-3 rounded-xl border text-xs font-semibold flex items-center justify-between gap-2 ${
            feedback.type === 'success'
              ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800/70 text-emerald-800 dark:text-emerald-300'
              : 'bg-rose-50 dark:bg-rose-950/45 border-rose-200 dark:border-rose-800/70 text-rose-800 dark:text-rose-300'
          }`}
        >
          <span>{feedback.text}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="p-1 rounded-lg hover:bg-black/5 cursor-pointer shrink-0"
            aria-label={t('friendStreaks.closeAria')}
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* 1. Streak Freeze Inventory Card */}
      <div className="bg-white dark:bg-[#131c2e] rounded-2xl border border-sky-200/90 dark:border-sky-800/70 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5 min-w-0">
          <div className="w-11 h-11 rounded-2xl bg-sky-50 dark:bg-sky-950/45 border border-sky-200 dark:border-sky-800/70 text-sky-600 flex items-center justify-center shrink-0">
            <Snowflake className="w-6 h-6" />
          </div>
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-slate-100">
                {t('friendStreaks.freezeInventoryTitle')}
              </h2>
              <span className="text-xs font-extrabold text-sky-700 dark:text-sky-300 tabular-nums">
                {t('friendStreaks.freezeInventoryCount', {
                  count: freeze.streakFreezes,
                  max: freeze.maxFreezes,
                })}
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              {t('friendStreaks.freezeInventoryDesc')}
            </p>
          </div>
        </div>

        <div className="sm:w-56 shrink-0 space-y-2 bg-sky-50/70 dark:bg-sky-950/45 border border-sky-200/70 dark:border-sky-800/70 rounded-xl p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold text-sky-900 dark:text-sky-100">
              {t('friendStreaks.freezeEquipped')}
            </span>
            <div className="flex items-center gap-1.5">
              {[0, 1].map((idx) => (
                <span
                  key={idx}
                  className={`w-6 h-6 rounded-lg border flex items-center justify-center ${
                    idx < freeze.streakFreezes
                      ? 'bg-sky-500 border-sky-600 text-white shadow-2xs'
                      : 'bg-white dark:bg-[#131c2e] border-sky-200 dark:border-sky-800/70 text-sky-200'
                  }`}
                >
                  <Snowflake className="w-3.5 h-3.5" />
                </span>
              ))}
            </div>
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between text-[11px] text-sky-800 dark:text-sky-300 tabular-nums">
              <span>{t('friendStreaks.freezeRechargeLabel')}</span>
              <span className="font-bold">
                {freeze.streakFreezes >= freeze.maxFreezes
                  ? t('friendStreaks.freezeFull')
                  : t('friendStreaks.freezeRechargeDays', {
                      days: freeze.freezeRechargeDays,
                      target: freeze.rechargeTarget,
                    })}
              </span>
            </div>
            <div className="h-1.5 w-full bg-white dark:bg-[#131c2e] rounded-full overflow-hidden border border-sky-200/70 dark:border-sky-800/70">
              <div
                className="h-full bg-sky-500 transition-all duration-200"
                style={{
                  width: `${
                    freeze.streakFreezes >= freeze.maxFreezes ? 100 : rechargePct
                  }%`,
                }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* 2. Incoming Invites */}
      {incomingInvites.length > 0 && (
        <div className="bg-white dark:bg-[#131c2e] rounded-2xl border border-orange-200 dark:border-orange-800/70 p-4 space-y-3">
          <div className="flex items-center gap-2 text-xs font-extrabold text-orange-900 dark:text-orange-200">
            <UserPlus className="w-4 h-4 text-orange-500" />
            <span>{t('friendStreaks.incomingTitle', { count: incomingInvites.length })}</span>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {incomingInvites.map((inv) => (
              <div
                key={inv.id}
                className="py-2.5 first:pt-0 last:pb-0 flex flex-wrap items-center justify-between gap-3"
              >
                <Link
                  to={toLocalePath(`/u/${inv.inviter.id}`)}
                  className="flex items-center gap-2.5 min-w-0"
                >
                  <UserAvatar
                    name={inv.inviter.displayName}
                    avatarUrl={inv.inviter.avatarUrl}
                    sizeClass="w-9 h-9"
                    textSizeClass="text-xs"
                  />
                  <div className="min-w-0">
                    <div className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                      {inv.inviter.displayName}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {t('friendStreaks.incomingSubtitle')}
                    </div>
                  </div>
                </Link>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={busyKey === `resp-${inv.id}-accept`}
                    onClick={() => void handleRespondInvite(inv.id, 'accept')}
                    className="px-3 py-1.5 min-h-[38px] text-xs font-bold text-white bg-teal-700 hover:bg-teal-800 rounded-xl cursor-pointer disabled:opacity-50"
                  >
                    {t('friendStreaks.accept')}
                  </button>
                  <button
                    type="button"
                    disabled={busyKey === `resp-${inv.id}-decline`}
                    onClick={() => void handleRespondInvite(inv.id, 'decline')}
                    className="px-3 py-1.5 min-h-[38px] text-xs font-semibold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl cursor-pointer disabled:opacity-50"
                  >
                    {t('friendStreaks.decline')}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 3. Active Friend Streaks Grid (Max 6 Slots) */}
      <div className="bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200/90 dark:border-slate-700/80 p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <Flame className="w-4 h-4 text-orange-500" />
              <span>
                {t('friendStreaks.sectionTitle', { active: activePairs.length, max: maxSlots })}
              </span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {t('friendStreaks.sectionDesc')}
            </p>
          </div>

          {activePairs.length < maxSlots && (
            <button
              type="button"
              onClick={() => {
                setGeneratedLink(null);
                setInviteTab('direct');
                setIsInviteModalOpen(true);
              }}
              className="px-3.5 py-2 min-h-[40px] text-xs font-bold text-white bg-teal-700 hover:bg-teal-800 rounded-xl inline-flex items-center gap-1.5 cursor-pointer transition-colors shrink-0"
            >
              <UserPlus className="w-4 h-4" />
              <span>{t('friendStreaks.inviteBtn')}</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {activePairs.map((pair) => {
            const isConfirmingEnd = confirmEndPairId === pair.pairId;
            return (
              <div
                key={pair.pairId}
                className={`rounded-2xl border p-4 space-y-3 transition-colors ${
                  pair.isActiveToday
                    ? 'border-orange-200 bg-orange-50/35 dark:bg-orange-950/45'
                    : 'border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#131c2e]'
                }`}
              >
                {/* Partner & Pair Flame */}
                <div className="flex items-start justify-between gap-3">
                  <Link
                    to={toLocalePath(`/u/${pair.partner.id}`)}
                    className="flex items-center gap-3 min-w-0 flex-1 group"
                  >
                    <UserAvatar
                      name={pair.partner.displayName}
                      avatarUrl={pair.partner.avatarUrl}
                      sizeClass="w-11 h-11"
                      textSizeClass="text-sm"
                      className="border border-slate-200 dark:border-slate-700/80"
                    />
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-slate-900 dark:text-slate-100 group-hover:text-teal-800 truncate">
                        {pair.partner.displayName}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
                        {t('friendStreaks.partnerStats', {
                          streak: pair.partner.currentStreak,
                          longest: pair.longestPairStreak,
                        })}
                      </div>
                    </div>
                  </Link>

                  <div
                    className={`px-2.5 py-1.5 rounded-xl border flex items-center gap-1.5 tabular-nums shrink-0 ${
                      pair.isActiveToday
                        ? 'bg-orange-500 border-orange-500 text-white'
                        : pair.pairStreak > 0
                        ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800/70 text-amber-800 dark:text-amber-300'
                        : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700/80 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <Flame
                      className={`w-4 h-4 ${
                        pair.isActiveToday ? 'text-white fill-amber-200' : ''
                      }`}
                    />
                    <span className="text-sm font-black leading-none">{pair.pairStreak}</span>
                  </div>
                </div>

                {/* Today Status Row */}
                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  <div
                    className={`px-2.5 py-1.5 rounded-xl border flex items-center gap-1.5 ${
                      pair.viewerStudiedToday
                        ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800/70 text-emerald-800 dark:text-emerald-300 font-semibold'
                        : pair.viewerFrozenToday
                        ? 'bg-sky-50 dark:bg-sky-950/45 border-sky-200 dark:border-sky-800/70 text-sky-800 dark:text-sky-300 font-semibold'
                        : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700/80 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {pair.viewerStudiedToday ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    ) : pair.viewerFrozenToday ? (
                      <Snowflake className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                    ) : (
                      <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    )}
                    <span className="truncate">
                      {t('friendStreaks.youLabel')}{' '}
                      {pair.viewerStudiedToday
                        ? t('friendStreaks.statusStudied')
                        : pair.viewerFrozenToday
                        ? t('friendStreaks.statusFrozen')
                        : t('friendStreaks.statusPending')}
                    </span>
                  </div>

                  <div
                    className={`px-2.5 py-1.5 rounded-xl border flex items-center gap-1.5 ${
                      pair.partner.studiedToday
                        ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800/70 text-emerald-800 dark:text-emerald-300 font-semibold'
                        : pair.partner.frozenToday
                        ? 'bg-sky-50 dark:bg-sky-950/45 border-sky-200 dark:border-sky-800/70 text-sky-800 dark:text-sky-300 font-semibold'
                        : 'bg-amber-50/70 dark:bg-amber-950/40 border-amber-200/80 dark:border-amber-800/70 text-amber-800 dark:text-amber-300'
                    }`}
                  >
                    {pair.partner.studiedToday ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    ) : pair.partner.frozenToday ? (
                      <Snowflake className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                    ) : (
                      <Clock className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                    )}
                    <span className="truncate">
                      {t('friendStreaks.partnerLabel')}{' '}
                      {pair.partner.studiedToday
                        ? t('friendStreaks.statusStudied')
                        : pair.partner.frozenToday
                        ? t('friendStreaks.statusFrozen')
                        : t('friendStreaks.statusNotStudied')}
                    </span>
                  </div>
                </div>

                {pair.rescueReason && (
                  <p className="text-[11px] font-medium text-sky-800 dark:text-sky-300 bg-sky-50 dark:bg-sky-950/45 border border-sky-200/80 dark:border-sky-800/70 rounded-xl px-2.5 py-1.5 flex items-center gap-1.5">
                    <Shield className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                    <span>{pair.rescueReason}</span>
                  </p>
                )}

                {/* Action Buttons */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-100 dark:border-slate-800">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {!pair.partner.studiedToday && !pair.partner.frozenToday && (
                      <button
                        type="button"
                        disabled={!pair.canNudge || busyKey === `nudge-${pair.pairId}`}
                        onClick={() => void handleNudge(pair)}
                        className="px-2.5 py-1.5 min-h-[36px] text-xs font-bold rounded-xl border border-amber-200 dark:border-amber-800/70 bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 text-amber-900 dark:text-amber-200 disabled:opacity-50 inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                      >
                        <BellRing className="w-3.5 h-3.5" />
                        <span>
                          {pair.nudgedToday
                            ? t('friendStreaks.nudgedToday')
                            : t('friendStreaks.nudgeBtn')}
                        </span>
                      </button>
                    )}

                    {pair.canRescue && (
                      <button
                        type="button"
                        disabled={busyKey === `rescue-${pair.pairId}`}
                        onClick={() => void handleRescue(pair)}
                        className="px-2.5 py-1.5 min-h-[36px] text-xs font-bold rounded-xl border border-sky-300 bg-sky-600 hover:bg-sky-700 text-white disabled:opacity-50 inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                      >
                        <Snowflake className="w-3.5 h-3.5" />
                        <span>{t('friendStreaks.rescueBtn')}</span>
                      </button>
                    )}
                  </div>

                  {isConfirmingEnd ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={busyKey === `end-${pair.pairId}`}
                        onClick={() => void handleEndPair(pair.pairId)}
                        className="px-2.5 py-1 text-[11px] font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-lg cursor-pointer"
                      >
                        {t('friendStreaks.confirmEnd')}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmEndPairId(null)}
                        className="px-2 py-1 text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg cursor-pointer"
                      >
                        {t('friendStreaks.cancel')}
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmEndPairId(pair.pairId)}
                      className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 rounded-xl cursor-pointer transition-colors"
                      title={t('friendStreaks.endTooltip')}
                      aria-label={t('friendStreaks.endTooltip')}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}

          {/* Empty Invite Slots up to 6 */}
          {Array.from({ length: emptySlotsCount }).map((_, idx) => (
            <button
              key={`empty-slot-${idx}`}
              type="button"
              onClick={() => {
                setGeneratedLink(null);
                setInviteTab('direct');
                setIsInviteModalOpen(true);
              }}
              className="rounded-2xl border-2 border-dashed border-slate-200 dark:border-slate-700/80 hover:border-teal-400 hover:bg-teal-50/40 dark:hover:bg-teal-950/60 p-5 min-h-[124px] flex flex-col items-center justify-center gap-2 text-slate-500 dark:text-slate-400 hover:text-teal-800 dark:hover:text-teal-300 transition-colors cursor-pointer group"
            >
              <div className="w-9 h-9 rounded-full bg-slate-100 dark:bg-slate-800 group-hover:bg-teal-100 text-slate-500 dark:text-slate-400 group-hover:text-teal-700 flex items-center justify-center transition-colors">
                <Plus className="w-4 h-4" />
              </div>
              <span className="text-xs font-bold">{t('friendStreaks.emptySlotText')}</span>
              <span className="text-[11px] text-slate-400 tabular-nums">
                {t('friendStreaks.emptySlotCount', {
                  index: activePairs.length + idx + 1,
                  max: maxSlots,
                })}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* 4. Outgoing Invites */}
      {outgoingInvites.length > 0 && (
        <div className="bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200/90 dark:border-slate-700/80 p-4 space-y-2.5">
          <h3 className="text-xs font-extrabold text-slate-700 dark:text-slate-200">
            {t('friendStreaks.outgoingTitle', { count: outgoingInvites.length })}
          </h3>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {outgoingInvites.map((inv) => (
              <div
                key={inv.id}
                className="py-2 first:pt-0 last:pb-0 flex flex-wrap items-center justify-between gap-2 text-xs"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  {inv.invitee ? (
                    <>
                      <UserAvatar
                        name={inv.invitee.displayName}
                        avatarUrl={inv.invitee.avatarUrl}
                        sizeClass="w-8 h-8"
                        textSizeClass="text-[11px]"
                      />
                      <div className="min-w-0">
                        <div className="font-bold text-slate-900 dark:text-slate-100 truncate">
                          {inv.invitee.displayName}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {t('friendStreaks.awaitingAccept')}
                        </div>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="w-8 h-8 rounded-full bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800/70 text-teal-700 dark:text-teal-400 flex items-center justify-center shrink-0">
                        <Link2 className="w-3.5 h-3.5" />
                      </div>
                      <div>
                        <div className="font-bold text-slate-900 dark:text-slate-100">
                          {t('friendStreaks.quickLinkTitle')}
                        </div>
                        <div className="text-[11px] text-slate-400 font-mono">
                          {toLocalePath(`/invite/streak/${inv.inviteCode}`)}
                        </div>
                      </div>
                    </>
                  )}
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => void copyInviteUrl(inv.inviteCode, inv.id)}
                    className="px-2.5 py-1.5 min-h-[34px] text-[11px] font-semibold text-teal-800 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/50 border border-teal-200 dark:border-teal-800/70 rounded-lg inline-flex items-center gap-1 cursor-pointer"
                  >
                    {copiedKey === inv.id ? (
                      <>
                        <Check className="w-3 h-3" />
                        <span>{t('friendStreaks.copiedShort')}</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>{t('friendStreaks.copyLinkShort')}</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    disabled={busyKey === `resp-${inv.id}-cancel`}
                    onClick={() => void handleRespondInvite(inv.id, 'cancel')}
                    className="px-2.5 py-1.5 min-h-[34px] text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg cursor-pointer"
                  >
                    {t('friendStreaks.cancel')}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Invite Friend Modal */}
      {isInviteModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-900/50 backdrop-blur-xs"
          onClick={() => setIsInviteModalOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label={t('friendStreaks.modalAria')}
        >
          <div
            className="w-full sm:max-w-lg bg-white dark:bg-[#131c2e] rounded-t-3xl sm:rounded-2xl border border-slate-200 dark:border-slate-700/80 shadow-2xl flex flex-col max-h-[85vh] overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
              <div>
                <h2 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-slate-100">
                  {t('friendStreaks.modalTitle')}
                </h2>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                  {t('friendStreaks.modalConnectedCount', {
                    active: activePairs.length,
                    max: maxSlots,
                  })}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsInviteModalOpen(false)}
                className="p-2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl cursor-pointer"
                aria-label={t('friendStreaks.closeAria')}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="px-4 pt-3 pb-2 border-b border-slate-100 dark:border-slate-800 grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => setInviteTab('direct')}
                className={`py-2 text-xs font-bold rounded-xl border cursor-pointer transition-colors ${
                  inviteTab === 'direct'
                    ? 'bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300 border-teal-200 dark:border-teal-800/70'
                    : 'bg-white dark:bg-[#131c2e] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700/80 hover:bg-slate-50 dark:hover:bg-slate-800/70'
                }`}
              >
                {t('friendStreaks.tabDirect')}
              </button>
              <button
                type="button"
                onClick={() => setInviteTab('link')}
                className={`py-2 text-xs font-bold rounded-xl border cursor-pointer transition-colors ${
                  inviteTab === 'link'
                    ? 'bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300 border-teal-200 dark:border-teal-800/70'
                    : 'bg-white dark:bg-[#131c2e] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700/80 hover:bg-slate-50 dark:hover:bg-slate-800/70'
                }`}
              >
                {t('friendStreaks.tabLink')}
              </button>
            </div>

            <div className="p-4 overflow-y-auto space-y-3">
              {inviteTab === 'direct' ? (
                <>
                  <div className="relative">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder={t('friendStreaks.searchPlaceholder')}
                      className="w-full pl-9 pr-3 py-2.5 text-sm bg-slate-50 dark:bg-slate-900 focus:bg-white dark:focus:bg-slate-900 border border-slate-200 dark:border-slate-700/80 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-700/20 focus:border-teal-700"
                    />
                  </div>

                  {!searchQuery.trim() && followingList.length > 0 && (
                    <div className="space-y-1.5">
                      <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                        {t('friendStreaks.followingSection')}
                      </p>
                      <div className="border border-slate-200 dark:border-slate-700/80 rounded-xl divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden">
                        {followingList.slice(0, 6).map((person) => {
                          const isConnected = connectedPartnerIds.has(person.id);
                          const isPending = pendingInviteeIds.has(person.id);
                          return (
                            <div
                              key={person.id}
                              className="px-3.5 py-2.5 flex items-center justify-between gap-2"
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <UserAvatar
                                  name={person.displayName}
                                  avatarUrl={person.avatarUrl}
                                  sizeClass="w-8 h-8"
                                  textSizeClass="text-[11px]"
                                />
                                <span className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                                  {person.displayName}
                                </span>
                              </div>
                              <button
                                type="button"
                                disabled={
                                  isConnected ||
                                  isPending ||
                                  busyKey === `invite-${person.id}`
                                }
                                onClick={() =>
                                  void handleCreateDirectInvite(person.id, person.displayName)
                                }
                                className="px-3 py-1.5 min-h-[34px] text-[11px] font-bold rounded-lg border cursor-pointer disabled:opacity-50 shrink-0 bg-teal-700 hover:bg-teal-800 text-white border-teal-700"
                              >
                                {isConnected
                                  ? t('friendStreaks.badgeConnected')
                                  : isPending
                                  ? t('friendStreaks.badgeInvited')
                                  : t('friendStreaks.inviteShort')}
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                      {t('friendStreaks.communitySection')}
                    </p>
                    {searching ? (
                      <div className="py-6 flex items-center justify-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <Loader2 className="w-4 h-4 animate-spin text-teal-700 dark:text-teal-400" />
                        <span>{t('friendStreaks.searchingUsers')}</span>
                      </div>
                    ) : searchResults.length === 0 ? (
                      <div className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
                        {t('friendStreaks.noUsersFound')}
                      </div>
                    ) : (
                      <div className="border border-slate-200 dark:border-slate-700/80 rounded-xl divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden">
                        {searchResults.map((person) => {
                          const isConnected = connectedPartnerIds.has(person.id);
                          const isPending = pendingInviteeIds.has(person.id);
                          return (
                            <div
                              key={person.id}
                              className="px-3.5 py-2.5 flex items-center justify-between gap-2"
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <UserAvatar
                                  name={person.displayName}
                                  avatarUrl={person.avatarUrl}
                                  sizeClass="w-8 h-8"
                                  textSizeClass="text-[11px]"
                                />
                                <span className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                                  {person.displayName}
                                </span>
                              </div>
                              <button
                                type="button"
                                disabled={
                                  isConnected ||
                                  isPending ||
                                  busyKey === `invite-${person.id}`
                                }
                                onClick={() =>
                                  void handleCreateDirectInvite(person.id, person.displayName)
                                }
                                className="px-3 py-1.5 min-h-[34px] text-[11px] font-bold rounded-lg border cursor-pointer disabled:opacity-50 shrink-0 bg-teal-700 hover:bg-teal-800 text-white border-teal-700 inline-flex items-center gap-1"
                              >
                                <Send className="w-3 h-3" />
                                <span>
                                  {isConnected
                                    ? t('friendStreaks.badgeConnected')
                                    : isPending
                                    ? t('friendStreaks.badgeInvited')
                                    : t('friendStreaks.sendInvite')}
                                </span>
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </>
              ) : (
                <div className="space-y-3 py-2">
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {t('friendStreaks.quickLinkDesc')}
                  </p>

                  {!generatedLink ? (
                    <button
                      type="button"
                      disabled={busyKey === 'quick-link'}
                      onClick={() => void handleGenerateQuickLink()}
                      className="w-full py-2.5 min-h-[42px] text-xs font-bold text-white bg-teal-700 hover:bg-teal-800 rounded-xl inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                    >
                      <Link2 className="w-4 h-4" />
                      <span>
                        {busyKey === 'quick-link'
                          ? t('friendStreaks.creatingLink')
                          : t('friendStreaks.createLinkNow')}
                      </span>
                    </button>
                  ) : (
                    <div className="p-3 bg-teal-50/70 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800/70 rounded-xl space-y-2.5">
                      <div className="text-xs font-mono text-teal-950 dark:text-teal-100 break-all bg-white dark:bg-[#131c2e] p-2.5 rounded-lg border border-teal-200/80 dark:border-teal-800/70">
                        {generatedLink}
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          await navigator.clipboard.writeText(generatedLink);
                          setCopiedKey('modal-link');
                          window.setTimeout(() => setCopiedKey(null), 2000);
                        }}
                        className="w-full py-2 min-h-[38px] text-xs font-bold text-white bg-teal-700 hover:bg-teal-800 rounded-xl inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        {copiedKey === 'modal-link' ? (
                          <>
                            <Check className="w-4 h-4" />
                            <span>{t('friendStreaks.copiedInviteLink')}</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-4 h-4" />
                            <span>{t('friendStreaks.copyInviteLink')}</span>
                          </>
                        )}
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
