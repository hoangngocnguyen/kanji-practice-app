import React, { useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, ArrowRight, BookOpen, ChevronRight, Grid, Layers3 } from 'lucide-react';
import {
  findRadicalBySlugOrParam,
  getRadicalCanonicalPath,
  RADICALS_WITH_SLUG,
} from '../utils/seoSlug';
import { KanjiCatalogEntry, loadKanjiJoyoCatalog } from '../services/kanjiLevelService';
import { useLocale } from '../context/LocaleContext';
import { getPrimaryEnglishMeaningSync, preloadEnglishMeanings } from '../services/kanjiEnService';
import { RadicalClusterView } from '../components/radicals/RadicalClusterView';
import { RadicalDirectoryView } from '../components/radicals/RadicalDirectoryView';
import { resolveRadicalStudyProfile } from '../services/radicalClusterService';

export const RadicalDetailPage: React.FC = () => {
  const { slug } = useParams<{ slug?: string }>();
  const { t } = useTranslation('tools');
  const { isEn, showHanViet, toLocalePath } = useLocale();
  const [enReady, setEnReady] = useState(false);
  const [catalog, setCatalog] = useState<KanjiCatalogEntry[]>([]);

  useEffect(() => {
    let active = true;
    loadKanjiJoyoCatalog()
      .then((rows) => {
        if (active) setCatalog(rows);
      })
      .catch(() => {});
    if (isEn) {
      preloadEnglishMeanings()
        .then(() => {
          if (active) setEnReady(true);
        })
        .catch(() => {});
    }
    return () => {
      active = false;
    };
  }, [isEn]);

  const matchedRadical = useMemo(() => {
    if (!slug) return undefined;
    return findRadicalBySlugOrParam(slug);
  }, [slug]);

  const resolvedProfile = useMemo(() => {
    if (!matchedRadical) return null;
    return resolveRadicalStudyProfile(matchedRadical, catalog);
  }, [matchedRadical, catalog]);

  // Missing slug -> unified /bo-thu directory
  if (!slug) {
    return (
      <div className="w-full space-y-5 pb-10 animate-in fade-in duration-150">
        <div className="bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200 dark:border-slate-700/80 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <h1 className="text-lg sm:text-xl font-black text-slate-900 dark:text-slate-100 tracking-tight">
            {t('radicalsExplorer.title')}
          </h1>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-0.5 p-0.5 bg-slate-100 dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700/80">
              <span className="px-3 py-1.5 min-h-[34px] rounded-md text-xs font-bold flex items-center gap-1.5 bg-teal-700 text-white whitespace-nowrap shrink-0">
                <Grid className="w-3.5 h-3.5 shrink-0" />
                <span>{t('radicalsExplorer.tabMap214')}</span>
              </span>
              <Link
                to={toLocalePath('/radicals?tab=phonetic')}
                className="px-3 py-1.5 min-h-[34px] rounded-md text-xs font-bold flex items-center gap-1.5 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
              >
                <Layers3 className="w-3.5 h-3.5 shrink-0" />
                <span>{t('radicalsExplorer.tabWorkshop')}</span>
              </Link>
            </div>

            <Link
              to={toLocalePath('/pronunciation?tab=rules')}
              className="px-3 py-1.5 min-h-[34px] rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-teal-50 dark:hover:bg-teal-950/60 text-slate-700 dark:text-slate-200 hover:text-teal-800 dark:hover:text-teal-300 border border-slate-200 dark:border-slate-700/80 text-xs font-bold inline-flex items-center transition-colors whitespace-nowrap shrink-0"
            >
              {t('radicalsExplorer.pronunciationTipBtn')}
            </Link>
          </div>
        </div>

        <RadicalDirectoryView />
      </div>
    );
  }

  // Slug provided but invalid -> redirect to /bo-thu
  if (!matchedRadical) {
    return <Navigate to={toLocalePath('/bo-thu')} replace />;
  }

  // Non-canonical slug (e.g. /bo-thu/9 or /bo-thu/人) -> redirect to canonical /bo-thu/nhan
  if (slug !== matchedRadical.slug) {
    return <Navigate to={toLocalePath(getRadicalCanonicalPath(matchedRadical))} replace />;
  }

  const prevRad = RADICALS_WITH_SLUG.find((r) => r.number === matchedRadical.number - 1);
  const nextRad = RADICALS_WITH_SLUG.find((r) => r.number === matchedRadical.number + 1);
  const matchedRadEnMeaning = isEn && enReady ? getPrimaryEnglishMeaningSync(matchedRadical.character) : '';

  return (
    <article className="w-full space-y-6 pb-10 animate-in fade-in duration-150">
      {/* Breadcrumb */}
      <nav
        aria-label={t('radicalDetail.breadcrumbAria')}
        className="flex flex-wrap items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400"
      >
        <Link to={toLocalePath('/')} className="hover:text-teal-700 dark:hover:text-teal-300 transition-colors">
          {t('radicalDetail.home')}
        </Link>
        <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
        <Link to={toLocalePath('/bo-thu')} className="hover:text-teal-700 dark:hover:text-teal-300 transition-colors">
          {t('radicalDetail.directoryName')}
        </Link>
        <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
        <span className="text-slate-900 dark:text-slate-100 font-bold">
          {showHanViet
            ? t('radicalDetail.breadcrumbItem', {
                char: matchedRadical.character,
                hv: matchedRadical.hanViet,
              })
            : t('radicalDetail.breadcrumbItemEn', { char: matchedRadical.character })}
        </span>
      </nav>

      {/* Hero Info Card */}
      <header className="bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200/90 dark:border-slate-700/80 shadow-xs p-5 sm:p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center gap-5">
          <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl bg-teal-50 dark:bg-teal-950/60 border-2 border-teal-200 dark:border-teal-800/70 flex items-center justify-center shrink-0">
            <span className="font-kanji font-black text-6xl sm:text-7xl text-teal-800 dark:text-teal-300 leading-none">
              {matchedRadical.character}
            </span>
          </div>

          <div className="flex-1 min-w-0 space-y-2">
            <div className="flex flex-wrap items-center gap-2 text-xs font-mono font-bold text-teal-700 dark:text-teal-400">
              <span>{t('radicalDetail.heroBadgeNum', { num: matchedRadical.number })}</span>
              <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">
                ·
              </span>
              <span>{t('radicalDetail.heroStrokes', { count: matchedRadical.strokeCount })}</span>
              {matchedRadical.variant && (
                <>
                  <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">
                    ·
                  </span>
                  <span className="font-kanji">
                    {t('radicalDetail.heroVariant', { variant: matchedRadical.variant })}
                  </span>
                </>
              )}
            </div>

            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-slate-100 tracking-tight">
              {showHanViet
                ? t('radicalDetail.heroTitle', {
                    char: matchedRadical.character,
                    hv: matchedRadical.hanViet,
                    num: matchedRadical.number,
                    strokes: matchedRadical.strokeCount,
                  })
                : t('radicalDetail.heroTitleEn', {
                    char: matchedRadical.character,
                    num: matchedRadical.number,
                    strokes: matchedRadical.strokeCount,
                  })}
            </h1>

            <p className="text-sm sm:text-base text-slate-700 dark:text-slate-200 font-medium">
              {showHanViet ? (
                <>
                  {t('radicalDetail.meaningLabel')}{' '}
                  <strong className="text-slate-900 dark:text-slate-100">{matchedRadical.meaning}</strong>
                </>
              ) : matchedRadEnMeaning ? (
                <>
                  {t('radicalDetail.meaningLabel')}{' '}
                  <strong className="text-slate-900 dark:text-slate-100">{matchedRadEnMeaning}</strong>
                </>
              ) : null}
              {matchedRadical.hiragana
                ? ` ${t('radicalDetail.jpNameLabel', { name: matchedRadical.hiragana })}`
                : ''}
              {showHanViet && matchedRadical.positionName
                ? ` ${t('radicalDetail.positionLabel', { pos: matchedRadical.positionName })}`
                : !showHanViet && matchedRadical.positionType
                ? ` ${t('radicalDetail.positionLabel', { pos: matchedRadical.positionType })}`
                : ''}
            </p>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <Link
                to={toLocalePath('/bo-thu')}
                className="px-3.5 py-2 min-h-[38px] rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <Grid className="w-3.5 h-3.5 shrink-0" />
                <span>{t('radicalDetail.all214Btn')}</span>
              </Link>
              <Link
                to={toLocalePath('/radicals?tab=phonetic')}
                className="px-3.5 py-2 min-h-[38px] rounded-xl bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/50 text-teal-800 dark:text-teal-300 border border-teal-200 dark:border-teal-800/70 text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <Layers3 className="w-3.5 h-3.5 shrink-0" />
                <span>{t('radicalsExplorer.tabWorkshop')}</span>
              </Link>
            </div>
          </div>
        </div>
      </header>

      {/* 4-Group Cluster Learning View */}
      <section className="bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200/90 dark:border-slate-700/80 shadow-xs p-5 space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-teal-700 dark:text-teal-400" />
            <span>
              {showHanViet
                ? `Học bộ ${matchedRadical.character} (${matchedRadical.hanViet}) theo 4 nhóm`
                : t('radicalDetail.relatedTitleEn', {
                    char: matchedRadical.character,
                    count: resolvedProfile?.totalKanjiCount || 0,
                  })}
            </span>
          </h2>
          {resolvedProfile && (
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400 tabular-nums">
              {resolvedProfile.totalKanjiCount} chữ
              {resolvedProfile.isCurated ? ' · Đã biên soạn sâu' : ' · Tự động ánh xạ'}
            </span>
          )}
        </div>

        {resolvedProfile && resolvedProfile.totalKanjiCount > 0 ? (
          <RadicalClusterView profile={resolvedProfile} />
        ) : (
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {t('radicalDetail.emptyRelated', { char: matchedRadical.character })}
          </p>
        )}
      </section>

      {/* Prev / Next Radical Navigation */}
      <nav
        aria-label={t('radicalDetail.prevNextAria')}
        className="flex flex-wrap items-center justify-between gap-3 pt-2"
      >
        {prevRad ? (
          <Link
            to={toLocalePath(getRadicalCanonicalPath(prevRad))}
            className="px-4 py-2.5 rounded-xl bg-white dark:bg-[#131c2e] hover:bg-slate-50 dark:hover:bg-slate-800/70 border border-slate-200 dark:border-slate-700/80 text-xs font-bold text-slate-800 dark:text-slate-100 inline-flex items-center gap-2 transition-colors"
          >
            <ArrowLeft className="w-4 h-4 text-teal-700 dark:text-teal-400" />
            <span>
              #{prevRad.number} {prevRad.character}
              {showHanViet ? ` (${prevRad.hanViet})` : prevRad.hiragana ? ` (${prevRad.hiragana})` : ''}
            </span>
          </Link>
        ) : (
          <span />
        )}

        {nextRad && (
          <Link
            to={toLocalePath(getRadicalCanonicalPath(nextRad))}
            className="px-4 py-2.5 rounded-xl bg-white dark:bg-[#131c2e] hover:bg-slate-50 dark:hover:bg-slate-800/70 border border-slate-200 dark:border-slate-700/80 text-xs font-bold text-slate-800 dark:text-slate-100 inline-flex items-center gap-2 transition-colors"
          >
            <span>
              #{nextRad.number} {nextRad.character}
              {showHanViet ? ` (${nextRad.hanViet})` : nextRad.hiragana ? ` (${nextRad.hiragana})` : ''}
            </span>
            <ArrowRight className="w-4 h-4 text-teal-700 dark:text-teal-400" />
          </Link>
        )}
      </nav>
    </article>
  );
};
