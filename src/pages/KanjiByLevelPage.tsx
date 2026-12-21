import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Search,
  LayoutGrid,
  Table as TableIcon,
  Grid,
  PlayCircle,
  RotateCcw,
  Repeat1,
  Repeat,
  Volume2,
  FolderPlus,
  CheckSquare,
  Square,
  BookOpen,
  ArrowUp,
  Loader2,
  X,
  Printer,
  Layers3,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { KanjiDetail, KanjiExample, KanjiItem } from '../types/kanji';
import { useKanji } from '../context/KanjiContext';
import { useTranslation } from 'react-i18next';
import { useLocale } from '../context/LocaleContext';
import { getEnglishMeaningsSync, preloadEnglishMeanings } from '../services/kanjiEnService';
import { usePageLoadingIndicator } from '../context/LoadingContext';
import { KanjiListRowsSkeleton } from '../components/PageSkeletons';
import { KanjiSvgView } from '../components/KanjiSvgView';
import { KanjiGridOverlay } from '../components/KanjiGridOverlay';
import { KanjiLevelQuiz } from '../components/KanjiLevelQuiz';
import { AddKanjiToDeckModal } from '../components/AddKanjiToDeckModal';
import { KanjiPrintModal } from '../components/KanjiPrintModal';
import { InteractiveDrillsModal } from '../components/InteractiveDrillsModal';
import {
  KanjiCatalogEntry,
  KanjiLevelTab,
  LEVEL_METADATA,
  catalogEntryToKanjiDetail,
  catalogEntryToKanjiItem,
  getStaticCompoundsForKanji,
  getStaticSentencesForKanji,
  loadKanjiCompoundsStatic,
  loadKanjiJoyoCatalog,
  loadKanjiSentencesStatic,
} from '../services/kanjiLevelService';
import {
  fetchSupplementCompoundsForKanji,
  getCachedSupplementCompounds,
} from '../utils/kanjiApi';
import { speakJapanese } from '../utils/speech';
import { QuizTileIcon } from '../components/icons/QuizTileIcon';

const LOAD_MORE_BATCH = 48;

