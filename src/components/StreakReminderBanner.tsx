import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Flame, ArrowRight, X } from 'lucide-react';
import {
  computeStreakMetrics,
  getLocalDateKey,
  loadLocalStudyStats,
  STUDY_STATS_UPDATED_EVENT,
} from '../services/studyStatsService';
import { useTranslation } from 'react-i18next';
import { useDecks } from '../context/DeckContext';
import { useVocab } from '../context/VocabContext';
import { useLocale } from '../context/LocaleContext';

export const StreakReminderBanner: React.FC = () => {
  const { t } = useTranslation('social');
  const { toLocalePath } = useLocale();
  const { getReviewCardsForFolder } = useDecks();
  const { totalDueCount: vocabDueCount } = useVocab();

  const [metrics, setMetrics] = useState(() =>
    computeStreakMetrics(loadLocalStudyStats())
  );
  const [localHour, setLocalHour] = useState(() => new Date().getHours());
  const [dismissed, setDismissed] = useState(() => {
    try {
      const todayKey = getLocalDateKey();
      return sessionStorage.getItem(`lk_streak_banner_dismissed_${todayKey}`) === '1';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const syncState = () => {
      setMetrics(computeStreakMetrics(loadLocalStudyStats()));
      setLocalHour(new Date().getHours());
    };
    syncState();
    const timer = window.setInterval(() => {
      setLocalHour(new Date().getHours());
    }, 60_000);
    window.addEventListener(STUDY_STATS_UPDATED_EVENT, syncState);
    window.addEventListener('storage', syncState);
    window.addEventListener('focus', syncState);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener(STUDY_STATS_UPDATED_EVENT, syncState);
      window.removeEventListener('storage', syncState);
      window.removeEventListener('focus', syncState);
    };
  }, []);

  useEffect(() => {
    if (
      !metrics.reminderEnabled ||
      metrics.currentStreak < 1 ||
      metrics.todayReviewed > 0 ||
      localHour < metrics.reminderHourVn
    ) {
      return;
    }
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    if (Notification.permission !== 'granted') return;

    const todayKey = getLocalDateKey();
    const sentKey = `lk_local_streak_notif_${todayKey}`;
    try {
      if (localStorage.getItem(sentKey) === '1') return;
      localStorage.setItem(sentKey, '1');
      new Notification(t('streakReminder.notifTitle'), {
        body: t('streakReminder.notifBody', { streak: metrics.currentStreak }),
        tag: `streak-reminder-${todayKey}`,
      });
    } catch {}
  }, [metrics.reminderEnabled, metrics.currentStreak, metrics.todayReviewed, metrics.reminderHourVn, localHour, t]);

  if (
    dismissed ||
    !metrics.reminderEnabled ||
    metrics.currentStreak < 1 ||
    metrics.todayReviewed > 0 ||
    localHour < 18
  ) {
    return null;
  }

  const kanjiDueCount = getReviewCardsForFolder('__ALL__', 'all', true).length;
  const targetPath = kanjiDueCount === 0 && vocabDueCount > 0 ? '/vocab' : '/decks';
  const totalDue = kanjiDueCount + vocabDueCount;

  const handleDismiss = () => {
    setDismissed(true);
    try {
      const todayKey = getLocalDateKey();
      sessionStorage.setItem(`lk_streak_banner_dismissed_${todayKey}`, '1');
    } catch {}
  };

  return (
    <div
      role="status"
      className="bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 rounded-2xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-amber-950 dark:text-amber-100"
    >
      <div className="flex items-start sm:items-center gap-3 min-w-0">
        <div className="w-9 h-9 rounded-xl bg-amber-100 dark:bg-amber-900/45 border border-amber-200 dark:border-amber-800/70 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0">
          <Flame className="w-4 h-4" />
        </div>
        <div className="min-w-0 space-y-0.5">
          <div className="text-xs sm:text-sm font-bold text-amber-950 dark:text-amber-100">
            {t('streakReminder.bannerTitlePrefix')}{' '}
            <span className="tabular-nums">{metrics.currentStreak}</span>{' '}
            {t('streakReminder.bannerTitleSuffix')}
          </div>
          <div className="text-[11px] sm:text-xs text-amber-800 dark:text-amber-300">
            {totalDue > 0
              ? t('streakReminder.dueSummary', {
                  total: totalDue,
                  kanji: kanjiDueCount,
                  vocab: vocabDueCount,
                })
              : t('streakReminder.dueFallback')}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
        <Link
          to={toLocalePath(targetPath)}
          className="min-h-[36px] px-3.5 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
        >
          <span>{t('streakReminder.cta')}</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
        <button
          type="button"
          onClick={handleDismiss}
          aria-label={t('streakReminder.dismissAria')}
          className="p-1.5 rounded-lg text-amber-700 dark:text-amber-300 hover:text-amber-950 dark:hover:text-amber-100 hover:bg-amber-100 dark:hover:bg-amber-900/50 transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
