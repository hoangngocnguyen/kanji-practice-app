import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  ArrowLeftRight,
  Columns3,
  Volume2,
  RotateCcw,
  Plus,
  X,
  Zap,
  Layers3,
  Trash2,
  GitBranch,
  Search,
  Check,
} from 'lucide-react';
import { useKanji } from '../context/KanjiContext';
import { useLocale } from '../context/LocaleContext';
import { getKanjiInfo } from '../data/kanjiDictionary';
import { getFullKanjiDetail } from '../utils/kanjiApi';
import { getKanjiDecomposition } from '../data/radicalsData';
import { fetchAndDecomposeKanji } from '../utils/kanjiSubElementParser';
import { KanjiDecomposition } from '../types/radical';
import { KanjiRadicalTree } from './KanjiRadicalTree';
import { KanjiSvgView } from './KanjiSvgView';
import { KanjiGridOverlay } from './KanjiGridOverlay';
import { speakJapanese } from '../utils/speech';
import { extractUniqueKanji } from '../utils/kanji';
import { getEnglishMeaningsSync, preloadEnglishMeanings } from '../services/kanjiEnService';
import { useJapaneseIme } from '../utils/useJapaneseIme';
import { ImeCandidatePopover } from './ImeCandidatePopover';
import { ConfusableTrainerPanel } from './ConfusableTrainerPanel';
import { CONFUSION_PRESETS } from '../data/keiseiFamiliesData';
import {
  buildQuickKanjiSuggestions,
  loadLocalDictionaryCorpus,
  LocalDictionaryCorpus,
} from '../services/dictionaryService';
import { KanjiSearchDocument } from '../services/kanjiReverseSearchService';
import {
  formatKunReadings,
  formatOnReadings,
  getCleanCommonWords,
  loadStaticCompounds,
  StaticCompoundItem,
} from '../utils/kanjiCompareHelpers';

export { CONFUSION_PRESETS };

const MAX_COMPARE = 6;