export const KanjiByLevelPage: React.FC = () => {
  const { openKanjiPracticeModal, includeGrid, setIncludeGrid } = useKanji();
  const { isEn, toLocalePath, formatNumber } = useLocale();
  const { t } = useTranslation(['kanji', 'common']);
  const [searchParams, setSearchParams] = useSearchParams();
  const [enReady, setEnReady] = useState(false);

  useEffect(() => {
    if (!isEn) return;
    let mounted = true;
    preloadEnglishMeanings().then(() => { if (mounted) setEnReady(true); }).catch(() => {});
    return () => { mounted = false; };
  }, [isEn]);

  const [catalog, setCatalog] = useState<KanjiCatalogEntry[]>([]);
  const [isLoadingCatalog, setIsLoadingCatalog] = useState<boolean>(true);
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const [staticSentencesLoaded, setStaticSentencesLoaded] = useState<boolean>(false);
  const [staticCompoundsLoaded, setStaticCompoundsLoaded] = useState<boolean>(false);
  const [supplementedCompoundsMap, setSupplementedCompoundsMap] = useState<
    Record<string, KanjiExample[]>
  >({});
  const [loadingCompoundsMap, setLoadingCompoundsMap] = useState<Record<string, boolean>>({});
  const attemptedSuppCharsRef = useRef<Set<string>>(new Set());
  const [expandedExampleChars, setExpandedExampleChars] = useState<Record<string, boolean>>({});

  const initialLevelFromUrl = searchParams.get('level');
  const validInitialLevel: KanjiLevelTab = LEVEL_METADATA.some(
    (m) => m.key === initialLevelFromUrl
  )
    ? (initialLevelFromUrl as KanjiLevelTab)
    : 'N5';

  const [activeLevel, setActiveLevel] = useState<KanjiLevelTab>(validInitialLevel);
  const [subMode, setSubMode] = useState<'list' | 'quiz'>('list');
  const [viewMode, setViewMode] = useState<'rows' | 'grid'>('rows');

  useEffect(() => {
    const lvl = searchParams.get('level');
    if (lvl && LEVEL_METADATA.some((m) => m.key === lvl)) {
      setActiveLevel(lvl as KanjiLevelTab);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const [searchQuery, setSearchQuery] = useState<string>('');
  const [strokeFilter, setStrokeFilter] = useState<string>('all');
  const [visibleCount, setVisibleCount] = useState<number>(LOAD_MORE_BATCH);

  // Per-character SVG stroke animation state
  const [animStateMap, setAnimStateMap] = useState<
    Record<string, { animKey: number; mode: 'off' | 'once' | 'infinite' }>
  >({});

  // Multi-select state for creating flashcards / custom quiz
  const [isSelectMode, setIsSelectMode] = useState<boolean>(false);
  const [selectedChars, setSelectedChars] = useState<string[]>([]);

  // Add to deck, drills & print modal state
  const [deckModalEntries, setDeckModalEntries] = useState<KanjiDetail[]>([]);
  const [isDeckModalOpen, setIsDeckModalOpen] = useState<boolean>(false);
  const [suggestedDeckName, setSuggestedDeckName] = useState<string>('JLPT N5');
  const [isPrintModalOpen, setIsPrintModalOpen] = useState<boolean>(false);
  const [isDrillsModalOpen, setIsDrillsModalOpen] = useState<boolean>(false);

  useEffect(() => {
    let mounted = true;
    setIsLoadingCatalog(true);

    Promise.all([
      loadKanjiJoyoCatalog(),
      loadKanjiSentencesStatic(),
      loadKanjiCompoundsStatic(),
    ])
      .then(([catalogData]) => {
        if (mounted) {
          setCatalog(catalogData);
          setStaticSentencesLoaded(true);
          setStaticCompoundsLoaded(true);
          setCatalogError(null);
        }
      })
      .catch(() => {
        if (mounted) {
          setCatalogError(t('levels.catalogError'));
        }
      })
      .finally(() => {
        if (mounted) setIsLoadingCatalog(false);
      });

    return () => {
      mounted = false;
    };
  }, [t]);

  usePageLoadingIndicator('kanji-by-level', isLoadingCatalog);

  const currentLevelMeta = useMemo(
    () => LEVEL_METADATA.find((m) => m.key === activeLevel) || LEVEL_METADATA[0],
    [activeLevel]
  );

  // All entries matching the active level tab
  const levelPool = useMemo(() => {
    if (activeLevel === 'JOYO') return catalog;
    return catalog.filter((entry) => entry.lv === activeLevel);
  }, [catalog, activeLevel]);

  const getCompoundsForChar = useCallback(
    (char: string): KanjiExample[] => {
      const base = staticCompoundsLoaded ? getStaticCompoundsForKanji(char, 4) : [];
      const supp =
        supplementedCompoundsMap[char] || getCachedSupplementCompounds(char) || [];
      if (supp.length === 0) return base;

      const merged: KanjiExample[] = [...base];
      const seen = new Set(base.map((b) => b.word));
      for (const item of supp) {
        if (!item?.word || seen.has(item.word)) continue;
        seen.add(item.word);
        merged.push(item);
        if (merged.length >= 4) break;
      }
      return merged;
    },
    [staticCompoundsLoaded, supplementedCompoundsMap]
  );

  // Filtered entries by search query and stroke count
  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return levelPool.filter((entry) => {
      if (strokeFilter === '1-6' && entry.st > 6) return false;
      if (strokeFilter === '7-12' && (entry.st < 7 || entry.st > 12)) return false;
      if (strokeFilter === '13+' && entry.st < 13) return false;

      if (!q) return true;
      if (
        entry.c.includes(q) ||
        (!isEn && entry.hv.toLowerCase().includes(q)) ||
        (!isEn && entry.vi.some((v) => v.toLowerCase().includes(q))) ||
        (isEn && enReady && getEnglishMeaningsSync(entry.c).some((m) => m.toLowerCase().includes(q))) ||
        entry.on.some((o) => o.toLowerCase().includes(q)) ||
        entry.kun.some((k) => k.toLowerCase().includes(q))
      ) {
        return true;
      }

      const compounds = getCompoundsForChar(entry.c);
      return compounds.some(
        (ex) =>
          ex.word.includes(q) ||
          ex.reading.toLowerCase().includes(q) ||
          (!isEn && ex.hanViet.toLowerCase().includes(q)) ||
          (!isEn && ex.meaning.toLowerCase().includes(q))
      );
    });
  }, [levelPool, searchQuery, strokeFilter, getCompoundsForChar, isEn, enReady]);

  // Reset visibleCount cleanly whenever level or filter changes
  useEffect(() => {
    setVisibleCount(LOAD_MORE_BATCH);
  }, [activeLevel, searchQuery, strokeFilter]);

  // Visible slice for Load More pagination
  const visibleEntries = useMemo(
    () => filteredEntries.slice(0, visibleCount),
    [filteredEntries, visibleCount]
  );

  // Tự động bổ sung từ ghép nếu chữ đang hiển thị có dưới 3 từ ghép trong kho tĩnh
  useEffect(() => {
    if (!staticCompoundsLoaded || subMode !== 'list' || viewMode !== 'rows') return;

    const immediateCached: Record<string, KanjiExample[]> = {};
    const charsToFetch: string[] = [];

    for (const entry of visibleEntries) {
      const staticList = getStaticCompoundsForKanji(entry.c, 4);
      if (staticList.length >= 3) continue;

      const cachedSupp = getCachedSupplementCompounds(entry.c);
      if (cachedSupp && cachedSupp.length > 0 && !supplementedCompoundsMap[entry.c]) {
        immediateCached[entry.c] = cachedSupp;
        attemptedSuppCharsRef.current.add(entry.c);
        continue;
      }

      if (!attemptedSuppCharsRef.current.has(entry.c)) {
        attemptedSuppCharsRef.current.add(entry.c);
        charsToFetch.push(entry.c);
      }
    }

    if (Object.keys(immediateCached).length > 0) {
      setSupplementedCompoundsMap((prev) => ({ ...prev, ...immediateCached }));
    }

    if (charsToFetch.length === 0) return;

    let cancelled = false;
    setLoadingCompoundsMap((prev) => {
      const next = { ...prev };
      charsToFetch.forEach((c) => {
        next[c] = true;
      });
      return next;
    });

    (async () => {
      const batchSize = 3;
      for (let i = 0; i < charsToFetch.length; i += batchSize) {
        if (cancelled) break;
        const batch = charsToFetch.slice(i, i + batchSize);
        const results = await Promise.all(
          batch.map(async (ch) => ({
            ch,
            items: await fetchSupplementCompoundsForKanji(ch, 4),
          }))
        );
        if (cancelled) break;

        setSupplementedCompoundsMap((prev) => {
          const next = { ...prev };
          for (const { ch, items } of results) {
            if (items.length > 0) next[ch] = items;
          }
          return next;
        });
        setLoadingCompoundsMap((prev) => {
          const next = { ...prev };
          for (const { ch } of results) {
            delete next[ch];
          }
          return next;
        });
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [visibleEntries, staticCompoundsLoaded, subMode, viewMode]);

  // Convert visible entries to KanjiItem objects for SVG rendering
  const visibleItems = useMemo<KanjiItem[]>(
    () => visibleEntries.map((entry, idx) => catalogEntryToKanjiItem(entry, idx)),
    [visibleEntries]
  );

  // Map char -> entry lookup
  const catalogByChar = useMemo(() => {
    const map = new Map<string, KanjiCatalogEntry>();
    for (const entry of catalog) {
      map.set(entry.c, entry);
    }
    return map;
  }, [catalog]);

  const selectedEntries = useMemo(
    () =>
      selectedChars
        .map((ch) => catalogByChar.get(ch))
        .filter((e): e is KanjiCatalogEntry => Boolean(e)),
    [selectedChars, catalogByChar]
  );

  const selectedCharSet = useMemo(() => new Set(selectedChars), [selectedChars]);

  const printableLevelItems = useMemo<KanjiItem[]>(() => {
    if (selectedEntries.length > 0) {
      return selectedEntries.map((entry, idx) => catalogEntryToKanjiItem(entry, idx));
    }
    return visibleItems;
  }, [selectedEntries, visibleItems]);

  const handleTogglePlayMode = (hex: string) => {
    setAnimStateMap((prev) => {
      const current = prev[hex] || { animKey: 0, mode: 'off' };
      const nextMode: 'off' | 'once' | 'infinite' =
        current.mode === 'off' ? 'once' : current.mode === 'once' ? 'infinite' : 'off';
      return {
        ...prev,
        [hex]: { animKey: current.animKey + 1, mode: nextMode },
      };
    });
  };

  const renderReloadButton = (hex: string, mode: 'off' | 'once' | 'infinite') => {
    let icon = <RotateCcw className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />;
    let btnStyle =
      'bg-white dark:bg-[#131c2e] hover:bg-teal-50 dark:hover:bg-teal-950/60 text-slate-600 dark:text-slate-300 hover:text-teal-800 dark:hover:text-teal-300 border-slate-200 dark:border-slate-700/80 shadow-sm';
    let title = t('levels.playOnce');

    if (mode === 'once') {
      icon = <Repeat1 className="w-3.5 h-3.5 text-white" />;
      btnStyle = 'bg-teal-600 hover:bg-teal-700 text-white border-teal-700 shadow-sm';
      title = t('levels.playLoop');
    } else if (mode === 'infinite') {
      icon = <Repeat className="w-3.5 h-3.5 text-white animate-pulse" />;
      btnStyle = 'bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-700 shadow-sm';
      title = t('levels.playOff');
    }

    return (
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          handleTogglePlayMode(hex);
        }}
        className={`absolute -top-2 -right-2 z-10 p-1.5 rounded-full border transition-all cursor-pointer active:scale-90 hover:scale-105 ${btnStyle}`}
        title={title}
      >
        {icon}
      </button>
    );
  };

  // Open PracticeModal with filtered level context so Left/Right works seamlessly
  const handleInspectEntryChar = useCallback(
    (char: string) => {
      const contextList = filteredEntries.length > 0 ? filteredEntries : levelPool;
      const chars = contextList.map((e) => e.c);
      const prefilledMap: Record<string, KanjiDetail> = {};
      for (const e of contextList) {
        const detail = catalogEntryToKanjiDetail(e);
        const mergedCompounds = getCompoundsForChar(e.c);
        prefilledMap[e.c] =
          mergedCompounds.length > 0 && detail.examples.length === 0
            ? { ...detail, examples: mergedCompounds }
            : detail;
      }
      openKanjiPracticeModal(char, chars, prefilledMap);
    },
    [filteredEntries, levelPool, openKanjiPracticeModal, getCompoundsForChar]
  );

  const toggleSelectChar = (char: string) => {
    setSelectedChars((prev) =>
      prev.includes(char) ? prev.filter((c) => c !== char) : [...prev, char]
    );
  };

  const handleSelectAllVisible = () => {
    const visibleCharSet = visibleEntries.map((e) => e.c);
    setSelectedChars((prev) => Array.from(new Set([...prev, ...visibleCharSet])));
  };

  const openSaveToDeck = (entriesToSave: KanjiCatalogEntry[], deckTitle?: string) => {
    setDeckModalEntries(
      entriesToSave.map((e) => {
        const detail = catalogEntryToKanjiDetail(e);
        const mergedCompounds = getCompoundsForChar(e.c);
        return mergedCompounds.length > 0 && detail.examples.length === 0
          ? { ...detail, examples: mergedCompounds }
          : detail;
      })
    );
    setSuggestedDeckName(
      deckTitle || t('levels.suggestedDeckSelected', { level: currentLevelMeta.label, count: entriesToSave.length })
    );
    setIsDeckModalOpen(true);
  };

  const handleScrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const remainingCount = Math.max(0, filteredEntries.length - visibleCount);

  return (
    <section className="w-full space-y-5 animate-in fade-in duration-200 pb-10">
      {/* Top Level Header & Mode Switcher */}
      <div className="bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200/90 dark:border-slate-700/80 shadow-xs p-4 sm:p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <h1 className="text-lg sm:text-xl font-black text-slate-900 dark:text-slate-100 tracking-tight">
              {t('levels.title')}
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-0.5">
              {isEn
                ? `${currentLevelMeta.label} — ${formatNumber(currentLevelMeta.count)} Kanji characters`
                : currentLevelMeta.desc}
            </p>
          </div>

          {/* List vs Quiz & Radical Drills Mode Controls */}
          <div className="flex flex-wrap items-center gap-2 self-start lg:self-auto shrink-0">
            <div className="inline-flex p-1 bg-slate-100 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700/80">
              <button
                type="button"
                onClick={() => setSubMode('list')}
                className={`px-3.5 py-2 text-xs font-bold rounded-lg flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
                  subMode === 'list'
                    ? 'bg-white dark:bg-[#131c2e] text-teal-900 dark:text-teal-200 shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>{t('levels.studyList')}</span>
              </button>
              <button
                type="button"
                onClick={() => setSubMode('quiz')}
                className={`px-3.5 py-2 text-xs font-bold rounded-lg flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
                  subMode === 'quiz'
                    ? 'bg-teal-700 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <QuizTileIcon className="w-4 h-4" />
                <span>{t('levels.reviewQuiz')}</span>
              </button>
            </div>

            <button
              type="button"
              disabled={levelPool.length < 2}
              onClick={() => setIsDrillsModalOpen(true)}
              className="px-3.5 py-2 text-xs font-bold text-teal-800 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/50 border border-teal-200 dark:border-teal-800/70 rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-45 whitespace-nowrap"
              title={t('levels.drillsTitle')}
            >
              <Layers3 className="w-3.5 h-3.5 shrink-0" />
              <span>{t('levels.drills')}</span>
            </button>

            {activeLevel !== 'JOYO' && (
              <Link
                to={toLocalePath(`/jlpt/${activeLevel.toLowerCase()}`)}
                className="px-3 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 hover:text-teal-900 dark:hover:text-teal-200 bg-slate-100 dark:bg-slate-800 hover:bg-teal-50 dark:hover:bg-teal-950/60 border border-slate-200 dark:border-slate-700/80 rounded-xl transition-colors whitespace-nowrap"
              >
                {t('levels.levelPageLink', { level: activeLevel })}
              </Link>
            )}
          </div>
        </div>

        {/* JLPT N5 -> N1 & Joyo 2.136 Level Selector Tabs */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
          {LEVEL_METADATA.map((meta) => {
            const isActive = activeLevel === meta.key;
            return (
              <button
                key={meta.key}
                type="button"
                onClick={() => setActiveLevel(meta.key)}
                className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                  isActive
                    ? 'bg-teal-700 text-white border-teal-800 shadow-sm'
                    : 'bg-slate-50/70 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 border-slate-200 dark:border-slate-700/80'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-sm font-black">{meta.label}</span>
                  <span
                    className={`text-xs font-bold tabular-nums ${
                      isActive ? 'text-teal-100' : 'text-teal-700 dark:text-teal-400'
                    }`}
                  >
                    {formatNumber(meta.count)}
                  </span>
                </div>
                <div
                  className={`text-[11px] mt-0.5 truncate ${
                    isActive ? 'text-teal-100/90' : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {isEn ? (meta.key === 'JOYO' ? t('levels.allJoyo') : t('levels.levelBadge', { level: meta.key })) : meta.cumulativeLabel}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {isLoadingCatalog ? (
        <KanjiListRowsSkeleton />
      ) : catalogError ? (
        <div className="bg-white dark:bg-[#131c2e] rounded-2xl border border-rose-200 dark:border-rose-800/70 p-8 text-center text-sm text-rose-700 dark:text-rose-400">
          {catalogError}
        </div>
      ) : subMode === 'quiz' ? (
        <KanjiLevelQuiz
          levelLabel={currentLevelMeta.label}
          levelPool={levelPool}
          displayedPool={visibleEntries}
          selectedPool={selectedEntries}
          onInspectChar={handleInspectEntryChar}
          onExportWrongKanji={(details) => {
            setDeckModalEntries(details);
            setSuggestedDeckName(t('levels.suggestedDeckWrong', { level: currentLevelMeta.label }));
            setIsDeckModalOpen(true);
          }}
          onExitQuiz={() => setSubMode('list')}
        />
      ) : (
        <>
          {/* Filter & Display Controls Toolbar */}
          <div className="bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200/90 dark:border-slate-700/80 shadow-xs p-3.5 sm:p-4 space-y-3">
            <div className="flex flex-col lg:flex-row lg:items-center gap-2.5">
              {/* Search Box */}
              <div className="relative flex-1">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t('levels.searchPlaceholder')}
                  className="w-full pl-9 pr-9 h-10 text-xs sm:text-sm bg-slate-50 dark:bg-slate-900 focus:bg-white dark:focus:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700/80 focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-700 font-medium"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer"
                    aria-label={t('levels.clearSearchAria')}
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Stroke Filter + View Toggles */}
              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                <select
                  value={strokeFilter}
                  onChange={(e) => setStrokeFilter(e.target.value)}
                  aria-label={t('levels.filterStrokesAria')}
                  className="h-9 px-2.5 text-xs font-semibold bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700/80 rounded-xl text-slate-700 dark:text-slate-200 focus:outline-none focus:border-teal-700 cursor-pointer"
                >
                  <option value="all">{t('levels.allStrokes')}</option>
                  <option value="1-6">{t('levels.strokes1to6')}</option>
                  <option value="7-12">{t('levels.strokes7to12')}</option>
                  <option value="13+">{t('levels.strokes13plus')}</option>
                </select>

                <button
                  type="button"
                  onClick={() => setIncludeGrid((v) => !v)}
                  className={`h-9 px-2.5 text-xs font-semibold rounded-xl border flex items-center gap-1.5 cursor-pointer transition-all ${
                    includeGrid
                      ? 'bg-teal-50 dark:bg-teal-950/60 border-teal-600 text-teal-900 dark:text-teal-200'
                      : 'bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border-slate-200 dark:border-slate-700/80 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <Grid className="w-3.5 h-3.5" />
                  <span>{t('levels.withGrid')}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setIsSelectMode((v) => !v)}
                  className={`h-9 px-3 text-xs font-bold rounded-xl border flex items-center gap-1.5 cursor-pointer transition-all ${
                    isSelectMode
                      ? 'bg-amber-500 text-white border-amber-600'
                      : 'bg-white dark:bg-[#131c2e] hover:bg-teal-50 dark:hover:bg-teal-950/60 text-teal-800 dark:text-teal-300 border-teal-300 dark:border-teal-700/80'
                  }`}
                >
                  <CheckSquare className="w-3.5 h-3.5" />
                  <span>{isSelectMode ? t('levels.selecting') : t('levels.selectForDeck')}</span>
                  {selectedChars.length > 0 && (
                    <span className="tabular-nums font-black">({selectedChars.length})</span>
                  )}
                </button>

                <button
                  type="button"
                  disabled={printableLevelItems.length === 0}
                  onClick={() => setIsPrintModalOpen(true)}
                  className="h-9 px-3 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-45 text-slate-700 dark:text-slate-200 flex items-center gap-1.5 cursor-pointer disabled:cursor-not-allowed transition-all whitespace-nowrap"
                >
                  <Printer className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
                  <span>
                    {t('levels.printSheet')}
                    {selectedEntries.length > 0 ? ` (${selectedEntries.length})` : ''}
                  </span>
                </button>

                {/* Rows / Grid Switcher */}
                <div className="h-9 inline-flex p-0.5 bg-slate-100 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700/80 items-center gap-0.5 ml-auto sm:ml-0">
                  <button
                    type="button"
                    onClick={() => setViewMode('rows')}
                    className={`h-full px-2.5 text-xs rounded-lg flex items-center gap-1 font-semibold cursor-pointer ${
                      viewMode === 'rows' ? 'bg-teal-800 text-white' : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <TableIcon className="w-3.5 h-3.5" />
                    <span>{t('levels.viewList')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('grid')}
                    className={`h-full px-2.5 text-xs rounded-lg flex items-center gap-1 font-semibold cursor-pointer ${
                      viewMode === 'grid' ? 'bg-teal-800 text-white' : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <LayoutGrid className="w-3.5 h-3.5" />
                    <span>{t('levels.viewGrid')}</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Sub-bar: Status count & Select-all helper */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300">
              <div className="tabular-nums">
                {t('levels.showingPrefix')}
                <strong className="text-slate-900 dark:text-slate-100">{visibleEntries.length}</strong> /{' '}
                <strong className="text-teal-800 dark:text-teal-300">{filteredEntries.length}</strong>{' '}
                {t('unitChar', { count: filteredEntries.length })}
                {searchQuery || strokeFilter !== 'all'
                  ? ` (${t('levels.inLevel')} ${currentLevelMeta.label})`
                  : ` · ${currentLevelMeta.label}`}
                <span className="hidden sm:inline text-slate-400">
                  {' '}
                  · {t('levels.clickHint')}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {isSelectMode && visibleEntries.length > 0 && (
                  <button
                    type="button"
                    onClick={handleSelectAllVisible}
                    className="text-xs font-semibold text-teal-800 dark:text-teal-300 hover:underline cursor-pointer"
                  >
                    {t('levels.selectVisible', { count: visibleEntries.length })}
                  </button>
                )}
                {selectedChars.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setSelectedChars([])}
                    className="text-xs font-semibold text-slate-500 dark:text-slate-400 hover:text-rose-600 cursor-pointer"
                  >
                    {t('levels.clearAllSelected', { count: selectedChars.length })}
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Main Kanji List Content */}
          {visibleEntries.length === 0 ? (
            <div className="bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200/90 dark:border-slate-700/80 p-12 text-center space-y-2">
              <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
                {t('levels.noMatches', { query: searchQuery })}
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setStrokeFilter('all');
                }}
                className="text-xs font-semibold text-teal-700 dark:text-teal-400 hover:underline cursor-pointer"
              >
                {t('levels.clearFilters')}
              </button>
            </div>
          ) : viewMode === 'grid' ? (
            /* COMPACT GRID VIEW */
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8 gap-3">
              {visibleEntries.map((entry, idx) => {
                const item = visibleItems[idx];
                const isSelected = selectedCharSet.has(entry.c);
                const animState = animStateMap[item.hex] || { animKey: 0, mode: 'off' };

                return (
                  <div
                    key={entry.c}
                    className={`bg-white dark:bg-[#131c2e] rounded-2xl border p-3 flex flex-col gap-2 transition-all relative group ${
                      isSelected
                        ? 'border-teal-600 ring-2 ring-teal-500/20 bg-teal-50/20 dark:bg-teal-950/60'
                        : 'border-slate-200/90 dark:border-slate-700/80 hover:border-teal-400'
                    }`}
                  >
                    <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-1 text-[11px]">
                      <span className="justify-self-start min-w-0 font-mono text-slate-400 tabular-nums truncate">
                        #{idx + 1}
                        {activeLevel === 'JOYO' ? ` · ${entry.lv}` : ''}
                      </span>
                      <span className="justify-self-center font-sans text-[10px] text-slate-500 dark:text-slate-400 font-medium tabular-nums whitespace-nowrap text-center">
                        {t('common:strokeCount', { count: entry.st })}
                      </span>
                      <button
                        type="button"
                        onClick={() => toggleSelectChar(entry.c)}
                        className={`justify-self-end p-0.5 rounded cursor-pointer shrink-0 ${
                          isSelected ? 'text-teal-700 dark:text-teal-400' : 'text-slate-300 dark:text-slate-600 hover:text-teal-700 dark:hover:text-teal-300'
                        }`}
                        title={isSelected ? t('levels.deselectChar') : t('levels.selectChar')}
                      >
                        {isSelected ? (
                          <CheckSquare className="w-4 h-4" />
                        ) : (
                          <Square className="w-4 h-4" />
                        )}
                      </button>
                    </div>

                    {/* Stroke SVG Box */}
                    <div className="relative mx-auto w-22 h-22">
                      <div
                        onClick={() => handleInspectEntryChar(entry.c)}
                        className="relative w-full h-full bg-white dark:bg-[#131c2e] rounded-xl border border-slate-200 dark:border-slate-700/80 p-1.5 hover:border-teal-500 transition-all cursor-pointer flex items-center justify-center overflow-hidden"
                        title={t('levels.clickToPracticeDetail')}
                      >
                        {includeGrid && <KanjiGridOverlay dashed={true} type="mi" />}
                        <KanjiSvgView
                          svgUrl={item.svgUrl}
                          kanji={entry.c}
                          animKey={animState.animKey}
                          loopMode={animState.mode}
                          className="w-full h-full object-contain relative z-0"
                        />
                        <div className="absolute bottom-1 right-1 bg-white/90 dark:bg-[#131c2e] rounded p-0.5 border border-slate-200 dark:border-slate-700/80 text-teal-700 dark:text-teal-400">
                          <PlayCircle className="w-3 h-3" />
                        </div>
                      </div>
                      {renderReloadButton(item.hex, animState.mode)}
                    </div>

                    <div className="text-center space-y-0.5 min-w-0">
                      <div className="flex items-center justify-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleInspectEntryChar(entry.c)}
                          className="text-xs font-extrabold text-teal-900 dark:text-teal-200 truncate cursor-pointer hover:underline"
                        >
                          {isEn ? entry.c : entry.hv}
                        </button>
                        <button
                          type="button"
                          onClick={() => speakJapanese(entry.c)}
                          className="text-slate-400 hover:text-teal-700 dark:hover:text-teal-300 cursor-pointer shrink-0"
                          title={t('common:listen')}
                        >
                          <Volume2 className="w-3 h-3" />
                        </button>
                      </div>
                      <div className="text-[11px] text-slate-600 dark:text-slate-300 truncate">
                        {isEn
                          ? (enReady ? getEnglishMeaningsSync(entry.c).join(', ') : '')
                          : entry.vi.join(', ')}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            /* 1 CARD PER ROW (Full-width horizontal card list view, foregrounding 3-4 common compound words + compact example sentence) */
            <div className="space-y-3">
              {visibleEntries.map((entry, idx) => {
                const item = visibleItems[idx];
                const isSelected = selectedCharSet.has(entry.c);
                const animState = animStateMap[item.hex] || { animKey: 0, mode: 'off' };
                const staticExamples = staticSentencesLoaded
                  ? getStaticSentencesForKanji(entry.c, 1)
                  : [];
                const topExample = staticExamples[0];
                const compounds = getCompoundsForChar(entry.c);
                const isLoadingCompounds = Boolean(loadingCompoundsMap[entry.c]);
                const isExampleExpanded = Boolean(expandedExampleChars[entry.c]);

                return (
                  <article
                    key={entry.c}
                    className={`bg-white dark:bg-[#131c2e] rounded-2xl border p-4 sm:p-5 flex flex-col lg:flex-row items-stretch lg:items-start justify-between gap-4 sm:gap-5 transition-all ${
                      isSelected
                        ? 'border-teal-600 ring-1 ring-teal-500/30 bg-teal-50/15 dark:bg-teal-950/60'
                        : 'border-slate-200/90 dark:border-slate-700/80 hover:border-teal-400'
                    }`}
                  >
                    {/* Left Column: Checkbox, # & Level & Stroke count + Kanji + SVG */}
                    <div className="flex flex-wrap sm:flex-nowrap items-center gap-3 sm:gap-4 shrink-0 lg:pt-0.5">
                      <button
                        type="button"
                        onClick={() => toggleSelectChar(entry.c)}
                        className={`p-1 rounded-lg cursor-pointer transition-colors ${
                          isSelected ? 'text-teal-700 dark:text-teal-400 bg-teal-50 dark:bg-teal-950/60' : 'text-slate-300 dark:text-slate-600 hover:text-teal-700 dark:hover:text-teal-300'
                        }`}
                        title={isSelected ? t('levels.deselect') : t('levels.selectIntoDeck')}
                      >
                        {isSelected ? <CheckSquare className="w-5 h-5" /> : <Square className="w-5 h-5" />}
                      </button>

                      <div className="flex flex-col items-center justify-center font-mono text-xs font-bold text-slate-400 tabular-nums bg-slate-50 dark:bg-slate-900 px-2 py-1.5 rounded-xl border border-slate-200/80 dark:border-slate-700/80 min-w-[48px]">
                        <span>#{idx + 1}</span>
                        <span className="text-teal-800 dark:text-teal-300 font-extrabold mt-0.5">{entry.lv}</span>
                        <span className="text-[10px] text-slate-500 dark:text-slate-400 font-sans font-medium mt-0.5">{t('common:strokeCount', { count: entry.st })}</span>
                      </div>

                      {/* Kanji Character + Hán-Việt centered together + Audio */}
                      <div className="flex items-center justify-center gap-1.5 min-w-[92px] sm:min-w-[108px]">
                        <div className="flex flex-col items-center justify-center text-center min-w-[60px]">
                          <ruby
                            onClick={() => handleInspectEntryChar(entry.c)}
                            className="font-kanji font-black text-4xl sm:text-5xl text-slate-900 dark:text-slate-100 leading-none cursor-pointer hover:text-teal-700 dark:hover:text-teal-300 transition-colors inline-flex flex-col items-center"
                            title={t('levels.clickToOpenPractice')}
                          >
                            <span>{entry.c}</span>
                          </ruby>
                          {!isEn && (
                            <span className="text-xs sm:text-sm font-extrabold text-teal-900 dark:text-teal-200 mt-1.5 leading-tight">
                              {entry.hv}
                            </span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => speakJapanese(entry.c)}
                          className="p-1.5 text-slate-400 hover:text-teal-700 dark:hover:text-teal-300 hover:bg-teal-50/70 dark:hover:bg-teal-950/60 rounded-lg cursor-pointer transition-colors shrink-0"
                          title={t('levels.listenKanji')}
                        >
                          <Volume2 className="w-4 h-4" />
                        </button>
                      </div>

                      {/* SVG Stroke Order Box */}
                      <div className="relative shrink-0 ml-auto sm:ml-0">
                        <div
                          onClick={() => handleInspectEntryChar(entry.c)}
                          className="relative w-24 h-24 sm:w-28 sm:h-28 bg-white dark:bg-[#131c2e] rounded-xl border border-slate-200 dark:border-slate-700/80 p-2 hover:border-teal-500 transition-all cursor-pointer flex items-center justify-center overflow-hidden shadow-2xs"
                          title={t('levels.clickToViewDetail')}
                        >
                          {includeGrid && <KanjiGridOverlay dashed={true} type="mi" />}
                          <KanjiSvgView
                            svgUrl={item.svgUrl}
                            kanji={entry.c}
                            animKey={animState.animKey}
                            loopMode={animState.mode}
                            className="w-full h-full object-contain relative z-0"
                          />
                          <div className="absolute bottom-1 right-1 bg-white/90 dark:bg-[#131c2e] rounded p-0.5 border border-slate-200 dark:border-slate-700/80 text-teal-700 dark:text-teal-400">
                            <PlayCircle className="w-3.5 h-3.5" />
                          </div>
                        </div>
                        {renderReloadButton(item.hex, animState.mode)}
                      </div>
                    </div>

                    {/* Right Section: Meaning + On/Kun + 3-4 Compound Words Grid + Compact Example Sentence */}
                    <div className="flex-1 min-w-0 space-y-2.5">
                      {/* Meaning + On / Kun Header */}
                      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                        <p className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">
                          {isEn
                            ? (enReady ? getEnglishMeaningsSync(entry.c).join(', ') || entry.c : '')
                            : entry.vi.join(', ')}
                        </p>

                        <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1 text-xs text-slate-700 dark:text-slate-200">
                          {entry.on.length > 0 && (
                            <div className="flex items-center gap-1.5">
                              <span className="px-1.5 py-0.2 rounded font-bold text-[10px] text-blue-800 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/45 border border-blue-200 dark:border-blue-800/70">
                                On
                              </span>
                              <span className="font-kanji font-medium text-slate-800 dark:text-slate-100">
                                {entry.on.join('、 ')}
                              </span>
                            </div>
                          )}
                          {entry.kun.length > 0 && (
                            <div className="flex items-center gap-1.5">
                              <span className="px-1.5 py-0.2 rounded font-bold text-[10px] text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800/70">
                                Kun
                              </span>
                              <span className="font-kanji font-medium text-slate-800 dark:text-slate-100">
                                {entry.kun.join('、 ')}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Primary Focus: 3-4 Common Compound Words Grid */}
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                            {t('levels.commonCompounds')}
                          </span>
                          {isLoadingCompounds && (
                            <span className="inline-flex items-center gap-1 text-[11px] text-teal-700 dark:text-teal-400 font-medium">
                              <Loader2 className="w-3 h-3 animate-spin" />
                              <span>{t('levels.loadingCompounds')}</span>
                            </span>
                          )}
                        </div>

                        {compounds.length > 0 ? (
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                            {compounds.slice(0, 4).map((ex, cIdx) => (
                              <div
                                key={`${ex.word}-${cIdx}`}
                                className="rounded-xl bg-slate-50/90 dark:bg-slate-900 hover:bg-teal-50/35 dark:hover:bg-teal-950/60 border border-slate-200/80 dark:border-slate-700/80 hover:border-teal-300/80 dark:hover:border-teal-700 px-3 py-2 flex items-start gap-2.5 transition-colors"
                              >
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    speakJapanese(ex.reading || ex.word);
                                  }}
                                  className="w-7 h-7 flex items-center justify-center text-slate-400 hover:text-teal-700 dark:hover:text-teal-300 bg-white dark:bg-[#131c2e] hover:bg-teal-50 dark:hover:bg-teal-950/60 border border-slate-200/90 dark:border-slate-700/80 rounded-lg cursor-pointer shrink-0 mt-0.5 transition-colors"
                                  title={t('modal.listenWordTitle', { word: ex.word })}
                                  aria-label={t('modal.listenWordAria', { word: ex.word })}
                                >
                                  <Volume2 className="w-3.5 h-3.5" />
                                </button>

                                <div className="min-w-0 flex-1 space-y-0.5">
                                  <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
                                    <span className="font-kanji font-bold text-[15px] text-slate-900 dark:text-slate-100 leading-snug">
                                      {ex.word.split(entry.c).map((seg, sIdx, arr) => (
                                        <React.Fragment key={sIdx}>
                                          {seg}
                                          {sIdx < arr.length - 1 && (
                                            <span className="text-teal-700 dark:text-teal-400">{entry.c}</span>
                                          )}
                                        </React.Fragment>
                                      ))}
                                    </span>

                                    {ex.reading && (
                                      <span className="text-xs font-kanji text-slate-600 dark:text-slate-300">
                                        {ex.reading}
                                      </span>
                                    )}

                                    {!isEn && ex.hanViet && (
                                      <>
                                        <span className="text-slate-300 dark:text-slate-600 text-[11px]" aria-hidden="true">
                                          ·
                                        </span>
                                        <span className="text-[11px] font-bold uppercase tracking-wide text-teal-800 dark:text-teal-300">
                                          {ex.hanViet}
                                        </span>
                                      </>
                                    )}
                                  </div>

                                  {!isEn && ex.meaning && (
                                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-snug line-clamp-2">
                                      {ex.meaning}
                                    </p>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : isLoadingCompounds ? (
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                            {[0, 1].map((sk) => (
                              <div
                                key={sk}
                                className="h-[54px] rounded-xl bg-slate-100/80 dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700/80 animate-pulse"
                              />
                            ))}
                          </div>
                        ) : (
                          <div className="text-xs text-slate-400 py-1.5">
                            {t('levels.noCompounds')}
                          </div>
                        )}
                      </div>

                      {/* Compact Example Sentence Strip Underneath */}
                      {topExample && (
                        <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-start gap-2 text-xs">
                          <button
                            type="button"
                            onClick={() => speakJapanese(topExample.jp)}
                            className="w-6 h-6 flex items-center justify-center text-slate-400 hover:text-teal-700 dark:hover:text-teal-300 hover:bg-teal-50 dark:hover:bg-teal-950/60 rounded-md cursor-pointer shrink-0 transition-colors"
                            title={t('levels.listenExample')}
                            aria-label={t('levels.listenExample')}
                          >
                            <Volume2 className="w-3.5 h-3.5" />
                          </button>

                          <div className="min-w-0 flex-1">
                            {isExampleExpanded ? (
                              <div className="space-y-1">
                                <p className="font-kanji text-[13px] font-medium text-slate-800 dark:text-slate-100 leading-relaxed break-words">
                                  {topExample.jp.split(entry.c).map((seg, sIdx, arr) => (
                                    <React.Fragment key={sIdx}>
                                      {seg}
                                      {sIdx < arr.length - 1 && (
                                        <span className="text-teal-700 dark:text-teal-400 font-bold">{entry.c}</span>
                                      )}
                                    </React.Fragment>
                                  ))}
                                </p>
                                {topExample.kana && (
                                  <p className="text-[11px] font-kanji text-teal-800 dark:text-teal-300 font-semibold leading-snug">
                                    {topExample.kana}
                                  </p>
                                )}
                                {!isEn && (
                                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-snug">
                                    {topExample.vi}
                                  </p>
                                )}
                              </div>
                            ) : (
                              <p className="text-slate-600 dark:text-slate-300 leading-6 line-clamp-1">
                                <span className="font-kanji font-medium text-slate-800 dark:text-slate-100">
                                  {topExample.jp.split(entry.c).map((seg, sIdx, arr) => (
                                    <React.Fragment key={sIdx}>
                                      {seg}
                                      {sIdx < arr.length - 1 && (
                                        <span className="text-teal-700 dark:text-teal-400 font-bold">{entry.c}</span>
                                      )}
                                    </React.Fragment>
                                  ))}
                                </span>
                                {!isEn && (
                                  <>
                                    <span className="text-slate-300 dark:text-slate-600 mx-1.5">—</span>
                                    <span>{topExample.vi}</span>
                                  </>
                                )}
                              </p>
                            )}
                          </div>

                          <button
                            type="button"
                            onClick={() =>
                              setExpandedExampleChars((prev) => ({
                                ...prev,
                                [entry.c]: !prev[entry.c],
                              }))
                            }
                            className="shrink-0 inline-flex items-center gap-0.5 text-[11px] font-semibold text-slate-400 hover:text-teal-700 dark:hover:text-teal-300 px-1.5 py-1 rounded-md hover:bg-slate-50 dark:hover:bg-slate-800/70 cursor-pointer transition-colors"
                            title={
                              isExampleExpanded
                                ? t('levels.collapseExample')
                                : t('levels.showKanaFull')
                            }
                          >
                            <span>
                              {isExampleExpanded ? t('levels.hideExample') : t('levels.showKana')}
                            </span>
                            {isExampleExpanded ? (
                              <ChevronUp className="w-3 h-3" />
                            ) : (
                              <ChevronDown className="w-3 h-3" />
                            )}
                          </button>
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {/* Load More & Back to Top Footer */}
          {filteredEntries.length > 0 && (
            <div className="bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200/90 dark:border-slate-700/80 p-4 sm:p-5 flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 tabular-nums">
                {t('levels.footerShown')}{' '}
                <strong className="text-slate-900 dark:text-slate-100">
                  {visibleEntries.length}
                </strong>{' '}
                /{' '}
                <strong className="text-teal-800 dark:text-teal-300">
                  {filteredEntries.length}
                </strong>{' '}
                {t('unitChar', { count: filteredEntries.length })} ({currentLevelMeta.label})
              </div>

              <div className="flex flex-wrap items-center justify-center gap-2">
                {remainingCount > 0 && (
                  <button
                    type="button"
                    onClick={() => setVisibleCount((c) => c + LOAD_MORE_BATCH)}
                    className="px-5 py-2.5 min-h-[40px] bg-teal-700 hover:bg-teal-800 text-white text-xs sm:text-[13px] font-bold rounded-xl shadow-xs cursor-pointer tabular-nums transition-all active:scale-95"
                  >
                    {t('levels.loadMore', { batch: Math.min(LOAD_MORE_BATCH, remainingCount), remaining: remainingCount })}
                  </button>
                )}

                {remainingCount > 0 && remainingCount <= 240 && (
                  <button
                    type="button"
                    onClick={() => setVisibleCount(filteredEntries.length)}
                    className="px-4 py-2.5 min-h-[40px] bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold rounded-xl cursor-pointer"
                  >
                    {t('levels.showAll')}
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleScrollToTop}
                  className="px-4 py-2.5 min-h-[40px] bg-white dark:bg-[#131c2e] hover:bg-slate-50 dark:hover:bg-slate-800/70 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700/80 text-xs font-semibold rounded-xl cursor-pointer flex items-center gap-1.5"
                  title={t('levels.backToTopTitle')}
                >
                  <ArrowUp className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
                  <span>{t('levels.backToTop')}</span>
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {/* Floating Bottom Selection Action Bar */}
      {selectedEntries.length > 0 && subMode === 'list' && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-40 bg-slate-900/95 backdrop-blur-md text-white px-4 py-3 rounded-2xl shadow-2xl border border-slate-700/80 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 max-w-[92vw] sm:max-w-2xl animate-in slide-in-from-bottom-5 duration-200">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-xs font-semibold text-slate-300 shrink-0 tabular-nums">
              {t('levels.selectedLabel')}{' '}
              <strong className="text-white">{selectedEntries.length}</strong>:
            </span>
            <div className="flex items-center gap-1 overflow-x-auto no-scrollbar max-w-[200px] sm:max-w-[260px]">
              {selectedEntries.slice(0, 8).map((e) => (
                <span
                  key={e.c}
                  className="font-kanji font-bold text-sm bg-teal-600/85 text-white px-2 py-0.5 rounded-lg shrink-0 inline-flex items-center gap-1"
                >
                  {e.c}
                  <button
                    type="button"
                    onClick={() => toggleSelectChar(e.c)}
                    className="hover:text-rose-200 cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
              {selectedEntries.length > 8 && (
                <span className="text-[11px] text-slate-400 font-mono shrink-0">
                  +{selectedEntries.length - 8}
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 ml-auto">
            <button
              type="button"
              onClick={() => setSelectedChars([])}
              className="text-xs text-slate-300 hover:text-white px-2 py-1.5 rounded-lg cursor-pointer"
            >
              {t('strokesView.clearSelection')}
            </button>
            <button
              type="button"
              onClick={() => setIsPrintModalOpen(true)}
              className="px-3 py-1.5 text-xs font-bold text-slate-900 dark:text-slate-100 bg-white dark:bg-[#131c2e] hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl cursor-pointer flex items-center gap-1"
              title={t('levels.printTitle')}
            >
              <Printer className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
              <span>
                {t('levels.printCount', { count: selectedEntries.length })}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setSubMode('quiz')}
              className="px-3 py-1.5 text-xs font-bold text-teal-950 dark:text-teal-100 bg-teal-100 dark:bg-teal-900/50 hover:bg-white dark:hover:bg-[#131c2e] rounded-xl cursor-pointer flex items-center gap-1"
            >
              <QuizTileIcon className="w-4 h-4" />
              <span>Quiz ({selectedEntries.length})</span>
            </button>
            <button
              type="button"
              onClick={() => openSaveToDeck(selectedEntries)}
              className="px-3.5 py-1.5 text-xs font-bold text-white bg-teal-600 hover:bg-teal-500 rounded-xl cursor-pointer flex items-center gap-1.5"
            >
              <FolderPlus className="w-3.5 h-3.5" />
              <span>{t('levels.saveToDeck')}</span>
            </button>
          </div>
        </div>
      )}

      {/* Save Selected / Wrong Kanji into New or Existing StudyFolder */}
      <AddKanjiToDeckModal
        isOpen={isDeckModalOpen}
        entries={deckModalEntries}
        suggestedDeckName={suggestedDeckName}
        onClose={() => setIsDeckModalOpen(false)}
      />

      <KanjiPrintModal
        kanjiList={printableLevelItems}
        isOpen={isPrintModalOpen}
        onClose={() => setIsPrintModalOpen(false)}
        sourceLabel={
          selectedEntries.length > 0
            ? t('levels.suggestedDeckSelected', { level: currentLevelMeta.label, count: selectedEntries.length })
            : t('levels.printShownLabel', { level: currentLevelMeta.label, count: visibleItems.length })
        }
      />

      <InteractiveDrillsModal
        isOpen={isDrillsModalOpen}
        title={
          selectedEntries.length >= 2
            ? t('levels.drillsTitleSelected', { level: currentLevelMeta.label, count: selectedEntries.length })
            : currentLevelMeta.label
        }
        seedChars={
          selectedEntries.length >= 2
            ? selectedEntries.map((e) => e.c)
            : visibleEntries.length >= 4
            ? visibleEntries.map((e) => e.c)
            : levelPool.map((e) => e.c)
        }
        onInspectChar={handleInspectEntryChar}
        onSaveWrongKanji={(details) => {
          setIsDrillsModalOpen(false);
          setDeckModalEntries(details);
          setSuggestedDeckName(t('levels.suggestedDeckDrills', { level: currentLevelMeta.label }));
          setIsDeckModalOpen(true);
        }}
        onClose={() => setIsDrillsModalOpen(false)}
      />
    </section>
  );
};
