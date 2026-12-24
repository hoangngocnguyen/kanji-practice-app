import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Flame,
  Trophy,
  CheckCircle2,
  Play,
  Target,
  Snowflake,
  Users,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';
import { useLocale } from '../context/LocaleContext';
import {
  computeStreakMetrics,
  getFlameStyle,
  loadLocalStudyStats,
  LocalStudyStats,
  setDailyStudyGoal,
  STUDY_STATS_UPDATED_EVENT,
  syncStudyStatsFromCloud,
} from '../services/studyStatsService';

const GOAL_PRESETS = [10, 20, 30, 50];

function getFlameLabelKey(streak: number, isActiveToday: boolean) {
  if (streak <= 0) return 'flameLabels.noStreak' as const;
  if (!isActiveToday) return 'flameLabels.pendingToday' as const;
  if (streak >= 30) return 'flameLabels.superConsistent' as const;
  if (streak >= 7) return 'flameLabels.onFire' as const;
  return 'flameLabels.active' as const;
}

export const HeaderStreakControl: React.FC = () => {
  const { t } = useTranslation('social');
  const { toLocalePath, stripPrefix } = useLocale();
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const barePath = stripPrefix(location.pathname);

  const [stats, setStats] = useState<LocalStudyStats>(() => loadLocalStudyStats());
  const [isPopoverOpen, setIsPopoverOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Live refresh when any SRS card or daily goal is updated
  useEffect(() => {
    const syncHandler = () => setStats(loadLocalStudyStats());
    window.addEventListener(STUDY_STATS_UPDATED_EVENT, syncHandler);
    return () => window.removeEventListener(STUDY_STATS_UPDATED_EVENT, syncHandler);
  }, []);

  // Global cloud sync as soon as user signs in or mounts anywhere in the app
  useEffect(() => {
    if (!user) return;
    void syncStudyStatsFromCloud().then((merged) => setStats(merged));
  }, [user]);

  // Close popover on route transitions
  useEffect(() => {
    setIsPopoverOpen(false);
  }, [location.pathname]);

  // Close popover on outside click or Escape
  useEffect(() => {
    if (!isPopoverOpen) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setIsPopoverOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsPopoverOpen(false);
    };
    document.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isPopoverOpen]);

  const metrics = useMemo(() => computeStreakMetrics(stats), [stats]);
  const flame = getFlameStyle(metrics.currentStreak, metrics.isStreakActiveToday);
  const flameLabel = t(getFlameLabelKey(metrics.currentStreak, metrics.isStreakActiveToday));

  const handleSelectGoal = (goal: number) => {
    const next = setDailyStudyGoal(goal);
    setStats(next);
  };

  // Trigger button styling tuned for compact Header harmony (mobile & desktop)
  const triggerTone =
    metrics.currentStreak <= 0
      ? 'bg-slate-100 dark:bg-slate-800 hover:bg-slate-200/80 dark:hover:bg-slate-700 border-slate-200/90 dark:border-slate-700/80 text-slate-600 dark:text-slate-300'
      : !metrics.isStreakActiveToday
      ? 'bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100/80 dark:hover:bg-amber-950/70 border-amber-200 dark:border-amber-800/70 text-amber-800 dark:text-amber-300'
      : metrics.currentStreak >= 30
      ? 'bg-rose-50 dark:bg-rose-950/45 hover:bg-rose-100 dark:hover:bg-rose-950/70 border-rose-200 dark:border-rose-800/70 text-rose-700 dark:text-rose-400'
      : 'bg-orange-50 dark:bg-orange-950/45 hover:bg-orange-100 dark:hover:bg-orange-950/70 border-orange-200 dark:border-orange-800/70 text-orange-700 dark:text-orange-300';

  const triggerIconTone =
    metrics.currentStreak <= 0
      ? 'text-slate-400'
      : !metrics.isStreakActiveToday
      ? 'text-amber-500'
      : metrics.currentStreak >= 30
      ? 'text-rose-500 fill-orange-400'
      : 'text-orange-500 fill-orange-400';

  return (
    <div className="relative shrink-0" ref={containerRef}>
      <button
        type="button"
        onClick={() => setIsPopoverOpen((prev) => !prev)}
        className={`inline-flex items-center justify-center gap-1 px-2 sm:px-2.5 min-h-[36px] rounded-xl border text-xs font-extrabold tabular-nums transition-all cursor-pointer active:scale-95 whitespace-nowrap shrink-0 ${triggerTone} ${
          isPopoverOpen || barePath === '/leaderboard'
            ? 'ring-2 ring-orange-400/40'
            : ''
        }`}
        title={t('streakControl.buttonTitle', {
          streak: metrics.currentStreak,
          freezes: metrics.streakFreezes,
          today: metrics.todayReviewed,
          goal: metrics.dailyGoal,
        })}
        aria-label={t('streakControl.buttonAria', { streak: metrics.currentStreak })}
        aria-expanded={isPopoverOpen}
        aria-haspopup="dialog"
      >
        <Flame className={`w-4 h-4 shrink-0 ${triggerIconTone}`} />
        <span>{metrics.currentStreak}</span>
      </button>

      {isPopoverOpen && (
        <div
          role="dialog"
          aria-label={t('streakControl.dialogAria')}
          className="fixed inset-x-3 top-[60px] sm:inset-x-auto sm:absolute sm:right-0 sm:top-full sm:mt-2 sm:w-[356px] bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200 dark:border-slate-700/80 shadow-2xl p-4 z-50 space-y-3.5 animate-in fade-in zoom-in-95 duration-100"
        >
          {/* Streak Status Header */}
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div
                className={`w-11 h-11 rounded-2xl border flex items-center justify-center shrink-0 ${flame.bg}`}
              >
                <Flame className={`w-6 h-6 ${flame.icon}`} />
              </div>
              <div className="min-w-0">
                <div className="flex items-baseline gap-1.5">
                  <span className="text-xl font-black text-slate-900 dark:text-slate-100 tabular-nums leading-none">
                    {metrics.currentStreak}
                  </span>
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
                    {t('streakControl.consecutiveDays')}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums mt-1 truncate">
                  {t('streakControl.record', {
                    label: flameLabel,
                    longest: metrics.longestStreak,
                  })}
                </p>
              </div>
            </div>
          </div>

          {/* Streak Freeze Shield Row */}
          <div className="px-3 py-2 rounded-xl bg-sky-50/90 dark:bg-sky-950/45 border border-sky-200/80 dark:border-sky-800/70 flex items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 min-w-0">
              <Snowflake className="w-4 h-4 text-sky-600 shrink-0" />
              <div className="min-w-0">
                <div className="font-bold text-sky-950 dark:text-sky-100 tabular-nums">
                  {t('streakControl.freezeCount', { freezes: metrics.streakFreezes })}
                </div>
                <div className="text-[10px] text-sky-800/80 dark:text-sky-300 tabular-nums truncate">
                  {metrics.streakFreezes >= 2
                    ? t('streakControl.freezeFull')
                    : t('streakControl.freezeRecharge', {
                        remaining: 10 - metrics.freezeRechargeDays,
                        days: metrics.freezeRechargeDays,
                      })}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0" aria-hidden="true">
              {[0, 1].map((idx) => (
                <span
                  key={idx}
                  className={`w-5 h-5 rounded-lg border flex items-center justify-center ${
                    idx < metrics.streakFreezes
                      ? 'bg-sky-500 border-sky-600 text-white'
                      : 'bg-white dark:bg-[#131c2e] border-sky-200 dark:border-sky-800/70 text-sky-200'
                  }`}
                >
                  <Snowflake className="w-3 h-3" />
                </span>
              ))}
            </div>
          </div>

          {!metrics.isStreakActiveToday && metrics.currentStreak > 0 && (
            <div className="px-3 py-2 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200/80 dark:border-amber-800/70 text-[11px] font-semibold text-amber-800 dark:text-amber-300">
              {t('streakControl.keepFlameBanner')}
            </div>
          )}

          {/* Daily Goal Bar + Quick Presets */}
          <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <div className="flex items-center justify-between text-xs tabular-nums">
              <span className="font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                {metrics.todayReviewed >= metrics.dailyGoal ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                ) : (
                  <Target className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400 shrink-0" />
                )}
                <span>
                  {t('streakControl.todayProgress', {
                    today: metrics.todayReviewed,
                    goal: metrics.dailyGoal,
                  })}
                </span>
              </span>
              <span className="font-extrabold text-teal-800 dark:text-teal-300">
                {metrics.goalProgressPercent}%
              </span>
            </div>

            <div className="h-2 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
              <div
                className={`h-full transition-all duration-200 rounded-full ${
                  metrics.todayReviewed >= metrics.dailyGoal
                    ? 'bg-emerald-600'
                    : 'bg-teal-700'
                }`}
                style={{ width: `${metrics.goalProgressPercent}%` }}
              />
            </div>

            <div className="flex items-center justify-between gap-2 pt-1">
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 shrink-0">
                {t('streakControl.dailyGoalLabel')}
              </span>
              <div className="grid grid-cols-4 gap-1 flex-1 max-w-[205px]">
                {GOAL_PRESETS.map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => handleSelectGoal(g)}
                    className={`py-1 text-[11px] font-bold rounded-lg border cursor-pointer tabular-nums transition-colors ${
                      metrics.dailyGoal === g
                        ? 'bg-teal-700 text-white border-teal-800'
                        : 'bg-slate-50 dark:bg-slate-900 hover:bg-teal-50 dark:hover:bg-teal-950/60 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700/80'
                    }`}
                  >
                    {g}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* 30-day Compact Activity Strip */}
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-1.5">
            <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
              <span>{t('streakControl.history30Days')}</span>
              <span>{t('streakControl.totalReviews', { total: metrics.totalReviewed })}</span>
            </div>
            <div className="flex items-center justify-between gap-[3px]">
              {metrics.last30Days.map((day) => {
                const intensityClass = day.isFrozen
                  ? 'bg-sky-400 border-sky-500/50'
                  : day.reviewed === 0
                  ? 'bg-slate-100 dark:bg-slate-800 border-slate-200/70 dark:border-slate-700/80'
                  : day.metGoal
                  ? 'bg-emerald-500 border-emerald-600/30'
                  : day.reviewed >= Math.ceil(metrics.dailyGoal / 2)
                  ? 'bg-teal-500 border-teal-600/30'
                  : 'bg-teal-200 border-teal-300/60 dark:border-teal-700/80';
                return (
                  <div
                    key={day.dateKey}
                    className={`flex-1 h-3.5 rounded-[3px] border ${intensityClass} ${
                      day.isToday ? 'ring-1 ring-orange-400 ring-offset-1' : ''
                    }`}
                    title={
                      day.isFrozen
                        ? t('streakControl.dayFrozenTitle', { label: day.label })
                        : t('streakControl.dayReviewedTitle', {
                            label: day.label,
                            reviewed: day.reviewed,
                            metGoal: day.metGoal ? t('streakControl.metGoalSuffix') : '',
                          })
                    }
                  />
                );
              })}
            </div>
          </div>

          {/* Footer Actions */}
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setIsPopoverOpen(false);
                navigate(toLocalePath('/leaderboard?tab=friends'));
              }}
              className="flex-1 py-2 px-2.5 text-xs font-bold text-teal-800 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/50 border border-teal-200 dark:border-teal-800/70 rounded-xl transition-colors flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Users className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400 shrink-0" />
              <span>{t('streakControl.friendStreaksBtn')}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setIsPopoverOpen(false);
                navigate(toLocalePath('/leaderboard'));
              }}
              className="py-2 px-2.5 text-xs font-bold text-orange-800 dark:text-orange-300 bg-orange-50 dark:bg-orange-950/45 hover:bg-orange-100 dark:hover:bg-orange-900/40 border border-orange-200 dark:border-orange-800/70 rounded-xl transition-colors flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Trophy className="w-3.5 h-3.5 text-orange-500 shrink-0" />
              <span>{t('streakControl.leaderboardBtn')}</span>
            </button>

            {barePath !== '/decks' && (
              <button
                type="button"
                onClick={() => {
                  setIsPopoverOpen(false);
                  navigate(toLocalePath('/decks'));
                }}
                className="py-2 px-2.5 text-xs font-bold text-white bg-teal-700 hover:bg-teal-800 rounded-xl transition-colors flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Play className="w-3.5 h-3.5 fill-current shrink-0" />
                <span>{t('streakControl.studyBtn')}</span>
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
