import React from 'react';
import { BookMarked, Loader2, PenTool, Search } from 'lucide-react';
import { DictionaryWordEntry } from '../services/dictionaryService';
import { KanjiSearchDocument } from '../services/kanjiReverseSearchService';
import { useTranslation } from 'react-i18next';
import { useLocale } from '../context/LocaleContext';

export type AutocompleteItem =
  | { kind: 'word'; entry: DictionaryWordEntry }
  | { kind: 'kanji'; doc: KanjiSearchDocument };

interface SearchAutocompleteDropdownProps {
  query: string;
  items: AutocompleteItem[];
  selectedIndex: number;
  isLoadingOnline?: boolean;
  translatingKeys?: Set<string>;
  onSelect: (item: AutocompleteItem) => void;
  onHoverIndex: (index: number) => void;
  onSubmitRaw: () => void;
  className?: string;
}

export const SearchAutocompleteDropdown: React.FC<SearchAutocompleteDropdownProps> = ({
  query,
  items,
  selectedIndex,
  isLoadingOnline = false,
  translatingKeys,
  onSelect,
  onHoverIndex,
  onSubmitRaw,
  className = '',
}) => {
  const { showHanViet, isEn } = useLocale();
  const { t } = useTranslation(['search', 'common']);

  const words = items
    .map((item, idx) => ({ item, idx }))
    .filter((x): x is { item: { kind: 'word'; entry: DictionaryWordEntry }; idx: number } => x.item.kind === 'word');

  const kanjis = items
    .map((item, idx) => ({ item, idx }))
    .filter((x): x is { item: { kind: 'kanji'; doc: KanjiSearchDocument }; idx: number } => x.item.kind === 'kanji');

  if (!query.trim()) return null;

  return (
    <div
      role="listbox"
      aria-label={t('suggestHeading')}
      className={`bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200 dark:border-slate-700/80 shadow-2xl overflow-hidden z-50 animate-in fade-in zoom-in-95 duration-100 ${className}`}
    >
      <div className="max-h-[min(68dvh,420px)] overflow-y-auto overscroll-contain divide-y divide-slate-100 dark:divide-slate-800">
        {words.length > 0 && (
          <div className="py-1.5">
            <div className="px-3.5 py-1 flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-slate-400">
              <span className="inline-flex items-center gap-1">
                <BookMarked className="w-3 h-3 text-teal-600" />
                {t('tabWords')}
              </span>
              {isLoadingOnline && (
                <span className="inline-flex items-center gap-1 text-teal-600 normal-case font-medium">
                  <Loader2 className="w-3 h-3 animate-spin" />
                  {t('loadingMore')}
                </span>
              )}
            </div>

            {words.map(({ item, idx }) => {
              const e = item.entry;
              const isSelected = idx === selectedIndex;
              const enGloss = e.sensesEn[0]?.glosses.slice(0, 3).join(', ') || '';
              const wordKey = `${e.word}|${e.reading}`;
              const hasVi = e.meaningsVi.length > 0;
              const isTranslatingWord =
                showHanViet && !hasVi && Boolean(translatingKeys?.has(wordKey));
              const primaryMeaning = !showHanViet
                ? enGloss || e.meaningsEn?.slice(0, 3).join(', ') || ''
                : e.meaningsVi[0] || enGloss || '';
              const isEnglishOnly = showHanViet && !hasVi && !isTranslatingWord && e.sensesEn.length > 0;
              const conjLabel = e.matchedConjugation
                ? isEn
                  ? e.matchedConjugation.labelEn
                  : e.matchedConjugation.labelVi
                : '';

              return (
                <button
                  key={e.id}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onMouseEnter={() => onHoverIndex(idx)}
                  onMouseDown={(ev) => {
                    ev.preventDefault();
                    onSelect(item);
                  }}
                  className={`w-full px-3.5 py-2.5 text-left flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                    isSelected ? 'bg-teal-50 dark:bg-teal-950/60' : 'hover:bg-slate-50 dark:hover:bg-slate-800/70'
                  }`}
                >
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex items-baseline gap-2 flex-wrap">
                      <span className="font-kanji text-base font-extrabold text-slate-900 dark:text-slate-100">
                        {e.word}
                      </span>
                      {e.reading && e.reading !== e.word && (
                        <span className="text-xs font-medium text-teal-700 dark:text-teal-400">
                          {e.reading}
                        </span>
                      )}
                      {showHanViet && e.hanViet && (
                        <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-tight">
                          {e.hanViet}
                        </span>
                      )}
                      {conjLabel && (
                        <span className="text-[11px] font-semibold text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/50 border border-amber-200/80 dark:border-amber-800/60 px-1.5 py-0.5 rounded-md">
                          ← {conjLabel}
                        </span>
                      )}
                    </div>
                    {isTranslatingWord ? (
                      <div className="py-0.5 flex items-center gap-2" aria-live="polite">
                        <span className="inline-block h-3 w-36 max-w-[72%] rounded bg-slate-200/80 dark:bg-slate-700/70 animate-pulse" />
                        <span className="sr-only">{t('translatingVi')}</span>
                      </div>
                    ) : primaryMeaning ? (
                      <div className="text-xs text-slate-600 dark:text-slate-300 truncate flex items-center gap-1.5">
                        {isEnglishOnly && (
                          <span className="text-[10px] font-bold text-slate-400 uppercase shrink-0">
                            EN
                          </span>
                        )}
                        <span className="truncate">{primaryMeaning}</span>
                      </div>
                    ) : null}
                  </div>

                  {e.jlpt && (
                    <span className="text-[11px] font-bold text-teal-800 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800/70 px-1.5 py-0.5 rounded-md shrink-0 tabular-nums">
                      {e.jlpt}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}

        {kanjis.length > 0 && (
          <div className="py-1.5">
            <div className="px-3.5 py-1 flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
              <PenTool className="w-3 h-3 text-teal-600" />
              Kanji
            </div>

            {kanjis.map(({ item, idx }) => {
              const d = item.doc;
              const isSelected = idx === selectedIndex;
              const meaningList = !showHanViet
                ? d.meaningsEn && d.meaningsEn.length > 0
                  ? d.meaningsEn
                  : []
                : d.meanings || [];
              const meaning = meaningList.slice(0, 3).join(', ');
              const heading = !showHanViet ? meaningList[0] || d.kanji : d.hanViet || d.kanji;
              return (
                <button
                  key={d.kanji}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onMouseEnter={() => onHoverIndex(idx)}
                  onMouseDown={(ev) => {
                    ev.preventDefault();
                    onSelect(item);
                  }}
                  className={`w-full px-3.5 py-2 text-left flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                    isSelected ? 'bg-teal-50 dark:bg-teal-950/60' : 'hover:bg-slate-50 dark:hover:bg-slate-800/70'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-9 h-9 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 font-kanji text-xl font-black text-teal-800 dark:text-teal-300 flex items-center justify-center shrink-0">
                      {d.kanji}
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-baseline gap-1.5">
                        <span
                          className={`text-xs font-extrabold text-slate-900 dark:text-slate-100 truncate ${
                            !showHanViet ? 'capitalize' : 'uppercase'
                          }`}
                        >
                          {heading}
                        </span>
                        {d.strokeCount > 0 && (
                          <span className="text-[11px] text-slate-400 tabular-nums shrink-0">
                            {t('common:strokeCount', { count: d.strokeCount })}
                          </span>
                        )}
                      </div>
                      {meaning && (
                        <div className="text-xs text-slate-600 dark:text-slate-300 truncate">{meaning}</div>
                      )}
                    </div>
                  </div>

                  {d.level && d.level !== 'EXT' && (
                    <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded-md shrink-0 tabular-nums">
                      {d.level}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}

        {items.length === 0 && (
          <div className="px-4 py-4 text-xs text-slate-500 dark:text-slate-400 flex items-center justify-between gap-2">
            {isLoadingOnline ? (
              <span className="inline-flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-teal-700 dark:text-teal-400" />
                {t('searching')}
              </span>
            ) : (
              <button
                type="button"
                onMouseDown={(ev) => {
                  ev.preventDefault();
                  onSubmitRaw();
                }}
                className="w-full text-left flex items-center gap-2 text-slate-700 dark:text-slate-200 hover:text-teal-800 dark:hover:text-teal-300 font-medium cursor-pointer"
              >
                <Search className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0" />
                <span>
                  {t('searchFullPrefix')}
                  <strong className="text-slate-900 dark:text-slate-100">&ldquo;{query.trim()}&rdquo;</strong>
                </span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* Crisp keyboard hint bar (desktop) */}
      <div className="hidden sm:flex items-center justify-between px-3.5 py-2 bg-slate-50 dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400">
        <div className="flex items-center gap-3">
          <span>
            <kbd className="px-1.5 py-0.5 rounded bg-white dark:bg-[#131c2e] border border-slate-200 dark:border-slate-700/80 font-mono text-[10px]">↑↓</kbd>{' '}
            {t('common:select')}
          </span>
          <span>
            <kbd className="px-1.5 py-0.5 rounded bg-white dark:bg-[#131c2e] border border-slate-200 dark:border-slate-700/80 font-mono text-[10px]">Enter</kbd>{' '}
            {t('common:open')}
          </span>
          <span>
            <kbd className="px-1.5 py-0.5 rounded bg-white dark:bg-[#131c2e] border border-slate-200 dark:border-slate-700/80 font-mono text-[10px]">Esc</kbd>{' '}
            {t('common:close')}
          </span>
        </div>
        <button
          type="button"
          onMouseDown={(ev) => {
            ev.preventDefault();
            onSubmitRaw();
          }}
          className="text-teal-700 dark:text-teal-400 hover:text-teal-900 dark:hover:text-teal-200 font-semibold cursor-pointer"
        >
          {t('common:viewAll')} →
        </button>
      </div>
    </div>
  );
};
