import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Flame,
  Loader2,
  LogIn,
  Users,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';
import { useLocale } from '../context/LocaleContext';
import {
  apiGetFriendStreakInvitePreview,
  apiRespondFriendStreakInvite,
  FriendStreakInvitePreview,
} from '../services/friendStreakService';
import { UserAvatar } from '../components/UserAvatar';

export const StreakInvitePage: React.FC = () => {
  const { t } = useTranslation('social');
  const { toLocalePath } = useLocale();
  const { code } = useParams<{ code: string }>();
  const navigate = useNavigate();
  const { user, openAuthModal } = useAuth();

  const [preview, setPreview] = useState<FriendStreakInvitePreview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [accepting, setAccepting] = useState(false);
  const [accepted, setAccepted] = useState(false);

  const loadPreview = useCallback(async () => {
    if (!code) {
      setError(t('streakInvite.invalidCode'));
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await apiGetFriendStreakInvitePreview(code);
      setPreview(res);
    } catch (err: any) {
      setError(err?.message || t('streakInvite.notFound'));
    } finally {
      setLoading(false);
    }
  }, [code, t]);

  useEffect(() => {
    void loadPreview();
  }, [loadPreview, user?.id]);

  const handleAccept = async () => {
    if (!code) return;
    if (!user) {
      openAuthModal('login');
      return;
    }
    setAccepting(true);
    setError(null);
    try {
      await apiRespondFriendStreakInvite({
        inviteCode: code,
        decision: 'accept',
      });
      setAccepted(true);
      window.setTimeout(() => {
        navigate(toLocalePath('/leaderboard?tab=friends'));
      }, 900);
    } catch (err: any) {
      setError(err?.message || t('streakInvite.acceptError'));
    } finally {
      setAccepting(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-lg mx-auto bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200 dark:border-slate-700/80 p-10 flex flex-col items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
        <Loader2 className="w-6 h-6 animate-spin text-teal-700 dark:text-teal-400" />
        <span>{t('streakInvite.loading')}</span>
      </div>
    );
  }

  const inv = preview?.invite;

  if (!preview?.tableReady || !inv) {
    return (
      <div className="max-w-lg mx-auto bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200 dark:border-slate-700/80 p-8 text-center space-y-4">
        <AlertCircle className="w-9 h-9 text-rose-500 mx-auto" />
        <h1 className="text-base font-bold text-slate-900 dark:text-slate-100">
          {t('streakInvite.errorTitle')}
        </h1>
        <p className="text-xs text-slate-600 dark:text-slate-300">
          {error || t('streakInvite.errorFallback')}
        </p>
        <Link
          to={toLocalePath('/leaderboard?tab=friends')}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-teal-700 hover:bg-teal-800 rounded-xl"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>{t('streakInvite.backToFriends')}</span>
        </Link>
      </div>
    );
  }

  return (
    <section className="max-w-lg mx-auto bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200/90 dark:border-slate-700/80 p-6 sm:p-8 text-center space-y-5">
      <div className="w-12 h-12 rounded-2xl bg-orange-50 dark:bg-orange-950/45 border border-orange-200 text-orange-500 flex items-center justify-center mx-auto">
        <Flame className="w-6 h-6 fill-orange-400" />
      </div>

      <div className="flex flex-col items-center gap-2.5">
        <UserAvatar
          name={inv.inviter.displayName}
          avatarUrl={inv.inviter.avatarUrl}
          sizeClass="w-16 h-16"
          textSizeClass="text-lg"
          className="ring-4 ring-orange-50"
        />
        <div className="space-y-1">
          <h1 className="text-lg font-extrabold text-slate-900 dark:text-slate-100">
            {t('streakInvite.invitedByTitle', { name: inv.inviter.displayName })}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {t('streakInvite.inviterCurrentStreak', { name: inv.inviter.displayName })}{' '}
            <strong className="text-orange-600">
              {t('streakInvite.daysCount', { count: inv.inviter.currentStreak })}
            </strong>
          </p>
        </div>
      </div>

      {error && (
        <div className="px-3 py-2 rounded-xl bg-rose-50 dark:bg-rose-950/45 border border-rose-200 dark:border-rose-800/70 text-xs font-semibold text-rose-700 dark:text-rose-400">
          {error}
        </div>
      )}

      {accepted ? (
        <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800/70 text-emerald-800 dark:text-emerald-300 text-xs font-bold flex items-center justify-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          <span>{t('streakInvite.acceptedRedirect')}</span>
        </div>
      ) : inv.isOwnInvite ? (
        <div className="space-y-3">
          <p className="text-xs text-slate-600 dark:text-slate-300">
            {t('streakInvite.ownInviteDesc')}
          </p>
          <Link
            to={toLocalePath('/leaderboard?tab=friends')}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-bold text-white bg-teal-700 hover:bg-teal-800 rounded-xl"
          >
            <Users className="w-4 h-4" />
            <span>{t('streakInvite.manageFriendsBtn')}</span>
          </Link>
        </div>
      ) : inv.alreadyConnected ? (
        <div className="space-y-3">
          <p className="text-xs font-semibold text-teal-800 dark:text-teal-300">
            {t('streakInvite.alreadyConnectedDesc')}
          </p>
          <Link
            to={toLocalePath('/leaderboard?tab=friends')}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-bold text-white bg-teal-700 hover:bg-teal-800 rounded-xl"
          >
            <span>{t('streakInvite.viewFriendsBtn')}</span>
          </Link>
        </div>
      ) : inv.status !== 'pending' ? (
        <div className="space-y-3">
          <p className="text-xs text-amber-800 dark:text-amber-300 font-semibold">
            {inv.status === 'expired'
              ? t('streakInvite.statusExpired')
              : t('streakInvite.statusUsedOrCanceled')}
          </p>
          <Link
            to={toLocalePath('/leaderboard?tab=friends')}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-teal-800 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800/70 rounded-xl"
          >
            <span>{t('streakInvite.backToFriends')}</span>
          </Link>
        </div>
      ) : inv.isTargetedToOther ? (
        <p className="text-xs font-semibold text-amber-800 dark:text-amber-300">
          {t('streakInvite.targetedToOther')}
        </p>
      ) : inv.viewerSlotsFull ? (
        <div className="space-y-3">
          <p className="text-xs font-semibold text-amber-800 dark:text-amber-300">
            {t('streakInvite.slotsFull')}
          </p>
          <Link
            to={toLocalePath('/leaderboard?tab=friends')}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-teal-700 rounded-xl"
          >
            <span>{t('streakInvite.openFriendsBtn')}</span>
          </Link>
        </div>
      ) : !user ? (
        <button
          type="button"
          onClick={() => openAuthModal('login')}
          className="w-full py-3 min-h-[44px] text-xs font-bold text-white bg-teal-700 hover:bg-teal-800 rounded-xl inline-flex items-center justify-center gap-2 cursor-pointer"
        >
          <LogIn className="w-4 h-4" />
          <span>{t('streakInvite.loginToAccept')}</span>
        </button>
      ) : (
        <button
          type="button"
          disabled={accepting}
          onClick={() => void handleAccept()}
          className="w-full py-3 min-h-[44px] text-xs font-bold text-white bg-teal-700 hover:bg-teal-800 rounded-xl inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
        >
          <Flame className="w-4 h-4" />
          <span>
            {accepting
              ? t('streakInvite.connecting')
              : t('streakInvite.acceptBtn', { name: inv.inviter.displayName })}
          </span>
        </button>
      )}
    </section>
  );
};