export const KanjiCompareView: React.FC = () => {
  const { t } = useTranslation('tools');
  const { isEn, showHanViet } = useLocale();
  const [searchParams, setSearchParams] = useSearchParams();
  const [, setEnLoadedTick] = useState(0);

  const {
    enrichedDetails,
    setEnrichedDetails,
    includeGrid,
    setIncludeGrid,
    handleInspectKanji,
  } = useKanji();

  const [compareChars, setCompareChars] = useState<string[]>(() => {
    const param = searchParams.get('kanji') || searchParams.get('q');
    if (param) {
      const extracted = extractUniqueKanji(param);
      if (extracted.length > 0) return extracted.map((k) => k.kanji).slice(0, MAX_COMPARE);
    }
    return [];
  });

  const [activeTab, setActiveTab] = useState<'compare' | 'trainer'>('compare');
  const [animSyncKey, setAnimSyncKey] = useState<number>(0);
  const [animMode, setAnimMode] = useState<'off' | 'once' | 'infinite'>('once');

  // Mobile 2-kanji pair state (indices inside compareChars)
  const [mobilePair, setMobilePair] = useState<[number, number]>([0, 1]);

  // Smart reverse search + IME
  const [inputChar, setInputChar] = useState<string>('');
  const [imeMode, setImeMode] = useState<boolean>(false);
  const [searchOpen, setSearchOpen] = useState<boolean>(false);
  const [highlightedIdx, setHighlightedIdx] = useState<number>(0);
  const [dictCorpus, setDictCorpus] = useState<LocalDictionaryCorpus | null>(null);
  const [staticCompounds, setStaticCompounds] = useState<Record<string, StaticCompoundItem[]>>({});
  const searchBoxRef = useRef<HTMLDivElement | null>(null);

  const ime = useJapaneseIme<HTMLInputElement>({
    value: inputChar,
    onChange: setInputChar,
    mode: imeMode ? 'kanji' : 'off',
  });

  const [decompositions, setDecompositions] = useState<Record<string, KanjiDecomposition>>({});
  const [selectedTreeModalChar, setSelectedTreeModalChar] = useState<string | null>(null);

  const enrichedDetailsRef = useRef(enrichedDetails);
  enrichedDetailsRef.current = enrichedDetails;
  const attemptedDetailCharsRef = useRef<Set<string>>(new Set());
  const decomposedCharsRef = useRef<Set<string>>(new Set());

  // Preload search corpus & clean Vietnamese compound map
  useEffect(() => {
    let active = true;
    loadLocalDictionaryCorpus()
      .then((corpus) => {
        if (active) setDictCorpus(corpus);
      })
      .catch(() => {});
    loadStaticCompounds()
      .then((data) => {
        if (active) setStaticCompounds(data);
      })
      .catch(() => {});
    if (isEn) {
      preloadEnglishMeanings().then(() => {
        if (active) setEnLoadedTick((n) => n + 1);
      });
    }
    return () => {
      active = false;
    };
  }, [isEn]);

  // Keep mobile pair indices valid whenever compareChars changes
  useEffect(() => {
    setMobilePair(([a, b]) => {
      if (compareChars.length === 0) return [0, 0];
      if (compareChars.length === 1) return [0, 0];
      const maxIdx = compareChars.length - 1;
      const nextA = Math.min(Math.max(0, a), maxIdx);
      let nextB = Math.min(Math.max(0, b), maxIdx);
      if (nextA === nextB) {
        nextB = nextA === 0 ? 1 : 0;
      }
      return [nextA, nextB];
    });
  }, [compareChars.length]);

  // Close search dropdown on outside click
  useEffect(() => {
    const onMouseDown = (event: MouseEvent) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(event.target as Node)) {
        setSearchOpen(false);
      }
    };
    document.addEventListener('mousedown', onMouseDown);
    return () => document.removeEventListener('mousedown', onMouseDown);
  }, []);

  // Sync URL query param (clear when empty so reload stays empty)
  useEffect(() => {
    if (compareChars.length > 0) {
      const nextVal = compareChars.join('');
      if (searchParams.get('kanji') !== nextVal) {
        setSearchParams({ kanji: nextVal }, { replace: true });
      }
    } else if (searchParams.has('kanji') || searchParams.has('q')) {
      const next = new URLSearchParams(searchParams);
      next.delete('kanji');
      next.delete('q');
      setSearchParams(next, { replace: true });
    }
  }, [compareChars, searchParams, setSearchParams]);

  // Load details & decompositions for each compared kanji
  useEffect(() => {
    let isMounted = true;

    compareChars.forEach((char) => {
      const currentDetail = enrichedDetailsRef.current[char];
      const needsDetailFetch =
        !currentDetail ||
        !currentDetail.meanings ||
        currentDetail.meanings.length === 0 ||
        currentDetail.meanings[0].includes('Tra Mazii') ||
        currentDetail.meanings[0].includes('Bấm "Xem nét') ||
        currentDetail.meanings[0].includes('Đang cập nhật');

      if (needsDetailFetch && !attemptedDetailCharsRef.current.has(char)) {
        attemptedDetailCharsRef.current.add(char);
        getFullKanjiDetail(char)
          .then((detail) => {
            if (isMounted && detail) {
              setEnrichedDetails((prev) => ({
                ...prev,
                [char]: detail,
              }));
            }
          })
          .catch(() => {});
      }

      if (!decomposedCharsRef.current.has(char)) {
        decomposedCharsRef.current.add(char);
        const hv = enrichedDetailsRef.current[char]?.hanViet || getKanjiInfo(char)?.hanViet;
        const localDec = getKanjiDecomposition(char, hv);
        if (localDec) {
          setDecompositions((prev) => (prev[char] ? prev : { ...prev, [char]: localDec }));
        }

        fetchAndDecomposeKanji(char, hv)
          .then((fullDec) => {
            if (isMounted && fullDec) {
              setDecompositions((prev) => ({
                ...prev,
                [char]: fullDec,
              }));
            }
          })
          .catch(() => {});
      }
    });

    return () => {
      isMounted = false;
    };
  }, [compareChars, setEnrichedDetails]);

  const searchSuggestions: KanjiSearchDocument[] = useMemo(() => {
    const trimmed = inputChar.trim();
    if (!trimmed || !dictCorpus) return [];
    return buildQuickKanjiSuggestions(dictCorpus, trimmed, 8);
  }, [inputChar, dictCorpus]);

  useEffect(() => {
    setHighlightedIdx(0);
  }, [inputChar, searchSuggestions.length]);

  const handleAddSingleKanji = (char: string) => {
    if (!char || compareChars.includes(char) || compareChars.length >= MAX_COMPARE) return;
    setCompareChars((prev) => {
      const next = [...prev, char].slice(0, MAX_COMPARE);
      if (next.length >= 2) {
        setMobilePair([prev.length >= 1 ? prev.length - 1 : 0, next.length - 1]);
      }
      return next;
    });
    setInputChar('');
    setSearchOpen(false);
  };

  const handleAddKanji = (rawText: string) => {
    const cleanChars = extractUniqueKanji(rawText).map((k) => k.kanji);
    if (cleanChars.length > 0) {
      setCompareChars((prev) => {
        const merged = Array.from(new Set([...prev, ...cleanChars]));
        return merged.slice(0, MAX_COMPARE);
      });
      setInputChar('');
      setSearchOpen(false);
      return;
    }

    // Fallback: if user typed a meaning / Hán-Việt / reading, add the top matching suggestion
    if (searchSuggestions.length > 0) {
      const picked = searchSuggestions[highlightedIdx] || searchSuggestions[0];
      if (picked && !compareChars.includes(picked.kanji)) {
        handleAddSingleKanji(picked.kanji);
      }
    }
  };

  const handleRemoveKanji = (charToRemove: string) => {
    setCompareChars((prev) => prev.filter((c) => c !== charToRemove));
  };

  const handleSelectPreset = (presetChars: string[]) => {
    setCompareChars(presetChars.slice(0, MAX_COMPARE));
    setMobilePair([0, Math.min(1, presetChars.length - 1)]);
    setAnimSyncKey((k) => k + 1);
    setAnimMode('once');
  };

  const handlePlayAllAnimation = () => {
    setAnimSyncKey((k) => k + 1);
    setAnimMode('once');
  };

  const comparisonAnalysis = useMemo(() => {
    if (compareChars.length < 2) return null;
    const compCounts: Record<
      string,
      { count: number; chars: string[]; meaning?: string; hanViet?: string }
    > = {};

    compareChars.forEach((c) => {
      const decomp = decompositions[c];
      if (decomp && decomp.components) {
        decomp.components.forEach((comp) => {
          if (!compCounts[comp.radical]) {
            compCounts[comp.radical] = {
              count: 0,
              chars: [],
              meaning: comp.meaning,
              hanViet: comp.hanViet,
            };
          }
          if (!compCounts[comp.radical].chars.includes(c)) {
            compCounts[comp.radical].count += 1;
            compCounts[comp.radical].chars.push(c);
          }
        });
      }
    });

    const sharedComponents = Object.entries(compCounts)
      .filter(([, data]) => data.count >= 2)
      .map(([rad, data]) => ({
        radical: rad,
        count: data.count,
        chars: data.chars,
        meaning: data.meaning,
        hanViet: data.hanViet,
      }));

    return { sharedComponents };
  }, [compareChars, decompositions]);

  const getPresetMeta = (presetKey: string, fallbackLabel: string, fallbackDesc: string) => {
    switch (presetKey) {
      case '待持特侍':
        return { label: t('compare.presets.待持特侍.label'), desc: t('compare.presets.待持特侍.desc') };
      case '見観視覧':
        return { label: t('compare.presets.見観視覧.label'), desc: t('compare.presets.見観視覧.desc') };
      case '日白百目':
        return { label: t('compare.presets.日白百目.label'), desc: t('compare.presets.日白百目.desc') };
      case '土士未末':
        return { label: t('compare.presets.土士未末.label'), desc: t('compare.presets.土士未末.desc') };
      case '微徴徹':
        return { label: t('compare.presets.微徴徹.label'), desc: t('compare.presets.微徴徹.desc') };
      case '晴清精請':
        return { label: t('compare.presets.晴清精請.label'), desc: t('compare.presets.晴清精請.desc') };
      default:
        return { label: fallbackLabel, desc: fallbackDesc };
    }
  };

  // All unordered pairs for quick mobile switching (e.g. 待|持, 待|特, 持|特)
  const mobilePairOptions = useMemo(() => {
    const pairs: [number, number][] = [];
    for (let i = 0; i < compareChars.length; i++) {
      for (let j = i + 1; j < compareChars.length; j++) {
        pairs.push([i, j]);
      }
    }
    return pairs;
  }, [compareChars]);

  const getCardData = (char: string) => {
    const hex = char.codePointAt(0)?.toString(16).toLowerCase().padStart(5, '0') || '';
    const svgUrl = `https://raw.githubusercontent.com/KanjiVG/kanjivg/master/kanji/${hex}.svg`;
    const detail = enrichedDetails[char] || getKanjiInfo(char);
    const decomp = decompositions[char];

    const hasValidMeaning =
      detail?.meanings &&
      detail.meanings.length > 0 &&
      !detail.meanings[0].includes('Tra Mazii') &&
      !detail.meanings[0].includes('Bấm "Xem nét') &&
      !detail.meanings[0].includes('Đang cập nhật');

    const meaningText = isEn
      ? getEnglishMeaningsSync(char)?.join(', ') || ''
      : hasValidMeaning
      ? detail.meanings.join(', ')
      : '';

    const onText = formatOnReadings(detail?.on);
    const kunText = formatKunReadings(detail?.kun);
    const words = getCleanCommonWords(char, staticCompounds, detail?.examples, isEn, 3);

    return { hex, svgUrl, detail, decomp, meaningText, onText, kunText, words };
  };

  const renderCompareColumn = (char: string, index: number, compact = false) => {
    const { hex, svgUrl, detail, decomp, meaningText, onText, kunText, words } = getCardData(char);
    const parts = decomp?.directComponents || decomp?.components || [];

    return (
      <article
        key={`${char}-${compact ? 'm' : 'd'}-${index}`}
        className={`bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200 dark:border-slate-700/80 flex flex-col justify-between overflow-hidden min-w-0 ${
          compact ? 'rounded-xl' : ''
        }`}
      >
        {/* Top Metadata Row — clean unboxed typography */}
        <div className="px-3 py-2.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2 min-w-0">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400 tabular-nums truncate min-w-0">
            <span className="font-semibold text-slate-700 dark:text-slate-200">#{index + 1}</span>
            {detail?.jlpt && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-semibold text-teal-700 dark:text-teal-400">{detail.jlpt}</span>
              </>
            )}
            {detail?.strokeCount && (
              <>
                <span aria-hidden="true">·</span>
                <span>{t('compare.strokesCount', { count: detail.strokeCount })}</span>
              </>
            )}
          </div>
          <button
            type="button"
            onClick={() => handleRemoveKanji(char)}
            className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 rounded-lg transition-colors cursor-pointer shrink-0"
            title={t('compare.removeCharTitle')}
            aria-label={t('compare.removeCharTitle')}
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Hairline-divided Comparison Rows (Zero cards-within-cards) */}
        <div className={`flex-1 flex flex-col ${compact ? 'px-2.5 pb-2.5' : 'px-4 pb-3'}`}>
          {/* Hero Character + Hán-Việt */}
          <div className={`flex flex-col items-center justify-center ${compact ? 'py-2.5' : 'py-3.5'}`}>
            <div className="relative inline-flex items-center justify-center">
              <span
                className={`font-kanji font-black text-slate-900 dark:text-slate-100 leading-none ${
                  compact ? 'text-4xl' : 'text-5xl'
                }`}
              >
                {char}
              </span>
              <button
                type="button"
                onClick={() => speakJapanese(char)}
                className={`p-1 text-slate-400 hover:text-teal-700 dark:hover:text-teal-300 rounded-md transition-colors cursor-pointer absolute top-1/2 -translate-y-1/2 ${
                  compact ? '-right-6' : '-right-8'
                }`}
                title={t('compare.listenTitle')}
                aria-label={t('compare.listenTitle')}
              >
                <Volume2 className="w-3.5 h-3.5" />
              </button>
            </div>
            {showHanViet && (
              <span className="mt-1.5 text-xs font-extrabold tracking-wide uppercase text-teal-700 dark:text-teal-400 truncate max-w-full">
                {detail?.hanViet || t('compare.unknownHv')}
              </span>
            )}
          </div>

          {/* Stroke Order SVG */}
          <div className="flex items-center justify-center pb-3">
            <div
              className={`relative w-full aspect-square mx-auto bg-slate-50/75 dark:bg-slate-900/70 rounded-xl border border-slate-100 dark:border-slate-800 p-1.5 flex items-center justify-center overflow-hidden ${
                compact ? 'max-w-[132px]' : 'max-w-[180px]'
              }`}
            >
              {includeGrid && <KanjiGridOverlay dashed type="mi" />}
              <KanjiSvgView
                svgUrl={svgUrl}
                kanji={char}
                animKey={animSyncKey}
                loopMode={animMode}
                className="w-full h-full object-contain relative z-0"
              />
            </div>
          </div>

          {/* Meaning */}
          <div
            className={`border-t border-slate-100 dark:border-slate-800 py-2.5 flex flex-col justify-start ${
              compact ? 'min-h-[62px]' : 'h-[72px]'
            }`}
          >
            <span className="text-[11px] font-semibold text-slate-400 dark:text-slate-500 mb-0.5">
              {t('compare.meaningLabel')}
            </span>
            <p
              className={`font-semibold text-slate-800 dark:text-slate-100 leading-snug line-clamp-2 ${
                compact ? 'text-[11px]' : 'text-xs'
              }`}
            >
              {meaningText || (
                <span className="text-slate-400 font-normal italic">
                  {t('compare.loadingMeaning')}
                </span>
              )}
            </p>
          </div>

          {/* Radical Breakdown */}
          <div
            className={`border-t border-slate-100 dark:border-slate-800 py-2.5 flex flex-col justify-between gap-2 ${
              compact ? 'min-h-[96px]' : 'h-[104px]'
            }`}
          >
            <div className="flex items-center justify-between gap-1 min-w-0">
              <span className="text-[11px] font-semibold text-slate-400 dark:text-slate-500 truncate">
                {t('compare.radicalsTitle')}
              </span>
              {decomp?.isSelfRadical && (
                <span className="text-[10px] font-semibold text-amber-700 dark:text-amber-400 shrink-0">
                  {t('compare.selfRadical')}
                </span>
              )}
            </div>

            <div className="flex items-center flex-wrap gap-x-1.5 gap-y-1 text-xs min-h-[24px] overflow-hidden">
              {parts.length > 0 ? (
                parts.map((comp, cIdx) => (
                  <React.Fragment key={cIdx}>
                    {cIdx > 0 && <span className="text-slate-300 dark:text-slate-600">+</span>}
                    <span
                      className={`inline-flex items-baseline gap-0.5 ${
                        comp.isPrimaryRadical
                          ? 'text-teal-800 dark:text-teal-300 font-bold'
                          : 'text-slate-700 dark:text-slate-200 font-semibold'
                      }`}
                      title={
                        showHanViet
                          ? `${comp.positionName || t('compare.componentFallback')}: ${comp.hanViet || ''}${comp.meaning ? ' · ' + comp.meaning : ''}`
                          : comp.radical
                      }
                    >
                      <span className="font-kanji text-sm leading-none">{comp.radical}</span>
                      {!compact && showHanViet && comp.hanViet && (
                        <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400">
                          {comp.hanViet}
                        </span>
                      )}
                    </span>
                  </React.Fragment>
                ))
              ) : (
                <span className="text-slate-400 text-[11px] italic">{t('compare.decomposing')}</span>
              )}
            </div>

            <button
              type="button"
              onClick={() => setSelectedTreeModalChar(char)}
              className="w-fit inline-flex items-center gap-1 text-[11px] font-bold text-teal-700 dark:text-teal-400 hover:underline cursor-pointer whitespace-nowrap"
            >
              <GitBranch className="w-3 h-3 shrink-0" />
              <span>{compact ? (isEn ? 'Tree' : 'Xem sơ đồ') : t('compare.openTreeBtn')}</span>
            </button>
          </div>

          {/* Readings: ON (always Katakana) / KUN (Hiragana) */}
          <div
            className={`border-t border-slate-100 dark:border-slate-800 py-2.5 grid gap-2 ${
              compact ? 'grid-cols-1 min-h-[82px]' : 'grid-cols-2 h-[64px]'
            }`}
          >
            <div className="min-w-0">
              <span className="block text-[10px] font-semibold text-sky-700 dark:text-sky-400">
                ON
              </span>
              <span className="block font-kanji font-bold text-slate-900 dark:text-slate-100 text-xs truncate mt-0.5">
                {onText}
              </span>
            </div>
            <div className="min-w-0">
              <span className="block text-[10px] font-semibold text-emerald-700 dark:text-emerald-400">
                KUN
              </span>
              <span className="block font-kanji font-bold text-slate-900 dark:text-slate-100 text-xs truncate mt-0.5">
                {kunText}
              </span>
            </div>
          </div>

          {/* Common Vocabulary — clean 2-line rows, NO verbose Han-Viet, NO English leaks */}
          <div className="border-t border-slate-100 dark:border-slate-800 pt-2.5 flex-1 flex flex-col">
            <span className="text-[11px] font-semibold text-slate-400 dark:text-slate-500 mb-1.5">
              {compact ? (isEn ? 'Common words' : 'Từ thông dụng') : t('compare.examplesHeading')}
            </span>

            {words.length > 0 ? (
              <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {words.map((ex, i) => (
                  <button
                    key={`${ex.word}-${i}`}
                    type="button"
                    onClick={() => speakJapanese(ex.word)}
                    title={isEn ? `Listen: ${ex.word}` : `Bấm để nghe: ${ex.word}`}
                    className="w-full py-1.5 px-1.5 -mx-1.5 rounded-lg hover:bg-teal-50/60 dark:hover:bg-teal-950/40 text-left transition-colors cursor-pointer group/word min-w-0"
                  >
                    <div className="flex items-baseline justify-between gap-2 min-w-0">
                      <span className="font-kanji text-[13px] font-bold text-slate-900 dark:text-slate-100 group-hover/word:text-teal-700 dark:group-hover/word:text-teal-300 truncate">
                        {ex.word}
                      </span>
                      <span className="font-kanji text-[11px] text-slate-500 dark:text-slate-400 shrink-0">
                        {ex.reading}
                      </span>
                    </div>
                    {ex.meaning && (
                      <div className="text-[11px] text-slate-600 dark:text-slate-300 truncate mt-0.5">
                        {ex.meaning}
                      </div>
                    )}
                  </button>
                ))}
              </div>
            ) : (
              <div className="py-4 text-center text-[11px] text-slate-400 italic">
                {t('compare.noExamples')}
              </div>
            )}
          </div>
        </div>

        {/* Footer Action */}
        <div className="px-3 py-2.5 border-t border-slate-100 dark:border-slate-800">
          <button
            type="button"
            onClick={() =>
              handleInspectKanji({
                id: index + 1,
                kanji: char,
                hex,
                svgUrl,
                unicodeDecimal: char.charCodeAt(0),
                detail,
              })
            }
            className="w-full py-2 px-3 rounded-lg bg-slate-50 dark:bg-slate-800/70 hover:bg-teal-50 dark:hover:bg-teal-950/60 text-teal-800 dark:text-teal-300 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap truncate"
          >
            {compact ? (isEn ? 'Details' : 'Chi tiết') : t('compare.inspectBtn')}
          </button>
        </div>
      </article>
    );
  };

  return (
    <div className="space-y-4 animate-in fade-in duration-150">
      {/* Clean Header (No bulky Back button, minimal pills) */}
      <div className="bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200 dark:border-slate-700/80 p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-baseline gap-2">
              <h1 className="text-lg sm:text-xl font-black text-slate-900 dark:text-slate-100 tracking-tight">
                {t('compare.title')}
              </h1>
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
                · {t('compare.countBadge', { count: compareChars.length })}
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {t('compare.subtitle')}
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <div className="flex items-center gap-0.5 p-0.5 bg-slate-100 dark:bg-slate-800 rounded-lg border border-slate-200/80 dark:border-slate-700/80">
              <button
                type="button"
                onClick={() => setActiveTab('compare')}
                className={`px-3 py-1.5 min-h-[34px] text-xs font-bold rounded-md transition-colors cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
                  activeTab === 'compare'
                    ? 'bg-teal-700 text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Columns3 className="w-3.5 h-3.5 shrink-0" />
                <span>{t('compare.tabCompare')}</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('trainer')}
                className={`px-3 py-1.5 min-h-[34px] text-xs font-bold rounded-md transition-colors cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
                  activeTab === 'trainer'
                    ? 'bg-teal-700 text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Zap className="w-3.5 h-3.5 shrink-0" />
                <span>{t('compare.tabTrainer')}</span>
              </button>
            </div>

            {activeTab === 'compare' && (
              <>
                <button
                  type="button"
                  onClick={handlePlayAllAnimation}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] bg-slate-100 dark:bg-slate-800 hover:bg-teal-50 dark:hover:bg-teal-950/60 text-slate-700 dark:text-slate-200 hover:text-teal-800 dark:hover:text-teal-300 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                  title={t('compare.replayAllTitle')}
                >
                  <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                  <span>{t('compare.replayAllBtn')}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setIncludeGrid((g) => !g)}
                  className={`inline-flex items-center px-3 py-1.5 min-h-[36px] rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    includeGrid
                      ? 'bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300 border border-teal-200 dark:border-teal-800/70'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {includeGrid ? t('compare.gridOn') : t('compare.gridOff')}
                </button>

                {compareChars.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setCompareChars([])}
                    className="p-2 min-h-[36px] text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 rounded-lg transition-colors cursor-pointer"
                    title={t('compare.clearAllTitle')}
                    aria-label={t('compare.clearAllTitle')}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </>
            )}
          </div>
        </div>

        {activeTab === 'compare' && (
          <div className="space-y-3 pt-1">
            {/* Smart Reverse Search Input + Instant Dropdown */}
            <div ref={searchBoxRef} className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  ref={ime.inputRef}
                  type="text"
                  value={inputChar}
                  onFocus={() => setSearchOpen(true)}
                  onChange={(e) => {
                    ime.handleChange(e);
                    setSearchOpen(true);
                  }}
                  onKeyDown={(e) => {
                    if (ime.imeState.isOpen) {
                      ime.handleKeyDown(e);
                      return;
                    }
                    if (e.key === 'Escape') {
                      setSearchOpen(false);
                      return;
                    }
                    if (e.key === 'ArrowDown' && searchSuggestions.length > 0) {
                      e.preventDefault();
                      setSearchOpen(true);
                      setHighlightedIdx((idx) => (idx + 1) % searchSuggestions.length);
                      return;
                    }
                    if (e.key === 'ArrowUp' && searchSuggestions.length > 0) {
                      e.preventDefault();
                      setSearchOpen(true);
                      setHighlightedIdx((idx) =>
                        (idx - 1 + searchSuggestions.length) % searchSuggestions.length
                      );
                      return;
                    }
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddKanji(inputChar);
                    }
                  }}
                  placeholder={t('compare.inputPlaceholder')}
                  className="w-full pl-10 pr-20 h-10 text-xs sm:text-sm bg-slate-50 dark:bg-slate-900 focus:bg-white dark:focus:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700/80 focus:outline-none focus:border-teal-600 transition-colors font-medium text-slate-900 dark:text-slate-100 placeholder-slate-400"
                />

                <div className="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setImeMode((prev) => !prev)}
                    className={`px-1.5 py-0.5 rounded text-[10px] font-bold transition-colors cursor-pointer ${
                      imeMode
                        ? 'bg-teal-700 text-white'
                        : 'bg-slate-200/80 dark:bg-slate-700 text-slate-500 dark:text-slate-300'
                    }`}
                    title={imeMode ? t('compare.imeOn') : t('compare.imeOff')}
                  >
                    IME
                  </button>
                  {inputChar && (
                    <button
                      type="button"
                      onClick={() => {
                        setInputChar('');
                        setSearchOpen(false);
                      }}
                      className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-md cursor-pointer"
                      aria-label={t('compare.closeModal')}
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {/* Japanese IME Popover */}
                {ime.imeState.isOpen && (
                  <ImeCandidatePopover
                    candidates={ime.imeState.candidates}
                    selectedIndex={ime.imeState.selectedIndex}
                    onSelectCandidate={ime.commitCandidate}
                    onClose={ime.closeIme}
                    reading={ime.imeState.reading}
                    position={ime.imeState.position}
                    isLoading={ime.imeState.isLoading}
                  />
                )}

                {/* Instant Meaning / Hán-Việt / On-Kun / Kanji Suggestions Dropdown */}
                {!ime.imeState.isOpen && searchOpen && inputChar.trim().length > 0 && (
                  <div className="absolute left-0 right-0 top-[calc(100%+6px)] z-30 bg-white dark:bg-[#131c2e] border border-slate-200 dark:border-slate-700 rounded-xl shadow-lg overflow-hidden max-h-[340px] overflow-y-auto">
                    {searchSuggestions.length === 0 ? (
                      <div className="px-4 py-3 text-xs text-slate-500 dark:text-slate-400">
                        {isEn
                          ? `No matching Kanji for "${inputChar.trim()}". Try pasting Kanji directly.`
                          : `Không tìm thấy chữ phù hợp với "${inputChar.trim()}". Bạn có thể thử gõ không dấu hoặc dán trực tiếp Kanji.`}
                      </div>
                    ) : (
                      <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                        {searchSuggestions.map((doc, i) => {
                          const alreadyAdded = compareChars.includes(doc.kanji);
                          const isFull = compareChars.length >= MAX_COMPARE && !alreadyAdded;
                          const isHighlighted = i === highlightedIdx;
                          const meaningPreview = isEn
                            ? doc.meaningsEn?.slice(0, 2).join(', ') || doc.meanings[0] || ''
                            : doc.meanings[0] || '';
                          const levelLabel =
                            doc.level && doc.level !== 'EXT' ? doc.level : '';

                          return (
                            <li key={doc.kanji}>
                              <button
                                type="button"
                                disabled={alreadyAdded || isFull}
                                onMouseEnter={() => setHighlightedIdx(i)}
                                onClick={() => handleAddSingleKanji(doc.kanji)}
                                className={`w-full px-3.5 py-2.5 flex items-center justify-between gap-3 text-left transition-colors ${
                                  alreadyAdded || isFull
                                    ? 'opacity-60 cursor-default'
                                    : isHighlighted
                                    ? 'bg-teal-50/80 dark:bg-teal-950/50 cursor-pointer'
                                    : 'hover:bg-slate-50 dark:hover:bg-slate-800/60 cursor-pointer'
                                }`}
                              >
                                <div className="flex items-center gap-3 min-w-0">
                                  <span className="font-kanji text-2xl font-black text-slate-900 dark:text-slate-100 w-9 text-center shrink-0 leading-none">
                                    {doc.kanji}
                                  </span>
                                  <div className="min-w-0">
                                    <div className="flex items-center gap-1.5 text-xs min-w-0">
                                      {showHanViet && doc.hanViet && (
                                        <span className="font-extrabold text-teal-800 dark:text-teal-300 uppercase">
                                          {doc.hanViet.split(/[,;/]/)[0].trim()}
                                        </span>
                                      )}
                                      {levelLabel && (
                                        <>
                                          <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">·</span>
                                          <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                                            {levelLabel}
                                          </span>
                                        </>
                                      )}
                                      {doc.strokeCount > 0 && (
                                        <>
                                          <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">·</span>
                                          <span className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                                            {t('compare.strokesCount', { count: doc.strokeCount })}
                                          </span>
                                        </>
                                      )}
                                    </div>
                                    <p className="text-xs text-slate-600 dark:text-slate-300 truncate mt-0.5">
                                      {meaningPreview}
                                    </p>
                                  </div>
                                </div>

                                <span className="text-[11px] font-bold shrink-0 inline-flex items-center gap-1">
                                  {alreadyAdded ? (
                                    <span className="text-teal-700 dark:text-teal-400 inline-flex items-center gap-1">
                                      <Check className="w-3.5 h-3.5" />
                                      <span>{isEn ? 'Added' : 'Đã thêm'}</span>
                                    </span>
                                  ) : isFull ? (
                                    <span className="text-slate-400">{isEn ? 'Full' : 'Đủ 6'}</span>
                                  ) : (
                                    <span className="text-teal-700 dark:text-teal-400">
                                      + {isEn ? 'Add' : 'Thêm'}
                                    </span>
                                  )}
                                </span>
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => handleAddKanji(inputChar)}
                disabled={!inputChar.trim() || compareChars.length >= MAX_COMPARE}
                className="h-10 px-4 text-xs sm:text-sm font-bold text-white bg-teal-700 hover:bg-teal-800 disabled:bg-slate-100 dark:disabled:bg-slate-800 disabled:text-slate-400 dark:disabled:text-slate-500 rounded-xl transition-colors cursor-pointer disabled:cursor-not-allowed flex items-center justify-center gap-1.5 shrink-0 whitespace-nowrap"
              >
                <Plus className="w-4 h-4 shrink-0" />
                <span>{t('compare.addCharBtn')}</span>
              </button>
            </div>

            {/* Clean Preset Strip (Hidden scrollbar) */}
            <div className="flex items-center gap-2 overflow-x-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden pb-0.5">
              <span className="text-xs text-slate-400 dark:text-slate-500 font-semibold whitespace-nowrap shrink-0 flex items-center gap-1">
                <Layers3 className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
                <span>{isEn ? 'Presets:' : 'Gợi ý:'}</span>
              </span>
              {CONFUSION_PRESETS.map((p) => {
                const isCurrent = p.chars.join('') === compareChars.join('');
                const meta = getPresetMeta(p.chars.join(''), p.label, p.desc);
                return (
                  <button
                    key={p.name}
                    type="button"
                    onClick={() => handleSelectPreset(p.chars)}
                    title={`${meta.label} — ${meta.desc}`}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors shrink-0 cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
                      isCurrent
                        ? 'bg-teal-700 text-white'
                        : 'bg-slate-100/80 dark:bg-slate-800/80 hover:bg-teal-50 dark:hover:bg-teal-950/60 text-slate-700 dark:text-slate-200 hover:text-teal-800 dark:hover:text-teal-300'
                    }`}
                  >
                    <span className="font-kanji font-bold text-sm tracking-wide">{p.name}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {activeTab === 'trainer' ? (
        <ConfusableTrainerPanel
          currentCompareChars={compareChars}
          onSendToCompare={(chars) => {
            setCompareChars(chars.slice(0, MAX_COMPARE));
            setMobilePair([0, Math.min(1, chars.length - 1)]);
            setActiveTab('compare');
          }}
        />
      ) : compareChars.length === 0 ? (
        <div className="bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200 dark:border-slate-700/80 p-12 text-center space-y-3">
          <div className="w-12 h-12 mx-auto rounded-xl bg-teal-50 dark:bg-teal-950/60 flex items-center justify-center text-teal-700 dark:text-teal-400">
            <Columns3 className="w-6 h-6" />
          </div>
          <h3 className="font-bold text-slate-800 dark:text-slate-100 text-base">
            {t('compare.emptyTitle')}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            {t('compare.emptyDesc')}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Calm Shared Components Summary (No gaudy gradient or pill clutter) */}
          {comparisonAnalysis && comparisonAnalysis.sharedComponents.length > 0 && (
            <div className="bg-amber-50/55 dark:bg-amber-950/25 border border-amber-200/75 dark:border-amber-800/50 rounded-xl px-4 py-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
              <span className="font-semibold text-amber-900 dark:text-amber-200 shrink-0">
                {t('compare.sharedComponentsLabel')}
              </span>
              {comparisonAnalysis.sharedComponents.map((item) => (
                <span
                  key={item.radical}
                  className="inline-flex items-baseline gap-1.5 text-slate-800 dark:text-slate-100"
                >
                  <span className="font-kanji font-black text-sm text-teal-800 dark:text-teal-300">
                    {item.radical}
                  </span>
                  {showHanViet && item.hanViet && (
                    <span className="font-bold text-xs">{item.hanViet}</span>
                  )}
                  {!isEn && item.meaning && (
                    <span className="text-slate-500 dark:text-slate-400">({item.meaning})</span>
                  )}
                  <span className="text-[11px] text-amber-800 dark:text-amber-300 font-semibold tabular-nums">
                    · {t('compare.sharedCount', { count: item.count, total: compareChars.length })}
                  </span>
                </span>
              ))}
            </div>
          )}

          {/* MOBILE (< md): Fixed 2-Kanji Pair Comparison Table + Quick Pair Selector */}
          <div className="md:hidden space-y-3">
            {compareChars.length >= 2 && (
              <div className="bg-white dark:bg-[#131c2e] rounded-xl border border-slate-200 dark:border-slate-700/80 p-3 space-y-2.5">
                <div className="flex items-center gap-2">
                  <select
                    aria-label={isEn ? 'Left Kanji' : 'Chữ bên trái'}
                    value={mobilePair[0]}
                    onChange={(e) => {
                      const nextLeft = Number(e.target.value);
                      setMobilePair(([, r]) => [
                        nextLeft,
                        nextLeft === r ? (nextLeft === 0 ? 1 : 0) : r,
                      ]);
                    }}
                    className="flex-1 min-w-0 h-10 px-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm font-kanji font-bold text-slate-900 dark:text-slate-100 focus:outline-none focus:border-teal-600"
                  >
                    {compareChars.map((ch, idx) => (
                      <option key={`l-${ch}`} value={idx}>
                        #{idx + 1} {ch}
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    onClick={() => setMobilePair(([a, b]) => [b, a])}
                    className="h-10 w-10 shrink-0 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-teal-50 dark:hover:bg-teal-950/60 text-slate-700 dark:text-slate-200 flex items-center justify-center cursor-pointer transition-colors"
                    title={isEn ? 'Swap pair' : 'Đổi vị trí 2 chữ'}
                    aria-label={isEn ? 'Swap pair' : 'Đổi vị trí 2 chữ'}
                  >
                    <ArrowLeftRight className="w-4 h-4" />
                  </button>

                  <select
                    aria-label={isEn ? 'Right Kanji' : 'Chữ bên phải'}
                    value={mobilePair[1]}
                    onChange={(e) => {
                      const nextRight = Number(e.target.value);
                      setMobilePair(([l]) => [
                        nextRight === l ? (nextRight === 0 ? 1 : 0) : l,
                        nextRight,
                      ]);
                    }}
                    className="flex-1 min-w-0 h-10 px-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm font-kanji font-bold text-slate-900 dark:text-slate-100 focus:outline-none focus:border-teal-600"
                  >
                    {compareChars.map((ch, idx) => (
                      <option key={`r-${ch}`} value={idx}>
                        #{idx + 1} {ch}
                      </option>
                    ))}
                  </select>
                </div>

                {mobilePairOptions.length > 1 && (
                  <div className="flex items-center gap-1.5 overflow-x-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
                    {mobilePairOptions.map(([a, b]) => {
                      const isActive =
                        (mobilePair[0] === a && mobilePair[1] === b) ||
                        (mobilePair[0] === b && mobilePair[1] === a);
                      return (
                        <button
                          key={`${a}-${b}`}
                          type="button"
                          onClick={() => setMobilePair([a, b])}
                          className={`px-2.5 py-1.5 rounded-lg text-xs font-kanji font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                            isActive
                              ? 'bg-teal-700 text-white'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          {compareChars[a]} · {compareChars[b]}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            <div className={`grid gap-2.5 items-stretch ${compareChars.length >= 2 ? 'grid-cols-2' : 'grid-cols-1'}`}>
              {compareChars.length === 1
                ? renderCompareColumn(compareChars[0], 0, true)
                : [mobilePair[0], mobilePair[1]].map((idx) =>
                    compareChars[idx] ? renderCompareColumn(compareChars[idx], idx, true) : null
                  )}
            </div>
          </div>

          {/* DESKTOP (>= md): Clean Side-by-Side Multi-Column Comparison Grid */}
          <div className="hidden md:block overflow-x-auto pb-2 [scrollbar-width:thin]">
            <div
              className="grid gap-4 items-stretch"
              style={{
                gridTemplateColumns: `repeat(${compareChars.length}, minmax(260px, 1fr))`,
                minWidth: compareChars.length > 3 ? `${compareChars.length * 276}px` : 'auto',
              }}
            >
              {compareChars.map((char, index) => renderCompareColumn(char, index, false))}
            </div>
          </div>
        </div>
      )}

      {/* Multi-level Radical Decomposition Tree Modal */}
      {selectedTreeModalChar && decompositions[selectedTreeModalChar] && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150"
          onClick={() => setSelectedTreeModalChar(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white dark:bg-[#131c2e] rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-4 sm:p-6 shadow-2xl border border-slate-200 dark:border-slate-700/80 relative"
          >
            <button
              type="button"
              onClick={() => setSelectedTreeModalChar(null)}
              className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
              title={t('compare.closeModal')}
              aria-label={t('compare.closeModal')}
            >
              <X className="w-5 h-5" />
            </button>

            <KanjiRadicalTree
              decomposition={decompositions[selectedTreeModalChar]}
              onSelectKanji={(k) => {
                handleAddSingleKanji(k);
                setSelectedTreeModalChar(null);
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
};
