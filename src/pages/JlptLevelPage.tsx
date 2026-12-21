import React, { useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { BookOpen, ChevronRight, Layers3, PenTool, Search, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useLocale } from '../context/LocaleContext';
import { getEnglishMeaningsSync, preloadEnglishMeanings } from '../services/kanjiEnService';
import {
  getJlptCanonicalPath,
  getKanjiCanonicalPath,
  JLPT_LEVEL_LOWER_LIST,
  normalizeJlptUpper,
} from '../utils/seoSlug';
import { buildJlptPageSeo, JLPT_SEO_DESCRIPTIONS } from '../utils/seoMetadata';
import { KanjiCatalogEntry, loadKanjiJoyoCatalog } from '../services/kanjiLevelService';
import { getJlptBadgeClass } from '../utils/colorUtils';

export const JlptLevelPage: React.FC = () => {
  const { t } = useTranslation('jlpt');
  const { isEn, showHanViet, toLocalePath } = useLocale();
  const { level } = useParams<{ level: string }>();
  const upperLevel = useMemo(() => normalizeJlptUpper(level), [level]);

  const [catalog, setCatalog] = useState<KanjiCatalogEntry[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [strokeFilter, setStrokeFilter] = useState<'all' | '1-6' | '7-12' | '13+'>('all');
  const [enReady, setEnReady] = useState(false);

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

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    loadKanjiJoyoCatalog()
      .then((rows) => {
        if (active) setCatalog(rows);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const levelEntries = useMemo(() => {
    if (!upperLevel) return [];
    return catalog.filter((entry) => entry.lv === upperLevel);
  }, [catalog, upperLevel]);

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return levelEntries.filter((entry) => {
      if (strokeFilter === '1-6' && entry.st > 6) return false;
      if (strokeFilter === '7-12' && (entry.st < 7 || entry.st > 12)) return false;
      if (strokeFilter === '13+' && entry.st < 13) return false;
      if (!q) return true;
      const enMeanings = isEn && enReady ? getEnglishMeaningsSync(entry.c) : [];
      return (
        entry.c.includes(q) ||
        (showHanViet && entry.hv.toLowerCase().includes(q)) ||
        (!isEn && entry.vi.some((v) => v.toLowerCase().includes(q))) ||
        (isEn && enMeanings.some((m) => m.toLowerCase().includes(q))) ||
        entry.on.some((o) => o.toLowerCase().includes(q)) ||
        entry.kun.some((k) => k.toLowerCase().includes(q))
      );
    });
  }, [levelEntries, searchQuery, strokeFilter, isEn, enReady, showHanViet]);

  if (!upperLevel) {
    return <Navigate to={toLocalePath('/levels')} replace />;
  }

  if (level !== upperLevel.toLowerCase()) {
    return <Navigate to={toLocalePath(getJlptCanonicalPath(upperLevel))} replace />;
  }

  const levelInfo = JLPT_SEO_DESCRIPTIONS[upperLevel];
  const seo = buildJlptPageSeo(
    upperLevel,
    levelEntries.length || levelInfo.count,
    isEn ? 'en' : 'vi'
  );
  const displayLabel = isEn ? `JLPT ${upperLevel}` : levelInfo.label;

  return (
    <div className="w-full space-y-5 pb-10 animate-in fade-in duration-150">
      {/* Breadcrumb */}
      <nav
        aria-label={t('levelPage.breadcrumbNav')}
        className="flex flex-wrap items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400"
      >
        <Link to={toLocalePath('/')} className="hover:text-teal-700 dark:hover:text-teal-300 transition-colors">
          {t('levelPage.breadcrumbHome')}
        </Link>
        <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
        <Link to={toLocalePath('/levels')} className="hover:text-teal-700 dark:hover:text-teal-300 transition-colors">
          {t('levelPage.breadcrumbJoyo')}
        </Link>
        <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
        <span className="text-slate-900 dark:text-slate-100 font-bold">{displayLabel}</span>
      </nav>

      {/* Hero Banner */}
      <header className="bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200/90 dark:border-slate-700/80 shadow-xs p-5 sm:p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <span
                className={`px-2.5 py-0.5 text-xs rounded-lg border font-bold ${getJlptBadgeClass(
                  upperLevel
                )}`}
              >
                {displayLabel}
              </span>
              <span className="text-xs font-mono font-bold text-slate-500 dark:text-slate-400 tabular-nums">
                {t('levelPage.kanjiCount', { count: levelEntries.length || levelInfo.count })}
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-slate-100 tracking-tight">
              {seo.h1}
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300 max-w-3xl leading-relaxed">
              {isEn ? seo.description : levelInfo.summary}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Link
              to={toLocalePath(`/levels?level=${upperLevel}`)}
              className="px-4 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold flex items-center gap-1.5 transition-colors shadow-xs"
            >
              <PenTool className="w-4 h-4" />
              <span>{t('levelPage.practiceBtn', { level: upperLevel })}</span>
            </Link>
            <Link
              to={toLocalePath('/bo-thu')}
              className="px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-xs font-bold flex items-center gap-1.5 transition-colors"
            >
              <Layers3 className="w-4 h-4 text-teal-700 dark:text-teal-400" />
              <span>{t('levelPage.radicalsBtn')}</span>
            </Link>
          </div>
        </div>

        {/* JLPT Level Switcher */}
        <nav
          aria-label={t('levelPage.levelSwitcherNav')}
          className="flex flex-wrap items-center gap-2 pt-3 border-t border-slate-100 dark:border-slate-800"
        >
          {JLPT_LEVEL_LOWER_LIST.map((lvl) => {
            const up = lvl.toUpperCase() as keyof typeof JLPT_SEO_DESCRIPTIONS;
            const active = up === upperLevel;
            return (
              <Link
                key={lvl}
                to={toLocalePath(`/jlpt/${lvl}`)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border transition-colors ${
                  active
                    ? 'bg-teal-700 text-white border-teal-800 shadow-2xs'
                    : 'bg-slate-50 dark:bg-slate-900 hover:bg-teal-50 dark:hover:bg-teal-950/60 text-slate-700 dark:text-slate-200 hover:text-teal-900 dark:hover:text-teal-200 border-slate-200 dark:border-slate-700/80'
                }`}
              >
                {up} ({JLPT_SEO_DESCRIPTIONS[up].count})
              </Link>
            );
          })}
        </nav>
      </header>

      {/* Filter Bar */}
      <div className="bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200/90 dark:border-slate-700/80 shadow-xs p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center gap-2.5">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t('levelPage.searchPlaceholder', { level: upperLevel })}
            className="w-full pl-9 pr-9 h-10 text-xs sm:text-sm bg-slate-50 dark:bg-slate-900 focus:bg-white dark:focus:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700/80 focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-700 font-medium"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer"
              aria-label={t('levelPage.clearSearch')}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <select
          value={strokeFilter}
          onChange={(e) => setStrokeFilter(e.target.value as any)}
          aria-label={t('levelPage.strokeFilterAria')}
          className="h-10 px-3 text-xs font-semibold bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700/80 rounded-xl text-slate-700 dark:text-slate-200 focus:outline-none focus:border-teal-700 cursor-pointer"
        >
          <option value="all">{t('levelPage.allStrokes')}</option>
          <option value="1-6">{t('levelPage.strokesRange', { range: '1–6' })}</option>
          <option value="7-12">{t('levelPage.strokesRange', { range: '7–12' })}</option>
          <option value="13+">{t('levelPage.strokesPlus')}</option>
        </select>

        <span className="text-xs font-mono font-bold text-slate-500 dark:text-slate-400 tabular-nums shrink-0 self-end sm:self-center">
          {t('levelPage.countChars', { count: filteredEntries.length })}
        </span>
      </div>

      {/* Kanji Cards Grid */}
      {isLoading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
          {Array.from({ length: 18 }).map((_, i) => (
            <div
              key={i}
              className="h-32 rounded-2xl bg-white dark:bg-[#131c2e] border border-slate-200 dark:border-slate-700/80 animate-pulse"
            />
          ))}
        </div>
      ) : filteredEntries.length === 0 ? (
        <div className="bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200 dark:border-slate-700/80 p-10 text-center text-sm text-slate-500 dark:text-slate-400">
          {t('levelPage.noMatch')}
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5 sm:gap-3">
          {filteredEntries.map((entry) => {
            const enMeanings = isEn && enReady ? getEnglishMeaningsSync(entry.c) : [];
            const meaningsText = isEn
              ? enMeanings.join(', ')
              : entry.vi.join(', ');
            return (
              <Link
                key={entry.c}
                to={toLocalePath(getKanjiCanonicalPath(entry.c))}
                className="bg-white dark:bg-[#131c2e] hover:bg-teal-50/50 dark:hover:bg-teal-950/60 border border-slate-200 dark:border-slate-700/80 hover:border-teal-400 rounded-2xl p-3.5 flex flex-col justify-between gap-2 transition-all group shadow-2xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="font-kanji font-black text-3xl sm:text-4xl text-slate-900 dark:text-slate-100 group-hover:text-teal-800 leading-none">
                    {entry.c}
                  </span>
                  <span className="text-[10px] font-mono font-semibold text-slate-400 tabular-nums">
                    {entry.st}{isEn ? 's' : 'n'}
                  </span>
                </div>

                <div className="space-y-0.5 min-w-0">
                  {showHanViet ? (
                    <div className="text-xs font-extrabold text-teal-800 dark:text-teal-300 uppercase truncate">
                      {entry.hv}
                    </div>
                  ) : (
                    entry.on.length > 0 && (
                      <div className="text-xs font-bold text-teal-800 dark:text-teal-300 truncate">
                        {entry.on[0]}
                      </div>
                    )
                  )}
                  <p className="text-[11px] text-slate-600 dark:text-slate-300 line-clamp-2 leading-snug">
                    {meaningsText}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      )}

      {/* SEO Helpful Note */}
      <section className="bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200/80 dark:border-slate-700/80 p-5 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed flex items-start gap-3">
        <BookOpen className="w-5 h-5 text-teal-700 dark:text-teal-400 shrink-0 mt-0.5" />
        <p>
          {t('levelPage.seoNote', { level: displayLabel })}
        </p>
      </section>
    </div>
  );
};

