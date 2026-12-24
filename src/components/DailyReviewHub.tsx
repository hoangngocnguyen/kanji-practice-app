import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Play,
  Layers3,
  BookOpen,
  GraduationCap,
  X,
} from 'lucide-react';
import { Trans, useTranslation } from 'react-i18next';
import { useDecks } from '../context/DeckContext';
import { useVocab } from '../context/VocabContext';
import { useLocale } from '../context/LocaleContext';
import {
  KanjiCatalogEntry,
  LEVEL_METADATA,
  loadKanjiJoyoCatalog,
} from '../services/kanjiLevelService';
import { ReviewFilterMode } from '../types/deck';
import { VocabCard } from '../types/vocab';
import { MistakeBankCard } from './MistakeBankCard';

interface DailyReviewHubProps {
  onStartUnifiedReview: (folderId: string, mode: ReviewFilterMode, onlyDue: boolean) => void;
  onStartInteractiveDrills: () => void;
  onStartVocabReview?: (cards: VocabCard[]) => void;
  onStartVocabMistakeReview?: (cards: VocabCard[]) => void;
}

const SEVEN_DAYS_MINUTES = 7 * 24 * 60;

export const DailyReviewHub: React.FC<DailyReviewHubProps> = ({
  onStartUnifiedReview,
  onStartInteractiveDrills,
  onStartVocabReview,
  onStartVocabMistakeReview,
}) => {
  const { t } = useTranslation(['srs', 'common']);
  const { toLocalePath } = useLocale();
  const navigate = useNavigate();
  const {
    folders,
    items,
    getReviewCardsForFolder,
    getDueCountForFolderRecursive,
  } = useDecks();
  const { cards: vocabCards, totalDueCount: vocabDueCount } = useVocab();

  const [catalog, setCatalog] = useState<KanjiCatalogEntry[]>([]);
  const [isJlptModalOpen, setIsJlptModalOpen] = useState<boolean>(false);

  // Lazy load Joyo 2.136 catalog for N5 -> N1 mastery breakdown
  useEffect(() => {
    let mounted = true;
    loadKanjiJoyoCatalog()
      .then((list) => {
        if (mounted) setCatalog(list);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  // Close modal on Escape
  useEffect(() => {
    if (!isJlptModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsJlptModalOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isJlptModalOpen]);

  // Unified due queue metrics
  const allDueCards = useMemo(
    () => getReviewCardsForFolder('__ALL__', 'all', true),
    [getReviewCardsForFolder]
  );

  const dueBreakdown = useMemo(() => {
    let kanji = 0;
    let compound = 0;
    for (const c of allDueCards) {
      if (c.cardType === 'kanji') kanji += 1;
      else compound += 1;
    }
    return { kanji, compound, total: allDueCards.length };
  }, [allDueCards]);

  const dueVocabCards = useMemo(() => {
    const now = Date.now();
    return vocabCards.filter((c) => (c.srsState?.dueAt || 0) <= now);
  }, [vocabCards]);

  const combinedDueTotal = dueBreakdown.total + vocabDueCount;

  const totalAllCards = useMemo(() => {
    return items.reduce((sum, it) => sum + 1 + (it.compoundWords?.length || 0), 0);
  }, [items]);

  // Top folders that currently have due cards
  const foldersWithDue = useMemo(() => {
    return folders
      .map((f) => ({
        folder: f,
        dueCount: getDueCountForFolderRecursive(f.id),
      }))
      .filter((x) => x.dueCount > 0)
      .sort((a, b) => b.dueCount - a.dueCount)
      .slice(0, 4);
  }, [folders, getDueCountForFolderRecursive]);

  // JLPT N5 -> N1 + JOYO mastery calculation
  const jlptProgress = useMemo(() => {
    if (catalog.length === 0) return [];

    const bestCardStatusByChar = new Map<string, 'mastered' | 'learning'>();
    for (const item of items) {
      const isMastered =
        (item.srsState?.repetitions || 0) >= 2 &&
        (item.srsState?.intervalMinutes || 0) >= SEVEN_DAYS_MINUTES;
      const existing = bestCardStatusByChar.get(item.kanji);
      if (isMastered) {
        bestCardStatusByChar.set(item.kanji, 'mastered');
      } else if (!existing) {
        bestCardStatusByChar.set(item.kanji, 'learning');
      }
    }

    return LEVEL_METADATA.map((meta) => {
      const levelEntries =
        meta.key === 'JOYO' ? catalog : catalog.filter((e) => e.lv === meta.key);
      let mastered = 0;
      let learning = 0;
      for (const entry of levelEntries) {
        const status = bestCardStatusByChar.get(entry.c);
        if (status === 'mastered') mastered += 1;
        else if (status === 'learning') learning += 1;
      }
      const total = levelEntries.length || meta.count;
      const masteredPct = total > 0 ? Math.round((mastered / total) * 100) : 0;
      const inDeckPct = total > 0 ? Math.round(((mastered + learning) / total) * 100) : 0;
      return {
        ...meta,
        total,
        mastered,
        learning,
        unlearned: Math.max(0, total - mastered - learning),
        masteredPct,
        inDeckPct,
      };
    });
  }, [catalog, items]);

  const totalMasteredAll = useMemo(() => {
    const seen = new Set<string>();
    for (const item of items) {
      if (
        (item.srsState?.repetitions || 0) >= 2 &&
        (item.srsState?.intervalMinutes || 0) >= SEVEN_DAYS_MINUTES
      ) {
        seen.add(item.kanji);
      }
    }
    return seen.size;
  }, [items]);

  return (
    <div className="space-y-3">
      {/* Main Full-Width Daily Review Command Card */}
      <div className="bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200/90 dark:border-slate-700/80 p-3.5 sm:p-5 flex flex-col justify-between gap-3 sm:gap-4">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-teal-700 dark:text-teal-400">
                {t('dailyHub.eyebrow')}
              </span>
            </div>
            <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-slate-100 tracking-tight tabular-nums">
              {combinedDueTotal > 0
                ? t('dailyHub.dueTitle', { count: combinedDueTotal })
                : totalAllCards + vocabCards.length > 0
                ? t('dailyHub.allDoneTitle')
                : t('dailyHub.emptyTitle')}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {combinedDueTotal > 0
                ? t('dailyHub.dueBreakdown', {
                    kanji: dueBreakdown.kanji,
                    compound: dueBreakdown.compound,
                    vocab: vocabDueCount,
                    folders: foldersWithDue.length,
                  })
                : t('dailyHub.summaryStats', {
                    kanji: items.length,
                    cards: totalAllCards,
                    vocab: vocabCards.length,
                    mastered: totalMasteredAll,
                  })}
            </p>
          </div>

          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={totalAllCards === 0}
              onClick={() =>
                onStartUnifiedReview('__ALL__', 'all', dueBreakdown.total > 0)
              }
              className="justify-center px-3 sm:px-4 py-2.5 text-xs sm:text-[13px] font-bold text-white bg-teal-700 hover:bg-teal-800 disabled:bg-slate-200 dark:disabled:bg-slate-800 disabled:text-slate-400 dark:disabled:text-slate-500 rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer disabled:cursor-not-allowed whitespace-nowrap shadow-2xs min-h-[42px] sm:min-h-[40px]"
            >
              <Play className="w-3.5 h-3.5 fill-current shrink-0" />
              <span className="tabular-nums">
                {dueBreakdown.total > 0
                  ? t('dailyHub.studyKanjiDue', { count: dueBreakdown.total })
                  : t('dailyHub.reviewAgainCount', { count: totalAllCards })}
              </span>
            </button>

            {vocabCards.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  const list = dueVocabCards.length > 0 ? dueVocabCards : vocabCards;
                  if (onStartVocabReview) {
                    onStartVocabReview(list);
                  } else {
                    navigate(toLocalePath('/vocab'));
                  }
                }}
                className="justify-center px-3 sm:px-3.5 py-2.5 text-xs font-bold text-teal-800 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/50 border border-teal-200 dark:border-teal-800/70 rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap min-h-[42px] sm:min-h-[40px]"
              >
                <BookOpen className="w-3.5 h-3.5 shrink-0" />
                <span className="tabular-nums">
                  {t('dailyHub.vocabCount', {
                    count: vocabDueCount > 0 ? vocabDueCount : vocabCards.length,
                  })}
                </span>
              </button>
            )}

            {items.length >= 2 && (
              <button
                type="button"
                onClick={onStartInteractiveDrills}
                className="justify-center px-3 py-2.5 text-xs font-semibold text-teal-800 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/50 border border-teal-200 dark:border-teal-800/70 rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap min-h-[42px] sm:min-h-[40px]"
                title={t('dailyHub.drillsTitle')}
              >
                <Layers3 className="w-3.5 h-3.5 shrink-0" />
                <span>{t('dailyHub.drillsBtn')}</span>
              </button>
            )}

            {jlptProgress.length > 0 && (
              <button
                type="button"
                onClick={() => setIsJlptModalOpen(true)}
                className="justify-center px-3 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:text-teal-900 dark:hover:text-teal-200 bg-slate-50 dark:bg-slate-900 hover:bg-teal-50/70 dark:hover:bg-teal-950/60 border border-slate-200 dark:border-slate-700/80 hover:border-teal-300 dark:hover:border-teal-700 rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap min-h-[42px] sm:min-h-[40px]"
                title={t('dailyHub.jlptTitle')}
              >
                <GraduationCap className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400 shrink-0" />
                <span>{t('dailyHub.jlptBtn')}</span>
              </button>
            )}
          </div>
        </div>

        {/* Quick Per-Folder Due Shortcuts */}
        {foldersWithDue.length > 0 && (
          <div className="pt-2.5 sm:pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2 flex-nowrap overflow-x-auto sm:flex-wrap pb-0.5 sm:pb-0">
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 shrink-0 whitespace-nowrap">
              {t('dailyHub.foldersPrefix')}
            </span>
            {foldersWithDue.map(({ folder, dueCount }) => (
              <button
                key={folder.id}
                type="button"
                onClick={() => onStartUnifiedReview(folder.id, 'all', true)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 sm:py-1 text-xs font-medium text-slate-700 dark:text-slate-200 hover:text-teal-900 dark:hover:text-teal-200 bg-slate-50 dark:bg-slate-900 hover:bg-teal-50 dark:hover:bg-teal-950/60 border border-slate-200 dark:border-slate-700/80 hover:border-teal-300 dark:hover:border-teal-700 rounded-lg transition-colors cursor-pointer max-w-[180px] sm:max-w-[200px] shrink-0 whitespace-nowrap"
                title={t('dailyHub.studyFolderTitle', { name: folder.name })}
              >
                <span className="truncate">{folder.name}</span>
                <span className="text-[11px] font-bold text-teal-700 dark:text-teal-400 tabular-nums shrink-0">
                  ({dueCount})
                </span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Mistake Bank */}
      <MistakeBankCard
        onStartMistakeReview={() => onStartUnifiedReview('__MISTAKES__', 'all', false)}
        onStartVocabMistakeReview={onStartVocabMistakeReview}
      />

      {/* JLPT N5 -> N1 & Joyo Mastery Modal */}
      {isJlptModalOpen && (
        <div
          onClick={() => setIsJlptModalOpen(false)}
          className="fixed inset-0 z-50 max-h-[100dvh] bg-slate-900/55 backdrop-blur-[2px] flex items-center justify-center p-2.5 sm:p-4 overflow-hidden"
          role="dialog"
          aria-modal="true"
          aria-label={t('dailyHub.jlptModalAria')}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-3xl max-h-[92dvh] bg-white dark:bg-[#131c2e] rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-slate-700/80 shadow-2xl flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150"
          >
            {/* Modal Header */}
            <div className="px-4 sm:px-6 py-4 border-b border-slate-200 dark:border-slate-700/80 flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800/70 text-teal-700 dark:text-teal-400 flex items-center justify-center shrink-0">
                  <GraduationCap className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h2 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-slate-100 truncate">
                    {t('dailyHub.jlptModalTitle')}
                  </h2>
                  <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 truncate tabular-nums">
                    {t('dailyHub.jlptModalSub', { mastered: totalMasteredAll, total: items.length })}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsJlptModalOpen(false)}
                className="w-9 h-9 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#131c2e] hover:bg-slate-50 dark:hover:bg-slate-800/70 text-slate-600 dark:text-slate-300 flex items-center justify-center cursor-pointer shrink-0 transition-colors"
                aria-label={t('common:close')}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span>
                  <Trans
                    i18nKey="dailyHub.jlptLegendDesc"
                    ns="srs"
                    components={{ bold: <strong className="text-slate-700 dark:text-slate-200" /> }}
                  />
                </span>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-xs bg-emerald-600 inline-block" />
                    {t('dailyHub.legendMastered')}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-xs bg-teal-300 inline-block" />
                    {t('dailyHub.legendLearning')}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {jlptProgress.map((lvl) => (
                  <button
                    key={lvl.key}
                    type="button"
                    onClick={() => {
                      setIsJlptModalOpen(false);
                      navigate(toLocalePath(`/levels?level=${lvl.key}`));
                    }}
                    className="p-3.5 rounded-2xl border border-slate-200/90 dark:border-slate-700/80 hover:border-teal-400 bg-slate-50/60 dark:bg-slate-900 hover:bg-teal-50/35 dark:hover:bg-teal-950/60 text-left transition-colors cursor-pointer space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-extrabold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                        <BookOpen className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400 shrink-0" />
                        <span>{lvl.label}</span>
                      </span>
                      <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200 tabular-nums">
                        <strong className="text-emerald-700 dark:text-emerald-400">{lvl.mastered}</strong>
                        {lvl.learning > 0 && (
                          <span className="text-teal-700 dark:text-teal-400"> (+{lvl.learning})</span>
                        )}{' '}
                        / {lvl.total} · {lvl.masteredPct}%
                      </span>
                    </div>

                    <div className="h-2 w-full bg-slate-200/80 dark:bg-slate-700 rounded-full overflow-hidden flex">
                      {lvl.mastered > 0 && (
                        <div
                          className="h-full bg-emerald-600 transition-all duration-300"
                          style={{ width: `${(lvl.mastered / lvl.total) * 100}%` }}
                        />
                      )}
                      {lvl.learning > 0 && (
                        <div
                          className="h-full bg-teal-400 transition-all duration-300"
                          style={{ width: `${(lvl.learning / lvl.total) * 100}%` }}
                        />
                      )}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
