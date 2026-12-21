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
import { KANJI_DICTIONARY } from '../data/kanjiDictionary';
import { KanjiCatalogEntry, loadKanjiJoyoCatalog } from '../services/kanjiLevelService';
import { RadicalWorkshopPanel } from './radicals/RadicalWorkshopPanel';
import { useLocale } from '../context/LocaleContext';
import { getPrimaryEnglishMeaningSync, preloadEnglishMeanings } from '../services/kanjiEnService';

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

  const filteredRadicals = useMemo(() => {
    return RADICALS_LIST.filter((rad) => {
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        rad.character.includes(q) ||
        (rad.variant && rad.variant.includes(q)) ||
        rad.hanViet.toLowerCase().includes(q) ||
        rad.meaning.toLowerCase().includes(q) ||
        rad.number.toString() === q;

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

  const getKanjiInDictionaryForRadical = (rad: RadicalInfo) => {
    const directMatches = rad.examples;
    const dictMatches = Object.keys(KANJI_DICTIONARY).filter((k) => {
      const info = KANJI_DICTIONARY[k];
      return (
        info.radical?.includes(rad.character) ||
        info.radical?.includes(rad.hanViet) ||
        directMatches.includes(k)
      );
    });
    return Array.from(new Set([...directMatches, ...dictMatches]));
  };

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
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17].map((num) => (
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
                        return (
                          <button
                            key={rad.number}
                            type="button"
                            onClick={() => setSelectedRadicalModal(rad)}
                            className="bg-white dark:bg-[#131c2e] hover:bg-teal-50/60 dark:hover:bg-teal-950/60 border border-slate-200 dark:border-slate-700/80 hover:border-teal-400 rounded-xl p-3 flex flex-col items-center justify-between text-center transition-all cursor-pointer group min-h-[110px]"
                          >
                            <span className="text-[10px] font-mono text-slate-400 self-start font-medium leading-none tabular-nums">
                              #{rad.number}
                            </span>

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

      {/* Radical Detail Popup Modal */}
      {selectedRadicalModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white dark:bg-[#131c2e] border border-slate-200 dark:border-slate-700/80 rounded-xl sm:rounded-2xl p-4 sm:p-6 max-w-xl w-full max-h-[85vh] flex flex-col shadow-2xl relative animate-in fade-in zoom-in-95 duration-200 overflow-hidden">
            <button
              type="button"
              onClick={() => setSelectedRadicalModal(null)}
              className="absolute top-3 right-3 sm:top-4 sm:right-4 p-2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl cursor-pointer z-10"
              title={t('radicalsExplorer.closeTitle')}
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 sm:gap-4 mb-3 sm:mb-4 pb-3 sm:pb-4 border-b border-slate-100 dark:border-slate-800 shrink-0 pr-8">
              <div className="w-12 h-12 sm:w-16 sm:h-16 rounded-xl sm:rounded-2xl bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800/70 text-teal-900 dark:text-teal-200 font-kanji font-black text-2xl sm:text-4xl flex items-center justify-center shrink-0">
                {selectedRadicalModal.character}
              </div>
              <div className="min-w-0">
                <span className="text-[10px] sm:text-xs font-mono font-bold text-teal-700 dark:text-teal-400">
                  {t('radicalsExplorer.modalMeta', {
                    num: selectedRadicalModal.number,
                    strokes: selectedRadicalModal.strokeCount,
                  })}
                </span>
                <h3 className="text-base sm:text-xl font-extrabold text-slate-900 dark:text-slate-100 truncate">
                  {showHanViet
                    ? selectedRadicalModal.hanViet
                    : selectedRadicalModal.hiragana || selectedRadicalModal.character}{' '}
                  {selectedRadicalModal.variant ? `(${selectedRadicalModal.variant})` : ''}
                </h3>
                {(showHanViet
                  ? selectedRadicalModal.meaning
                  : isEn && enReady
                  ? getPrimaryEnglishMeaningSync(selectedRadicalModal.character)
                  : '') && (
                  <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mt-0.5">
                    {showHanViet
                      ? selectedRadicalModal.meaning
                      : getPrimaryEnglishMeaningSync(selectedRadicalModal.character)}
                  </p>
                )}
              </div>
            </div>

            <div className="flex-1 min-h-0 flex flex-col">
              <div className="flex items-center justify-between gap-2 mb-2 shrink-0">
                <h4 className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                  <BookOpen className="w-4 h-4 text-teal-600" />
                  <span>{t('radicalsExplorer.sameRadicalTitle')}</span>
                </h4>

                <div className="flex items-center gap-1.5 shrink-0">
                  <Link
                    to={toLocalePath(getRadicalCanonicalPath(selectedRadicalModal))}
                    onClick={() => {
                      setSelectedRadicalModal(null);
                      if (onClose) onClose();
                    }}
                    className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-xs font-bold flex items-center gap-1 transition-colors shrink-0"
                  >
                    <span>{t('radicalsExplorer.radicalPageBtn')}</span>
                  </Link>
                  <button
                    type="button"
                    onClick={() => handleJumpRadicalToWorkshop(selectedRadicalModal)}
                    className="px-3 py-1.5 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold flex items-center gap-1 cursor-pointer shrink-0"
                  >
                    <span>{t('radicalsExplorer.workshopBtn')}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-4 sm:grid-cols-5 md:grid-cols-6 gap-2 overflow-y-auto p-1 scrollbar-thin flex-1 min-h-0">
                {getKanjiInDictionaryForRadical(selectedRadicalModal).map((k, i) => {
                  const subLabel = showHanViet
                    ? KANJI_DICTIONARY[k]?.hanViet
                    : isEn && enReady
                    ? getPrimaryEnglishMeaningSync(k)
                    : '';
                  return (
                    <button
                      key={i}
                      type="button"
                      onClick={() => {
                        if (onSelectKanji) onSelectKanji(k);
                        setSelectedRadicalModal(null);
                        if (onClose) onClose();
                      }}
                      className="p-2 sm:p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 hover:bg-teal-50 dark:hover:bg-teal-950/60 border border-slate-200 dark:border-slate-700/80 hover:border-teal-300 dark:hover:border-teal-700 transition-all flex flex-col items-center justify-center group cursor-pointer"
                    >
                      <span className="text-xl sm:text-2xl font-kanji font-black text-slate-900 dark:text-slate-100 group-hover:text-teal-800">
                        {k}
                      </span>
                      {subLabel && (
                        <span className="text-[9px] sm:text-[10px] font-semibold text-slate-500 dark:text-slate-400 mt-0.5 truncate w-full text-center">
                          {subLabel}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
