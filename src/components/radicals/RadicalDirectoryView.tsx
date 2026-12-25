import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Search, X } from 'lucide-react';
import { RADICALS_LIST } from '../../data/radicalsData';
import {
  CORE_FEATURED_RADICAL_COUNT,
  CURATED_RADICAL_PROFILES,
  RADICAL_THEME_META,
} from '../../data/radicalClusterData';
import { RadicalInfo } from '../../types/radical';
import { RadicalThemeId } from '../../types/radicalCluster';
import { getRadicalCanonicalPath } from '../../utils/seoSlug';
import { useLocale } from '../../context/LocaleContext';
import { getPrimaryEnglishMeaningSync, preloadEnglishMeanings } from '../../services/kanjiEnService';
import { normalizeRadicalKey } from '../../services/kanjiFamilyService';

interface RadicalDirectoryViewProps {
  onNavigate?: () => void;
}

type DirectoryScopeFilter = 'all' | 'core' | RadicalThemeId;

const normalizeVi = (value: string) =>
  value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .trim();

export const RadicalDirectoryView: React.FC<RadicalDirectoryViewProps> = ({ onNavigate }) => {
  const { t } = useTranslation('tools');
  const { isEn, showHanViet, toLocalePath } = useLocale();
  const [enReady, setEnReady] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [scopeFilter, setScopeFilter] = useState<DirectoryScopeFilter>('all');
  const [selectedStrokeFilter, setSelectedStrokeFilter] = useState<number | 'all'>('all');

  useEffect(() => {
    if (!isEn) return;
    let active = true;
    preloadEnglishMeanings()
      .then(() => {
        if (active) setEnReady(true);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [isEn]);

  const { coreCharSet, themeByChar, counts } = useMemo(() => {
    const coreSet = new Set<string>();
    const themeMap = new Map<string, RadicalThemeId>();
    const nextCounts = {
      all: RADICALS_LIST.length,
      core: 0,
      people: 0,
      nature: 0,
      life: 0,
      other: 0,
    };

    CURATED_RADICAL_PROFILES.forEach((p, idx) => {
      const norm = normalizeRadicalKey(p.radical);
      themeMap.set(p.radical, p.theme);
      themeMap.set(norm, p.theme);
      nextCounts[p.theme] += 1;
      if (idx < CORE_FEATURED_RADICAL_COUNT) {
        coreSet.add(p.radical);
        coreSet.add(norm);
        nextCounts.core += 1;
      }
    });

    return { coreCharSet: coreSet, themeByChar: themeMap, counts: nextCounts };
  }, []);

  const availableStrokeCounts = useMemo(() => {
    return Array.from(new Set(RADICALS_LIST.map((r) => r.strokeCount))).sort((a, b) => a - b);
  }, []);

  const filteredRadicals = useMemo(() => {
    const rawQ = searchQuery.toLowerCase().trim();
    const normQ = normalizeVi(searchQuery);

    return RADICALS_LIST.filter((rad) => {
      const normChar = normalizeRadicalKey(rad.character);
      if (scopeFilter === 'core') {
        if (!coreCharSet.has(rad.character) && !coreCharSet.has(normChar)) return false;
      } else if (scopeFilter !== 'all') {
        const radTheme = themeByChar.get(rad.character) || themeByChar.get(normChar) || 'other';
        if (radTheme !== scopeFilter) return false;
      }

      if (selectedStrokeFilter !== 'all' && rad.strokeCount !== selectedStrokeFilter) {
        return false;
      }

      if (!rawQ) return true;
      const numMatch = rawQ.replace(/^#/, '');
      const radEn = isEn && enReady ? getPrimaryEnglishMeaningSync(rad.character).toLowerCase() : '';
      return (
        rad.character.includes(rawQ) ||
        (rad.variant && rad.variant.includes(rawQ)) ||
        rad.hanViet.toLowerCase().includes(rawQ) ||
        normalizeVi(rad.hanViet).includes(normQ) ||
        rad.meaning.toLowerCase().includes(rawQ) ||
        normalizeVi(rad.meaning).includes(normQ) ||
        (radEn && radEn.includes(rawQ)) ||
        rad.number.toString() === numMatch
      );
    });
  }, [searchQuery, scopeFilter, selectedStrokeFilter, coreCharSet, themeByChar, isEn, enReady]);

  const radicalsByStroke = useMemo(() => {
    const groups: Record<number, RadicalInfo[]> = {};
    filteredRadicals.forEach((rad) => {
      if (!groups[rad.strokeCount]) groups[rad.strokeCount] = [];
      groups[rad.strokeCount].push(rad);
    });
    return groups;
  }, [filteredRadicals]);

  const hasActiveFilters =
    Boolean(searchQuery.trim()) || scopeFilter !== 'all' || selectedStrokeFilter !== 'all';

  const handleResetFilters = () => {
    setSearchQuery('');
    setScopeFilter('all');
    setSelectedStrokeFilter('all');
  };

  const scopeTabs: { id: DirectoryScopeFilter; label: string }[] = isEn
    ? [
        { id: 'all', label: `All (${counts.all})` },
        { id: 'core', label: `Core (${counts.core})` },
        { id: 'people', label: `People (${counts.people})` },
        { id: 'nature', label: `Nature (${counts.nature})` },
        { id: 'life', label: `Life (${counts.life})` },
        { id: 'other', label: `Other (${counts.other})` },
      ]
    : [
        { id: 'all', label: `Tất cả (${counts.all})` },
        { id: 'core', label: `Cốt lõi (${counts.core})` },
        { id: 'people', label: `${RADICAL_THEME_META.people.shortLabel} (${counts.people})` },
        { id: 'nature', label: `${RADICAL_THEME_META.nature.shortLabel} (${counts.nature})` },
        { id: 'life', label: `${RADICAL_THEME_META.life.shortLabel} (${counts.life})` },
        { id: 'other', label: `${RADICAL_THEME_META.other.shortLabel} (${counts.other})` },
      ];

  return (
    <div className="space-y-5">
      {/* Unified Filter Bar (Search + Scope + Strokes) */}
      <div className="sticky top-16 sm:top-[68px] z-20 bg-white/95 dark:bg-[#131c2e]/95 backdrop-blur-md rounded-2xl border border-slate-200 dark:border-slate-700/80 shadow-xs p-3.5 sm:p-4 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                isEn
                  ? t('radicalsExplorer.searchPlaceholderEn')
                  : t('radicalsExplorer.searchPlaceholder')
              }
              className="w-full h-10 pl-10 pr-16 bg-slate-50 dark:bg-slate-900 hover:bg-slate-100/70 dark:hover:bg-slate-800 focus:bg-white dark:focus:bg-slate-900 border border-slate-200 dark:border-slate-700/80 rounded-xl text-xs sm:text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:border-teal-600 transition-colors font-medium"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 font-semibold cursor-pointer whitespace-nowrap"
              >
                {t('radicalsExplorer.clearBtn')}
              </button>
            )}
          </div>

          <div className="flex items-center justify-end gap-3 shrink-0">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-300 tabular-nums whitespace-nowrap">
              {t('radicalsExplorer.countFraction', { found: filteredRadicals.length })}
            </span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 dark:text-teal-300 hover:underline cursor-pointer whitespace-nowrap"
              >
                <X className="w-3.5 h-3.5" />
                <span>{isEn ? 'Reset' : 'Xóa lọc'}</span>
              </button>
            )}
          </div>
        </div>

        {/* Scope / Theme Filter Tabs */}
        <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 overflow-x-auto no-scrollbar w-full sm:w-fit max-w-full">
          {scopeTabs.map((tab) => {
            const active = scopeFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setScopeFilter(tab.id)}
                className={`px-3 py-1.5 min-h-[34px] rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 tabular-nums ${
                  active
                    ? 'bg-teal-700 text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Stroke Count Filter Strip (1–17 standard Kangxi) */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar pt-2 border-t border-slate-100 dark:border-slate-800">
          <button
            type="button"
            onClick={() => setSelectedStrokeFilter('all')}
            className={`px-3 py-1.5 min-h-[34px] text-xs font-bold rounded-lg whitespace-nowrap transition-colors cursor-pointer shrink-0 ${
              selectedStrokeFilter === 'all'
                ? 'bg-teal-700 text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-teal-50 dark:hover:bg-teal-950/60 hover:text-teal-800 dark:hover:text-teal-300'
            }`}
          >
            {t('radicalsExplorer.filterAll')}
          </button>
          {availableStrokeCounts.map((num) => (
            <button
              key={num}
              type="button"
              onClick={() => setSelectedStrokeFilter(num)}
              className={`px-2.5 py-1.5 min-h-[34px] text-xs font-bold rounded-lg whitespace-nowrap transition-colors cursor-pointer shrink-0 tabular-nums ${
                selectedStrokeFilter === num
                  ? 'bg-teal-700 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-teal-50 dark:hover:bg-teal-950/60 hover:text-teal-800 dark:hover:text-teal-300'
              }`}
            >
              {t('radicalsExplorer.strokeChip', { count: num })}
            </button>
          ))}
        </div>
      </div>

      {/* Single Unified 214 Kangxi Grid (Direct link to /bo-thu/:slug, no modal) */}
      <div className="space-y-6">
        {Object.keys(radicalsByStroke).length === 0 ? (
          <div className="bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200 dark:border-slate-700/80 p-10 text-center space-y-3">
            <p className="text-sm text-slate-500 dark:text-slate-400 font-medium">
              {t('radicalsExplorer.emptySearch', { query: searchQuery || 'bộ lọc hiện tại' })}
            </p>
            <button
              type="button"
              onClick={handleResetFilters}
              className="px-4 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold cursor-pointer transition-colors"
            >
              {isEn ? 'Reset filters' : 'Xóa bộ lọc'}
            </button>
          </div>
        ) : (
          Object.keys(radicalsByStroke)
            .map(Number)
            .sort((a, b) => a - b)
            .map((strokeNum) => (
              <section key={strokeNum} className="space-y-3">
                <div className="flex items-center gap-2 pb-1.5 border-b border-slate-200 dark:border-slate-700/80 text-xs font-bold">
                  <span className="text-teal-800 dark:text-teal-300 uppercase tracking-wider tabular-nums">
                    {t('radicalsExplorer.strokeSection', { count: strokeNum })}
                  </span>
                  <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
                    ·
                  </span>
                  <span className="font-medium text-slate-500 dark:text-slate-400 tabular-nums">
                    {t('radicalsExplorer.groupCount', { count: radicalsByStroke[strokeNum].length })}
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8 gap-2.5 sm:gap-3">
                  {radicalsByStroke[strokeNum].map((rad) => {
                    const radEn = isEn && enReady ? getPrimaryEnglishMeaningSync(rad.character) : '';
                    const isCore =
                      coreCharSet.has(rad.character) ||
                      coreCharSet.has(normalizeRadicalKey(rad.character));
                    return (
                      <Link
                        key={rad.number}
                        to={toLocalePath(getRadicalCanonicalPath(rad))}
                        onClick={onNavigate}
                        className={`bg-white dark:bg-[#131c2e] hover:bg-teal-50/70 dark:hover:bg-teal-950/60 border rounded-xl p-3 flex flex-col items-center justify-between text-center transition-colors group min-h-[112px] ${
                          isCore
                            ? 'border-teal-300/90 dark:border-teal-700/80 hover:border-teal-500'
                            : 'border-slate-200 dark:border-slate-700/80 hover:border-teal-400'
                        }`}
                      >
                        <div className="w-full flex items-center justify-between text-[10px] leading-none">
                          <span className="font-mono text-slate-400 font-medium tabular-nums">
                            #{rad.number}
                          </span>
                          {isCore && (
                            <span className="font-semibold text-teal-700 dark:text-teal-400">
                              {isEn ? 'Core' : 'Cốt lõi'}
                            </span>
                          )}
                        </div>

                        <div className="text-2xl sm:text-3xl font-kanji font-black text-slate-900 dark:text-slate-100 group-hover:text-teal-700 dark:group-hover:text-teal-300 transition-colors my-1 leading-none">
                          {rad.character}
                          {rad.variant && rad.variant !== rad.character && (
                            <span className="text-xs font-normal text-teal-600 dark:text-teal-400 ml-1">
                              ({rad.variant})
                            </span>
                          )}
                        </div>

                        <div className="w-full min-w-0">
                          {showHanViet ? (
                            <>
                              <span className="text-xs font-extrabold text-slate-900 dark:text-slate-100 block truncate uppercase">
                                {rad.hanViet}
                              </span>
                              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 block truncate">
                                {rad.meaning}
                              </span>
                            </>
                          ) : (
                            <>
                              {rad.hiragana && (
                                <span className="text-xs font-bold text-slate-800 dark:text-slate-100 block truncate">
                                  {rad.hiragana}
                                </span>
                              )}
                              {radEn && (
                                <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 block truncate">
                                  {radEn}
                                </span>
                              )}
                            </>
                          )}
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </section>
            ))
        )}
      </div>
    </div>
  );
};
