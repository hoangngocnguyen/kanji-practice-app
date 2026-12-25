import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { getRadicalCanonicalPath } from '../utils/seoSlug';
import {
  ArrowRight,
  BookOpen,
  Grid,
  Layers3,
  Search,
  X,
} from 'lucide-react';
import { RADICALS_LIST } from '../data/radicalsData';
import { RadicalInfo } from '../types/radical';
import { KanjiCatalogEntry, loadKanjiJoyoCatalog } from '../services/kanjiLevelService';
import { RadicalWorkshopPanel } from './radicals/RadicalWorkshopPanel';
import { RadicalClusterView } from './radicals/RadicalClusterView';
import { useLocale } from '../context/LocaleContext';
import { getPrimaryEnglishMeaningSync, preloadEnglishMeanings } from '../services/kanjiEnService';
import {
  CORE_FEATURED_RADICAL_COUNT,
  CURATED_RADICAL_PROFILES,
  RADICAL_THEME_META,
} from '../data/radicalClusterData';
import {
  findRadicalInfoByAny,
  isCuratedRadical,
  resolveRadicalStudyProfile,
} from '../services/radicalClusterService';
import { RadicalThemeId } from '../types/radicalCluster';

interface RadicalExplorerProps {
  onSelectKanji?: (kanji: string) => void;
  onClose?: () => void;
}

type ExplorerTab = 'workshop' | 'map214';

