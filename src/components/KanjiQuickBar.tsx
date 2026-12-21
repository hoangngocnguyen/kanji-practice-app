import React from 'react';
import { useTranslation } from 'react-i18next';
import { KanjiItem } from '../types/kanji';
import { getKanjiInfo } from '../data/kanjiDictionary';
import { useLocale } from '../context/LocaleContext';
import { getPrimaryEnglishMeaningSync } from '../services/kanjiEnService';
import { Zap, X } from 'lucide-react';

interface KanjiQuickBarProps {
  kanjiList: KanjiItem[];
  onSelectKanji: (item: KanjiItem) => void;
  onRemoveKanji?: (kanjiChar: string) => void;
  selectedKanjiChar?: string;
  title?: string;
}

export const KanjiQuickBar: React.FC<KanjiQuickBarProps> = ({
  kanjiList,
  onSelectKanji,
  onRemoveKanji,
  selectedKanjiChar,
  title,
}) => {
  const { t } = useTranslation(['tools']);
  const { isEn, showHanViet } = useLocale();

  if (!kanjiList || kanjiList.length === 0) return null;

  const displayTitle = title ?? t('tools:quickBar.defaultTitle');

  return (
    <div className="relative z-0 bg-slate-50/90 dark:bg-slate-900 border border-slate-200/90 dark:border-slate-700/80 rounded-2xl p-2.5 sm:p-3 space-y-2 transition-all">
      <div className="flex items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-1.5 font-bold text-slate-700 dark:text-slate-200 min-w-0">
          <Zap className="w-3.5 h-3.5 text-amber-500 shrink-0" />
          <span className="truncate text-[11px] sm:text-xs">{displayTitle}</span>
        </div>
        <span className="text-[10px] sm:text-[11px] font-bold text-teal-800 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800/70 px-2 py-0.5 rounded-full shrink-0">
          {t('tools:quickBar.charCount', { count: kanjiList.length })}
        </span>
      </div>

      {/* Horizontal scrollable quick chips bar */}
      <div className="flex items-center gap-1.5 sm:gap-2.5 overflow-x-auto pb-1 pt-1.5 no-scrollbar touch-pan-x scroll-smooth select-none px-0.5">
        {kanjiList.map((item, index) => {
          const isSelected = selectedKanjiChar === item.kanji;
          const hanViet = showHanViet ? (item.detail?.hanViet || getKanjiInfo(item.kanji)?.hanViet) : '';
          const enMeaning = isEn ? getPrimaryEnglishMeaningSync(item.kanji) : '';
          const primaryMeaning = item.detail?.meanings?.[0] || getKanjiInfo(item.kanji)?.meanings?.[0];
          const chipLabel = showHanViet
            ? (hanViet || primaryMeaning || `#${index + 1}`)
            : (enMeaning || primaryMeaning || `#${index + 1}`);

          return (
            <div key={`${item.kanji}-${index}`} className="group/pill relative inline-block shrink-0">
              <button
                type="button"
                onClick={() => onSelectKanji(item)}
                className={`group flex flex-col items-center justify-center px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-xl border transition-all cursor-pointer shrink-0 shadow-2xs active:scale-95 ${
                  isSelected
                    ? 'bg-teal-700 text-white border-teal-800 shadow-md ring-2 ring-teal-500/30 scale-105 font-black min-w-[42px]'
                    : 'bg-white dark:bg-[#131c2e] hover:bg-teal-50/70 dark:hover:bg-teal-950/60 text-slate-800 dark:text-slate-100 border-slate-200/90 dark:border-slate-700/80 hover:border-teal-300 dark:hover:border-teal-700 min-w-[40px]'
                }`}
                title={
                  showHanViet && hanViet
                    ? t('tools:quickBar.chipTitleHv', { kanji: item.kanji, hanViet })
                    : t('tools:quickBar.chipTitle', { kanji: item.kanji })
                }
              >
                <span
                  className={`font-kanji font-bold text-base sm:text-lg leading-none ${
                    isSelected ? 'text-white' : 'text-slate-900 dark:text-slate-100 group-hover:text-teal-900'
                  }`}
                >
                  {item.kanji}
                </span>
                <span
                  className={`text-[9px] sm:text-[10px] font-bold leading-tight mt-0.5 max-w-[70px] truncate px-1 rounded ${
                    isSelected
                      ? 'bg-white/20 text-teal-100 font-extrabold'
                      : 'bg-teal-50 dark:bg-teal-950/60 text-teal-900 dark:text-teal-200 border border-teal-200/80 dark:border-teal-800/70 group-hover:bg-teal-100 dark:group-hover:bg-teal-900/60'
                  }`}
                >
                  {chipLabel}
                </span>
              </button>

              {onRemoveKanji && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onRemoveKanji(item.kanji);
                  }}
                  className="absolute -top-1.5 -right-1.5 z-10 w-4 h-4 rounded-full bg-white dark:bg-[#131c2e] hover:bg-red-600 text-slate-400 hover:text-white border border-slate-200 dark:border-slate-700/80 hover:border-red-600 shadow-xs flex items-center justify-center transition-all cursor-pointer active:scale-75 hover:scale-110"
                  title={t('tools:quickBar.removeTitle', { kanji: item.kanji })}
                >
                  <X className="w-2.5 h-2.5 stroke-[2.5]" />
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