export const RadicalExplorer: React.FC<RadicalExplorerProps> = ({
  onSelectKanji,
  onClose,
}) => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { t } = useTranslation('tools');
  const { isEn, showHanViet, toLocalePath } = useLocale();
  const [enReady, setEnReady] = useState(false);

  const tabParam = searchParams.get('tab');
  const stemParam = searchParams.get('stem');
  const radicalParam = searchParams.get('radical');
  const kanjiParam = searchParams.get('kanji');

  const [activeTab, setActiveTab] = useState<ExplorerTab>(() => {
    if (tabParam === 'map214') return 'map214';
    return 'workshop';
  });

  const [catalog, setCatalog] = useState<KanjiCatalogEntry[]>([]);

  // 214 Map filter states
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedStrokeFilter, setSelectedStrokeFilter] = useState<number | 'all'>('all');
  const [featuredThemeFilter, setFeaturedThemeFilter] = useState<
    RadicalThemeId | 'core'
  >('core');
  const [showAllHubCards, setShowAllHubCards] = useState<boolean>(false);
  const [selectedRadicalModal, setSelectedRadicalModal] = useState<RadicalInfo | null>(null);

  // Selected deep-link state passed to Workshop
  const [workshopFocus, setWorkshopFocus] = useState<{
    viewMode?: 'stem' | 'radical';
    stem?: string | null;
    radical?: string | null;
    kanji?: string | null;
  }>({
    viewMode: radicalParam && !stemParam ? 'radical' : stemParam ? 'stem' : undefined,
    stem: stemParam,
    radical: radicalParam,
    kanji: kanjiParam,
  });

  useEffect(() => {
    let active = true;
    loadKanjiJoyoCatalog()
      .then((data) => {
        if (active) setCatalog(data);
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

  useEffect(() => {
    if (tabParam === 'map214' || tabParam === 'workshop') {
      setActiveTab(tabParam);
    }
    if (stemParam || radicalParam || kanjiParam) {
      setActiveTab('workshop');
      setWorkshopFocus({
        viewMode: radicalParam && !stemParam ? 'radical' : 'stem',
        stem: stemParam,
        radical: radicalParam,
        kanji: kanjiParam,
      });
    }
  }, [tabParam, stemParam, radicalParam, kanjiParam]);

  const handleSwitchTab = (nextTab: ExplorerTab) => {
    setActiveTab(nextTab);
    const next = new URLSearchParams(searchParams);
    next.set('tab', nextTab);
    setSearchParams(next, { replace: true });
  };

  const handleJumpRadicalToWorkshop = (rad: RadicalInfo) => {
    setSelectedRadicalModal(null);
    const targetRad = rad.variant
      ? rad.variant.split(/[,\s/]+/)[0] || rad.character
      : rad.character;
    setWorkshopFocus({
      viewMode: 'radical',
      stem: null,
      radical: targetRad,
      kanji: null,
    });
    setActiveTab('workshop');
    setSearchParams({ tab: 'workshop', radical: rad.character }, { replace: true });
  };

  const normalizeVi = (value: string) =>
    value
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .trim();

  const availableStrokeCounts = useMemo(() => {
    return Array.from(new Set(RADICALS_LIST.map((r) => r.strokeCount))).sort((a, b) => a - b);
  }, []);

  const filteredRadicals = useMemo(() => {
    const rawQ = searchQuery.toLowerCase().trim();
    const normQ = normalizeVi(searchQuery);
    return RADICALS_LIST.filter((rad) => {
      const matchesSearch =
        !rawQ ||
        rad.character.includes(rawQ) ||
        (rad.variant && rad.variant.includes(rawQ)) ||
        rad.hanViet.toLowerCase().includes(rawQ) ||
        normalizeVi(rad.hanViet).includes(normQ) ||
        rad.meaning.toLowerCase().includes(rawQ) ||
        normalizeVi(rad.meaning).includes(normQ) ||
        rad.number.toString() === rawQ;

      const matchesStroke =
        selectedStrokeFilter === 'all' || rad.strokeCount === selectedStrokeFilter;

      return matchesSearch && matchesStroke;
    });
  }, [searchQuery, selectedStrokeFilter]);

  const radicalsByStroke = useMemo(() => {
    const groups: Record<number, RadicalInfo[]> = {};
    filteredRadicals.forEach((rad) => {
      if (!groups[rad.strokeCount]) {
        groups[rad.strokeCount] = [];
      }
      groups[rad.strokeCount].push(rad);
    });
    return groups;
  }, [filteredRadicals]);

  const themeCounts = useMemo(() => {
    const counts = {
      all: CURATED_RADICAL_PROFILES.length,
      core: Math.min(CORE_FEATURED_RADICAL_COUNT, CURATED_RADICAL_PROFILES.length),
      people: 0,
      nature: 0,
      life: 0,
      other: 0,
    };
    CURATED_RADICAL_PROFILES.forEach((p) => {
      counts[p.theme] += 1;
    });
    return counts;
  }, []);

  const allMatchingHubRadicals = useMemo(() => {
    const source =
      featuredThemeFilter === 'core'
        ? CURATED_RADICAL_PROFILES.slice(0, CORE_FEATURED_RADICAL_COUNT)
        : CURATED_RADICAL_PROFILES.filter((p) => p.theme === featuredThemeFilter);
    return source.map((p) => {
      const info = findRadicalInfoByAny(p.radical);
      const count = p.groups.reduce((sum, g) => sum + g.items.length, 0);
      return { profile: p, info, count };
    });
  }, [featuredThemeFilter]);

  const HUB_PREVIEW_LIMIT = 28;
  const featuredRadicals = useMemo(() => {
    if (showAllHubCards || allMatchingHubRadicals.length <= HUB_PREVIEW_LIMIT) {
      return allMatchingHubRadicals;
    }
    return allMatchingHubRadicals.slice(0, HUB_PREVIEW_LIMIT);
  }, [allMatchingHubRadicals, showAllHubCards]);

  const selectedModalProfile = useMemo(() => {
    if (!selectedRadicalModal) return null;
    return resolveRadicalStudyProfile(selectedRadicalModal, catalog);
  }, [selectedRadicalModal, catalog]);

  return (
    <div className="w-full space-y-5 pb-10 animate-in fade-in duration-150">
      {/* Compact Header & 2-Tab Switcher */}
      <div className="bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200 dark:border-slate-700/80 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <h1 className="text-lg sm:text-xl font-black text-slate-900 dark:text-slate-100 tracking-tight">
          {t('radicalsExplorer.title')}
        </h1>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-0.5 p-0.5 bg-slate-100 dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700/80">
            <button
              type="button"
              onClick={() => handleSwitchTab('workshop')}
              className={`px-3 py-1.5 rounded-md text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'workshop'
                  ? 'bg-teal-700 text-white shadow-2xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Layers3 className="w-3.5 h-3.5 shrink-0" />
              <span>{t('radicalsExplorer.tabWorkshop')}</span>
            </button>

            <button
              type="button"
              onClick={() => handleSwitchTab('map214')}
              className={`px-3 py-1.5 rounded-md text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'map214'
                  ? 'bg-teal-700 text-white shadow-2xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Grid className="w-3.5 h-3.5 shrink-0" />
              <span>{t('radicalsExplorer.tabMap214')}</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => navigate(toLocalePath('/pronunciation?tab=rules'))}
            className="px-3 py-1.5 rounded-lg bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/50 text-teal-800 dark:text-teal-300 border border-teal-200 dark:border-teal-800/70 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
          >
            {t('radicalsExplorer.pronunciationTipBtn')}
          </button>

          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
              title={t('radicalsExplorer.closeTitle')}
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* TAB 1: INTERACTIVE RADICAL BUILDER & FAMILY TREES */}
      {activeTab === 'workshop' && (
        <RadicalWorkshopPanel
          catalog={catalog}
          initialViewMode={workshopFocus.viewMode}
          initialStem={workshopFocus.stem}
          initialRadical={workshopFocus.radical}
          initialKanji={workshopFocus.kanji}
          onInspectKanji={onSelectKanji}
        />
      )}

      {/* TAB 2: 214 KANGXI RADICALS MAP */}
      {activeTab === 'map214' && (
        <div className="space-y-5">
          {/* Curated 214/214 Radicals Hub */}
          <section className="bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200 dark:border-slate-700/80 p-4 sm:p-5 space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-3">
              <div className="space-y-1">
                <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-slate-100 tracking-tight">
                  Đủ {themeCounts.all}/214 bộ thủ — Học 1 bộ, suy ra cả chùm
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
                  Mọi bộ thủ đều đã chia 4 nhóm (Hội ý, Hình thanh, Cấu phần khác, Dễ nhìn nhầm) kèm Học nhanh và Quiz chống nhầm.
                </p>
              </div>

              <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700/80 overflow-x-auto no-scrollbar w-fit max-w-full shrink-0">
                {(
                  [
                    { id: 'core', label: `Cốt lõi (${themeCounts.core})` },
                    { id: 'people', label: `${RADICAL_THEME_META.people.shortLabel} (${themeCounts.people})` },
                    { id: 'nature', label: `${RADICAL_THEME_META.nature.shortLabel} (${themeCounts.nature})` },
                    { id: 'life', label: `${RADICAL_THEME_META.life.shortLabel} (${themeCounts.life})` },
                    { id: 'other', label: `${RADICAL_THEME_META.other.shortLabel} (${themeCounts.other})` },
                  ] as const
                ).map((tab) => {
                  const active = featuredThemeFilter === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => {
                        setFeaturedThemeFilter(tab.id);
                        setShowAllHubCards(false);
                      }}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        active
                          ? 'bg-white dark:bg-[#1e293b] text-teal-700 dark:text-teal-300 shadow-2xs'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {featuredThemeFilter !== 'core' && (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {RADICAL_THEME_META[featuredThemeFilter].description}
              </p>
            )}

            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-7 gap-2.5">
              {featuredRadicals.map(({ profile, info, count }) => (
                <button
                  key={profile.radical}
                  type="button"
                  onClick={() => {
                    if (info) setSelectedRadicalModal(info);
                  }}
                  className="bg-slate-50/75 dark:bg-slate-900/70 hover:bg-teal-50/70 dark:hover:bg-teal-950/60 border border-slate-200/90 dark:border-slate-700/80 hover:border-teal-400 dark:hover:border-teal-600 rounded-xl p-3 flex flex-col items-start justify-between text-left gap-1.5 transition-colors cursor-pointer group"
                >
                  <div className="w-full flex items-baseline justify-between gap-1">
                    <span className="font-kanji font-black text-2xl sm:text-[28px] text-slate-900 dark:text-slate-100 group-hover:text-teal-700 dark:group-hover:text-teal-300 leading-none">
                      {profile.radical}
                      {profile.displayVariant && (
                        <span className="text-sm font-semibold text-teal-600 dark:text-teal-400 ml-0.5">
                          /{profile.displayVariant}
                        </span>
                      )}
                    </span>
                    <span className="text-[11px] font-medium text-slate-400 dark:text-slate-500 tabular-nums shrink-0">
                      {count}
                    </span>
                  </div>

                  <div className="w-full min-w-0">
                    <div className="text-xs font-extrabold text-slate-900 dark:text-slate-100 uppercase truncate">
                      {profile.hanViet}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {profile.coreMeaning}
                    </div>
                  </div>
                </button>
              ))}
            </div>

            {allMatchingHubRadicals.length > HUB_PREVIEW_LIMIT && (
              <div className="flex justify-center pt-1">
                <button
                  type="button"
                  onClick={() => setShowAllHubCards((prev) => !prev)}
                  className="px-4 py-1.5 rounded-lg text-xs font-bold text-teal-700 dark:text-teal-300 bg-teal-50/70 dark:bg-teal-950/50 hover:bg-teal-100 dark:hover:bg-teal-900/60 border border-teal-200 dark:border-teal-800/70 transition-colors cursor-pointer whitespace-nowrap"
                >
                  {showAllHubCards
                    ? 'Thu gọn danh sách'
                    : `Xem thêm ${allMatchingHubRadicals.length - HUB_PREVIEW_LIMIT} bộ thủ`}
                </button>
              </div>
            )}
          </section>

          <div className="sticky top-16 sm:top-[68px] z-20 bg-white/95 dark:bg-[#131c2e] backdrop-blur-md rounded-xl border border-slate-200 dark:border-slate-700/80 shadow-xs p-3.5 sm:p-4 space-y-2.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="relative flex-1">
                <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={isEn ? t('radicalsExplorer.searchPlaceholderEn') : t('radicalsExplorer.searchPlaceholder')}
                  className="w-full pl-9 sm:pl-10 pr-12 py-2 bg-slate-50 dark:bg-slate-900 hover:bg-slate-100/70 dark:hover:bg-slate-800 focus:bg-white dark:focus:bg-slate-900 border border-slate-200 dark:border-slate-700/80 rounded-xl text-xs sm:text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:border-teal-600 transition-colors font-medium"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 font-bold cursor-pointer"
                  >
                    {t('radicalsExplorer.clearBtn')}
                  </button>
                )}
              </div>

              <span className="text-xs font-mono font-bold text-teal-800 dark:text-teal-300 tabular-nums shrink-0 self-end sm:self-auto">
                {t('radicalsExplorer.countFraction', { found: filteredRadicals.length })}
              </span>
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar pt-1 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setSelectedStrokeFilter('all')}
                className={`px-3 py-1.5 text-xs font-bold rounded-xl whitespace-nowrap transition-colors cursor-pointer shrink-0 ${
                  selectedStrokeFilter === 'all'
                    ? 'bg-teal-700 text-white shadow-xs'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700/80 hover:bg-teal-50 dark:hover:bg-teal-950/60'
                }`}
              >
                {t('radicalsExplorer.filterAll')}
              </button>
              {availableStrokeCounts.map((num) => (
                <button
                  key={num}
                  type="button"
                  onClick={() => setSelectedStrokeFilter(num)}
                  className={`px-2.5 py-1.5 text-xs font-bold rounded-xl whitespace-nowrap transition-colors cursor-pointer shrink-0 ${
                    selectedStrokeFilter === num
                      ? 'bg-teal-700 text-white shadow-xs'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700/80 hover:bg-teal-50 dark:hover:bg-teal-950/60'
                  }`}
                >
                  {t('radicalsExplorer.strokeChip', { count: num })}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-6">
            {Object.keys(radicalsByStroke).length === 0 ? (
              <div className="bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200 dark:border-slate-700/80 p-12 text-center text-slate-400 font-medium">
                {t('radicalsExplorer.emptySearch', { query: searchQuery })}
              </div>
            ) : (
              Object.keys(radicalsByStroke)
                .map(Number)
                .sort((a, b) => a - b)
                .map((strokeNum) => (
                  <div key={strokeNum} className="space-y-3">
                    <div className="flex items-center gap-2 pb-1.5 border-b border-slate-200 dark:border-slate-700/80 text-xs font-bold">
                      <span className="text-teal-800 dark:text-teal-300 uppercase tracking-wider">
                        {t('radicalsExplorer.strokeSection', { count: strokeNum })}
                      </span>
                      <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
                        ·
                      </span>
                      <span className="font-medium text-slate-500 dark:text-slate-400">
                        {t('radicalsExplorer.groupCount', { count: radicalsByStroke[strokeNum].length })}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8 gap-2.5 sm:gap-3">
                      {radicalsByStroke[strokeNum].map((rad) => {
                        const radEn = isEn && enReady ? getPrimaryEnglishMeaningSync(rad.character) : '';
                        const curated = isCuratedRadical(rad.character);
                        return (
                          <button
                            key={rad.number}
                            type="button"
                            onClick={() => setSelectedRadicalModal(rad)}
                            className={`bg-white dark:bg-[#131c2e] hover:bg-teal-50/60 dark:hover:bg-teal-950/60 border rounded-xl p-3 flex flex-col items-center justify-between text-center transition-all cursor-pointer group min-h-[110px] ${
                              curated
                                ? 'border-teal-300/90 dark:border-teal-700/80'
                                : 'border-slate-200 dark:border-slate-700/80 hover:border-teal-400'
                            }`}
                          >
                            <div className="w-full flex items-center justify-between text-[10px] leading-none">
                              <span className="font-mono text-slate-400 font-medium tabular-nums">
                                #{rad.number}
                              </span>
                              {curated && (
                                <span className="font-semibold text-teal-700 dark:text-teal-400">
                                  4 nhóm
                                </span>
                              )}
                            </div>

                            <div className="text-2xl sm:text-3xl font-kanji font-black text-slate-900 dark:text-slate-100 group-hover:text-teal-800 transition-colors my-1">
                              {rad.character}
                              {rad.variant && rad.variant !== rad.character && (
                                <span className="text-xs font-normal text-teal-600 ml-1">
                                  ({rad.variant})
                                </span>
                              )}
                            </div>

                            <div className="w-full">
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
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))
            )}
          </div>
        </div>
      )}

      {/* Radical Detail Quick-View Modal with 4-Group Cluster View */}
      {selectedRadicalModal && selectedModalProfile && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
          onClick={() => setSelectedRadicalModal(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white dark:bg-[#131c2e] border border-slate-200 dark:border-slate-700/80 rounded-2xl p-4 sm:p-6 max-w-3xl w-full max-h-[88vh] flex flex-col shadow-2xl relative animate-in fade-in zoom-in-95 duration-200 overflow-hidden"
          >
            <button
              type="button"
              onClick={() => setSelectedRadicalModal(null)}
              className="absolute top-3 right-3 sm:top-4 sm:right-4 p-2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl cursor-pointer z-10"
              title={t('radicalsExplorer.closeTitle')}
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex flex-wrap items-center gap-3 sm:gap-4 mb-4 pb-3.5 border-b border-slate-100 dark:border-slate-800 shrink-0 pr-10">
              <div className="w-12 h-12 sm:w-16 sm:h-16 rounded-2xl bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800/70 text-teal-900 dark:text-teal-200 font-kanji font-black text-2xl sm:text-4xl flex items-center justify-center shrink-0">
                {selectedRadicalModal.character}
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-[11px] sm:text-xs font-mono font-semibold text-teal-700 dark:text-teal-400 tabular-nums">
                  {t('radicalsExplorer.modalMeta', {
                    num: selectedRadicalModal.number,
                    strokes: selectedRadicalModal.strokeCount,
                  })}
                  {' · '}
                  {selectedModalProfile.totalKanjiCount} chữ
                  {selectedModalProfile.isCurated ? ' · Đã biên soạn 4 nhóm' : ''}
                </div>
                <h3 className="text-base sm:text-xl font-extrabold text-slate-900 dark:text-slate-100 truncate">
                  {showHanViet
                    ? selectedRadicalModal.hanViet
                    : selectedRadicalModal.hiragana || selectedRadicalModal.character}{' '}
                  {selectedModalProfile.displayVariant
                    ? `(${selectedModalProfile.displayVariant})`
                    : ''}
                </h3>
                <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mt-0.5">
                  {selectedModalProfile.coreMeaning}
                </p>
              </div>

              <div className="flex items-center gap-1.5 shrink-0 w-full sm:w-auto pt-1 sm:pt-0">
                <Link
                  to={toLocalePath(getRadicalCanonicalPath(selectedRadicalModal))}
                  onClick={() => {
                    setSelectedRadicalModal(null);
                    if (onClose) onClose();
                  }}
                  className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-xs font-bold flex items-center gap-1 transition-colors shrink-0 whitespace-nowrap"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>{t('radicalsExplorer.radicalPageBtn')}</span>
                </Link>
                <button
                  type="button"
                  onClick={() => handleJumpRadicalToWorkshop(selectedRadicalModal)}
                  className="px-3 py-1.5 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold flex items-center gap-1 cursor-pointer shrink-0 whitespace-nowrap"
                >
                  <span>{t('radicalsExplorer.workshopBtn')}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto pr-1 scrollbar-thin">
              <RadicalClusterView
                profile={selectedModalProfile}
                compact
                onSelectKanji={(k) => {
                  if (onSelectKanji) onSelectKanji(k);
                  setSelectedRadicalModal(null);
                  if (onClose) onClose();
                }}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
