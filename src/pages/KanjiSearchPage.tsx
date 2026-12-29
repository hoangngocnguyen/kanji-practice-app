import React, { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Search,
  X,
  Copy,
  Check,
  Download,
  MoreVertical,
  FolderPlus,
  PenTool,
  Send,
  Columns3,
  Grid,
  Volume2,
  Loader2,
  CheckSquare,
  Square,
  RotateCcw,
  PlayCircle,
  Repeat1,
  PenLine,
  BookMarked,
  Clock,
  Trash2,
} from 'lucide-react';
import { KanjiDetail } from '../types/kanji';
import { useKanji } from '../context/KanjiContext';
import { usePageLoadingIndicator } from '../context/LoadingContext';
import { KanjiSearchResultsSkeleton } from '../components/PageSkeletons';
import { KanjiSvgView } from '../components/KanjiSvgView';
import { KanjiGridOverlay } from '../components/KanjiGridOverlay';
import { AddKanjiToDeckModal } from '../components/AddKanjiToDeckModal';
import { HandwritingSearchModal } from '../components/HandwritingSearchModal';
import {
  AutocompleteItem,
  SearchAutocompleteDropdown,
} from '../components/SearchAutocompleteDropdown';
import { SearchHistoryDropdown } from '../components/SearchHistoryDropdown';
import { DictionaryWordDetailView } from '../components/DictionaryWordDetailView';
import { QuickSaveVocabModal } from '../components/vocab/QuickSaveVocabModal';
import {
  SearchHistoryItem,
  getSearchHistoryUrl,
  useSearchHistory,
} from '../services/searchHistoryService';
import {
  StaticSentencePair,
  loadKanjiSentencesStatic,
} from '../services/kanjiLevelService';
import {
  KanjiSearchDocument,
  KanjiSearchResult,
  SearchFilterOptions,
  loadUnifiedKanjiSearchIndex,
  normalizeVietnameseText,
  searchDocToKanjiDetail,
  searchDocToKanjiItem,
  searchKanjiReverse,
} from '../services/kanjiReverseSearchService';
import {
  DictionaryWordEntry,
  LocalDictionaryCorpus,
  WordJlptLevelFilter,
  WordPosCategory,
  attachExamplesToWord,
  buildQuickKanjiSuggestions,
  detectQueryKind,
  fetchOnlineDictionaryWords,
  loadLocalDictionaryCorpus,
  matchesWordPosCategory,
  mergeLocalAndOnlineWords,
  normalizeWordJlpt,
  searchLocalWords,
} from '../services/dictionaryService';
import {
  getOverlayViTranslationSync,
  makeDictWordKey,
  subscribeViTranslations,
  translateMissingWordsToVi,
} from '../services/dictViOverlayService';
import { speakJapanese } from '../utils/speech';
import { useTranslation } from 'react-i18next';
import { useLocale } from '../context/LocaleContext';
import {
  getEnglishMeaningsSync,
  preloadEnglishMeanings,
} from '../services/kanjiEnService';
import { deconjugateJapaneseQuery } from '../utils/japaneseConjugation';

const BATCH_SIZE = 40;

const LEVEL_FILTERS: Array<{ key: NonNullable<SearchFilterOptions['level']>; label: string }> = [
  { key: 'all', label: 'Tất cả' },
  { key: 'N5', label: 'N5' },
  { key: 'N4', label: 'N4' },
  { key: 'N3', label: 'N3' },
  { key: 'N2', label: 'N2' },
  { key: 'N1', label: 'N1' },
  { key: 'EXT', label: 'Ngoài Jōyō' },
];

const VOCAB_LEVEL_FILTERS: WordJlptLevelFilter[] = ['all', 'N5', 'N4', 'N3', 'N2', 'N1'];
const VOCAB_POS_FILTERS: Array<{
  key: WordPosCategory;
  labelKey: 'posAll' | 'posNoun' | 'posVerb' | 'posAdj' | 'posOther';
}> = [
  { key: 'all', labelKey: 'posAll' },
  { key: 'noun', labelKey: 'posNoun' },
  { key: 'verb', labelKey: 'posVerb' },
  { key: 'adj', labelKey: 'posAdj' },
  { key: 'other', labelKey: 'posOther' },
];

/**
 * Tô sáng các cụm từ khớp (hỗ trợ cả có dấu và không dấu tiếng Việt)
 */
function HighlightedVietnameseText({
  text,
  matchedTerms,
}: {
  text: string;
  matchedTerms: string[];
}) {
  if (!text || matchedTerms.length === 0) return <>{text}</>;

  // Lọc các từ khóa hợp lệ (>= 2 ký tự hoặc trùng khớp toàn văn)
  const normTerms = Array.from(
    new Set(
      matchedTerms
        .map((t) => normalizeVietnameseText(t))
        .filter((t) => t.length >= 2)
    )
  ).sort((a, b) => b.length - a.length);

  if (normTerms.length === 0) return <>{text}</>;

  // Ánh xạ vị trí chuỗi chuẩn hóa sang chỉ số ký tự gốc để tô sáng giữ nguyên dấu tiếng Việt
  const charPairs: Array<{ origIndex: number; normChar: string }> = [];
  for (let i = 0; i < text.length; i++) {
    const rawChar = text[i];
    const normChar = rawChar
      .toLowerCase()
      .replace(/đ/g, 'd')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
    if (/^[a-z0-9]$/.test(normChar)) {
      charPairs.push({ origIndex: i, normChar });
    } else if (/\s/.test(rawChar)) {
      if (charPairs.length > 0 && charPairs[charPairs.length - 1].normChar !== ' ') {
        charPairs.push({ origIndex: i, normChar: ' ' });
      }
    }
  }

  const normString = charPairs.map((p) => p.normChar).join('');
  const highlightMask = new Array<boolean>(text.length).fill(false);

  for (const term of normTerms) {
    let startIdx = 0;
    while (startIdx < normString.length) {
      const idx = normString.indexOf(term, startIdx);
      if (idx === -1) break;

      const beforeOk = idx === 0 || normString[idx - 1] === ' ';
      const afterOk =
        idx + term.length === normString.length || normString[idx + term.length] === ' ';

      if (beforeOk && afterOk) {
        const origStart = charPairs[idx]?.origIndex ?? 0;
        const origEnd = charPairs[idx + term.length - 1]?.origIndex ?? origStart;
        for (let k = origStart; k <= origEnd; k++) {
          highlightMask[k] = true;
        }
      }
      startIdx = idx + term.length;
    }
  }

  // Gom đoạn liên tiếp
  const segments: Array<{ text: string; active: boolean }> = [];
  let currentText = '';
  let currentActive = highlightMask[0] || false;

  for (let i = 0; i < text.length; i++) {
    const active = highlightMask[i];
    if (active !== currentActive && currentText) {
      segments.push({ text: currentText, active: currentActive });
      currentText = '';
    }
    currentActive = active;
    currentText += text[i];
  }
  if (currentText) {
    segments.push({ text: currentText, active: currentActive });
  }

  return (
    <>
      {segments.map((seg, i) =>
        seg.active ? (
          <mark
            key={i}
            className="bg-teal-100/90 dark:bg-teal-900/50 text-teal-900 dark:text-teal-200 font-semibold rounded px-0.5"
          >
            {seg.text}
          </mark>
        ) : (
          <React.Fragment key={i}>{seg.text}</React.Fragment>
        )
      )}
    </>
  );
}

export const KanjiSearchPage: React.FC = () => {
  const navigate = useNavigate();
  const { showHanViet, toLocalePath } = useLocale();
  const { t } = useTranslation(['search', 'kanji', 'nav', 'common']);
  const [searchParams, setSearchParams] = useSearchParams();
  const urlQuery = searchParams.get('q') || '';
  const urlModeParam = (searchParams.get('mode') || 'all') as 'all' | 'vocab' | 'kanji';
  const urlPickParam = searchParams.get('pick') || '';
  const urlConjParam = searchParams.get('conj') || '';
  const urlQorigParam = searchParams.get('qorig') || '';

  const {
    inputText,
    setInputText,
    openKanjiPracticeModal,
    includeGrid,
    setIncludeGrid,
    handleDownloadPng,
    selectedCompareKanji,
    toggleCompareKanji,
  } = useKanji();

  const [queryInput, setQueryInput] = useState<string>(urlQuery);
  const [scopeTab, setScopeTab] = useState<'all' | 'vocab' | 'kanji'>(
    urlModeParam === 'vocab' || urlModeParam === 'kanji' ? urlModeParam : 'all'
  );
  const [selectedWordKey, setSelectedWordKey] = useState<string>(urlPickParam);

  const [levelFilter, setLevelFilter] = useState<NonNullable<SearchFilterOptions['level']>>('all');
  const [strokeFilter, setStrokeFilter] = useState<NonNullable<SearchFilterOptions['strokeRange']>>('all');
  const [vocabLevelFilter, setVocabLevelFilter] = useState<WordJlptLevelFilter>('all');
  const [vocabPosFilter, setVocabPosFilter] = useState<WordPosCategory>('all');
  const [visibleLimit, setVisibleLimit] = useState<number>(BATCH_SIZE);

  // Unified local corpus data
  const [dictCorpus, setDictCorpus] = useState<LocalDictionaryCorpus | null>(null);
  const [searchDocs, setSearchDocs] = useState<KanjiSearchDocument[]>([]);
  const [staticSentences, setStaticSentences] = useState<Record<string, StaticSentencePair[]>>({});
  const [isLoadingIndex, setIsLoadingIndex] = useState<boolean>(true);
  const [indexError, setIndexError] = useState<string | null>(null);

  // Online dictionary enrichment state (for committed URL query)
  const [onlineWordsRaw, setOnlineWordsRaw] = useState<
    Awaited<ReturnType<typeof fetchOnlineDictionaryWords>>
  >([]);
  const [isLoadingOnline, setIsLoadingOnline] = useState<boolean>(false);
  const [viTranslationVersion, setViTranslationVersion] = useState<number>(0);
  const [translatingWordKeys, setTranslatingWordKeys] = useState<Set<string>>(() => new Set());

  useEffect(() => {
    return subscribeViTranslations(() => {
      setViTranslationVersion((v) => v + 1);
      setAutoOnlineState((prev) => {
        if (!prev.items.length) return prev;
        let changed = false;
        const nextItems = prev.items.map((entry) => {
          if (entry.meaningsVi.length > 0) return entry;
          const hit = getOverlayViTranslationSync(entry.word, entry.reading);
          if (!hit) return entry;
          changed = true;
          return {
            ...entry,
            source: 'hybrid' as const,
            meaningsVi: [hit.shortVi],
            sensesVi: hit.sensesVi,
            viSource: hit.source,
          };
        });
        return changed ? { ...prev, items: nextItems } : prev;
      });
    });
  }, []);

  // Omnibox autocomplete state
  const [isInputFocused, setIsInputFocused] = useState<boolean>(false);
  const [autoOnlineState, setAutoOnlineState] = useState<{
    key: string;
    items: DictionaryWordEntry[];
  }>({ key: '', items: [] });
  const [isLoadingAutoOnline, setIsLoadingAutoOnline] = useState<boolean>(false);
  const [translatingAutoKeys, setTranslatingAutoKeys] = useState<Set<string>>(() => new Set());
  const [activeSuggestIdx, setActiveSuggestIdx] = useState<number>(-1);
  const searchFormRef = useRef<HTMLFormElement | null>(null);
  const deferredQueryInput = useDeferredValue(queryInput);

  // Quick Save Vocab Modal state
  const [vocabModalEntry, setVocabModalEntry] = useState<DictionaryWordEntry | null>(null);

  // Client-side search history state (max 50 items in localStorage)
  const {
    items: searchHistory,
    recordItem: recordSearchHistory,
    removeItem: removeSearchHistory,
    clearAll: clearSearchHistory,
  } = useSearchHistory();
  const [showAllHistory, setShowAllHistory] = useState<boolean>(false);
  const [confirmClearHistory, setConfirmClearHistory] = useState<boolean>(false);

  useEffect(() => {
    if (!confirmClearHistory) return;
    const timer = window.setTimeout(() => setConfirmClearHistory(false), 4000);
    return () => window.clearTimeout(timer);
  }, [confirmClearHistory]);

  usePageLoadingIndicator('kanji-search', isLoadingIndex);

  // Per-row interactive states
  const [copiedChar, setCopiedChar] = useState<string | null>(null);
  const [downloadingChar, setDownloadingChar] = useState<string | null>(null);
  const [openMenuChar, setOpenMenuChar] = useState<string | null>(null);
  const [animStateMap, setAnimStateMap] = useState<
    Record<string, { animKey: number; mode: 'off' | 'once' | 'infinite' }>
  >({});

  // Multi-select & Add-to-deck modal state
  const [isSelectMode, setIsSelectMode] = useState<boolean>(false);
  const [selectedChars, setSelectedChars] = useState<string[]>([]);
  const [deckModalEntries, setDeckModalEntries] = useState<KanjiDetail[]>([]);
  const [isDeckModalOpen, setIsDeckModalOpen] = useState<boolean>(false);
  const [suggestedDeckName, setSuggestedDeckName] = useState<string>(() => t('defaultDeckSelected'));
  const [isHandwritingOpen, setIsHandwritingOpen] = useState<boolean>(false);

  // Action feedback banner / toast
  const [feedbackNotice, setFeedbackNotice] = useState<string | null>(null);
  const menuWrapperRef = useRef<HTMLDivElement | null>(null);

  // Sync local state when URL params change (from Header search bar or browser back/forward)
  useEffect(() => {
    setQueryInput(urlQuery);
    setScopeTab(
      urlModeParam === 'vocab' || urlModeParam === 'kanji' ? urlModeParam : 'all'
    );
    setSelectedWordKey(urlPickParam);
    setVisibleLimit(BATCH_SIZE);
    setActiveSuggestIdx(-1);
  }, [urlQuery, urlModeParam, urlPickParam]);

  // Reset vocabulary filters only when a new query is committed
  useEffect(() => {
    setVocabLevelFilter('all');
    setVocabPosFilter('all');
  }, [urlQuery]);

  // Load unified local corpus (3,000+ Kanji + static JP-VI compounds + static sentences) once
  useEffect(() => {
    let mounted = true;
    setIsLoadingIndex(true);
    Promise.all([
      loadLocalDictionaryCorpus(),
      loadUnifiedKanjiSearchIndex(),
      loadKanjiSentencesStatic().catch(() => ({})),
      preloadEnglishMeanings().catch(() => ({})),
    ])
      .then(([corpus, docs, sentences]) => {
        if (!mounted) return;
        setDictCorpus(corpus);
        setSearchDocs(docs);
        setStaticSentences(sentences);
        setIndexError(null);
      })
      .catch((err) => {
        if (!mounted) return;
        setIndexError(err?.message || t('loadError'));
      })
      .finally(() => {
        if (mounted) setIsLoadingIndex(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  // Fetch Jisho/JMdict enrichment for the committed URL query
  useEffect(() => {
    const trimmed = urlQuery.trim();
    if (!trimmed || !dictCorpus) {
      setOnlineWordsRaw([]);
      setIsLoadingOnline(false);
      return;
    }

    const controller = new AbortController();
    const lang: 'vi' | 'en' = showHanViet ? 'vi' : 'en';
    setIsLoadingOnline(true);
    fetchOnlineDictionaryWords(trimmed, controller.signal, lang)
      .then((items) => {
        if (!controller.signal.aborted) setOnlineWordsRaw(items);
      })
      .catch(() => {
        if (!controller.signal.aborted) setOnlineWordsRaw([]);
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoadingOnline(false);
      });

    return () => {
      controller.abort();
    };
  }, [urlQuery, dictCorpus, showHanViet]);

  // Debounced online enrichment for live omnibox autocomplete
  useEffect(() => {
    const trimmed = queryInput.trim();
    if (!isInputFocused || trimmed.length < 2 || !dictCorpus) {
      setIsLoadingAutoOnline(false);
      setTranslatingAutoKeys(new Set());
      return;
    }

    const controller = new AbortController();
    const lang: 'vi' | 'en' = showHanViet ? 'vi' : 'en';
    const timer = window.setTimeout(() => {
      setIsLoadingAutoOnline(true);
      fetchOnlineDictionaryWords(trimmed, controller.signal, lang)
        .then((items) => {
          if (controller.signal.aborted) return;
          const local = searchLocalWords(dictCorpus, trimmed, 6);
          const merged = mergeLocalAndOnlineWords(local, items, dictCorpus, trimmed).slice(0, 5);
          setAutoOnlineState({
            key: trimmed,
            items: merged,
          });

          if (showHanViet) {
            const missing = merged.filter(
              (entry) => entry.meaningsVi.length === 0 && entry.sensesEn.length > 0
            );
            if (missing.length > 0) {
              setTranslatingAutoKeys(
                new Set(missing.map((m) => makeDictWordKey(m.word, m.reading)))
              );
              translateMissingWordsToVi(
                missing.map((m) => ({
                  word: m.word,
                  reading: m.reading,
                  hanViet: m.hanViet,
                  jlpt: m.jlpt,
                  senses: m.sensesEn.map((s) => ({
                    glosses: s.glosses,
                    partsOfSpeech: s.partsOfSpeech,
                  })),
                })),
                controller.signal
              )
                .then((translated) => {
                  if (controller.signal.aborted) return;
                  if (Object.keys(translated).length > 0) {
                    setAutoOnlineState({
                      key: trimmed,
                      items: mergeLocalAndOnlineWords(local, items, dictCorpus, trimmed).slice(0, 5),
                    });
                    setViTranslationVersion((v) => v + 1);
                  }
                })
                .finally(() => {
                  if (!controller.signal.aborted) setTranslatingAutoKeys(new Set());
                });
            } else {
              setTranslatingAutoKeys(new Set());
            }
          }
        })
        .catch(() => {
          if (!controller.signal.aborted) {
            setAutoOnlineState({ key: trimmed, items: [] });
            setTranslatingAutoKeys(new Set());
          }
        })
        .finally(() => {
          if (!controller.signal.aborted) setIsLoadingAutoOnline(false);
        });
    }, 260);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
      setIsLoadingAutoOnline(false);
      setTranslatingAutoKeys(new Set());
    };
  }, [queryInput, isInputFocused, dictCorpus, showHanViet]);

  // Close omnibox dropdown on outside click
  useEffect(() => {
    if (!isInputFocused) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (searchFormRef.current && !searchFormRef.current.contains(e.target as Node)) {
        setIsInputFocused(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    return () => document.removeEventListener('mousedown', handlePointerDown);
  }, [isInputFocused]);

  // Close 3-dots dropdown on outside click or Escape
  useEffect(() => {
    if (!openMenuChar) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (menuWrapperRef.current && !menuWrapperRef.current.contains(e.target as Node)) {
        setOpenMenuChar(null);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenMenuChar(null);
    };
    document.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [openMenuChar]);

  const showTempNotice = useCallback((msg: string) => {
    setFeedbackNotice(msg);
    setTimeout(() => {
      setFeedbackNotice((curr) => (curr === msg ? null : curr));
    }, 2800);
  }, []);

  const commitQueryToUrl = useCallback(
    (
      nextQuery: string,
      nextMode?: 'all' | 'vocab' | 'kanji',
      nextPick?: string,
      conj?: { formId: string; query: string }
    ) => {
      const cleaned = nextQuery.trim();
      setQueryInput(nextQuery);
      setIsInputFocused(false);
      setActiveSuggestIdx(-1);
      setVisibleLimit(BATCH_SIZE);
      if (cleaned) {
        const params: Record<string, string> = { q: cleaned };
        if (nextMode && nextMode !== 'all') params.mode = nextMode;
        if (nextPick) params.pick = nextPick;
        if (conj) {
          params.conj = conj.formId;
          params.qorig = conj.query;
        }
        setSearchParams(params, { replace: false });
      } else {
        setSearchParams({}, { replace: true });
      }
    },
    [setSearchParams]
  );

  // Instant 0ms Kanji reverse search for committed query
  const results = useMemo<KanjiSearchResult[]>(() => {
    if (!urlQuery.trim() || searchDocs.length === 0) return [];
    return searchKanjiReverse(searchDocs, urlQuery, {
      level: levelFilter,
      strokeRange: strokeFilter,
      limit: 300,
    });
  }, [searchDocs, urlQuery, levelFilter, strokeFilter]);

  const visibleResults = useMemo(
    () => results.slice(0, visibleLimit),
    [results, visibleLimit]
  );

  // Merged hybrid dictionary word results (local Vietnamese + sharded overlay + Supabase + Jisho)
  const wordResults = useMemo<DictionaryWordEntry[]>(() => {
    const trimmed = urlQuery.trim();
    if (!trimmed || !dictCorpus) return [];
    const localMatches = searchLocalWords(dictCorpus, trimmed, 30);
    const merged = mergeLocalAndOnlineWords(localMatches, onlineWordsRaw, dictCorpus, trimmed);
    return merged.map((w) => attachExamplesToWord(w, staticSentences, 5));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [urlQuery, dictCorpus, onlineWordsRaw, staticSentences, viTranslationVersion]);

  const hasActiveVocabFilter = vocabLevelFilter !== 'all' || vocabPosFilter !== 'all';

  const filteredWordResults = useMemo<DictionaryWordEntry[]>(() => {
    if (!hasActiveVocabFilter) return wordResults;
    return wordResults.filter((entry) => {
      if (vocabLevelFilter !== 'all' && normalizeWordJlpt(entry.jlpt) !== vocabLevelFilter) {
        return false;
      }
      if (vocabPosFilter !== 'all' && !matchesWordPosCategory(entry, vocabPosFilter)) {
        return false;
      }
      return true;
    });
  }, [wordResults, hasActiveVocabFilter, vocabLevelFilter, vocabPosFilter]);

  const activeWord = useMemo<DictionaryWordEntry | null>(() => {
    if (filteredWordResults.length === 0) return null;
    const base = selectedWordKey
      ? filteredWordResults.find(
          (w) => `${w.word}|${w.reading}` === selectedWordKey || w.id === selectedWordKey
        ) || filteredWordResults[0]
      : filteredWordResults[0];

    if (!base.matchedConjugation && urlConjParam && urlQorigParam) {
      const cands = deconjugateJapaneseQuery(urlQorigParam);
      const match = cands.find((c) => c.formId === urlConjParam) || cands[0];
      if (match) {
        return {
          ...base,
          matchedConjugation: {
            query: urlQorigParam,
            formId: urlConjParam,
            labelVi: match.formLabelVi,
            labelEn: match.formLabelEn,
          },
        };
      }
    }
    return base;
  }, [filteredWordResults, selectedWordKey, urlConjParam, urlQorigParam]);

  // Tier 3: Batch-translate missing Vietnamese meanings for active word & top results
  useEffect(() => {
    if (!showHanViet || wordResults.length === 0) {
      setTranslatingWordKeys(new Set());
      return;
    }

    const candidates: DictionaryWordEntry[] = [];
    const seen = new Set<string>();
    const addCandidate = (entry: DictionaryWordEntry | null | undefined) => {
      if (!entry) return;
      if (entry.meaningsVi.length > 0 || entry.sensesEn.length === 0) return;
      const key = makeDictWordKey(entry.word, entry.reading);
      if (seen.has(key)) return;
      seen.add(key);
      candidates.push(entry);
    };

    addCandidate(activeWord);
    for (const w of wordResults.slice(0, 8)) {
      if (candidates.length >= 8) break;
      addCandidate(w);
    }

    if (candidates.length === 0) {
      setTranslatingWordKeys(new Set());
      return;
    }

    const controller = new AbortController();
    const pendingKeys = new Set(candidates.map((c) => makeDictWordKey(c.word, c.reading)));
    setTranslatingWordKeys(pendingKeys);

    translateMissingWordsToVi(
      candidates.map((c) => ({
        word: c.word,
        reading: c.reading,
        hanViet: c.hanViet,
        jlpt: c.jlpt,
        senses: c.sensesEn.map((s) => ({
          glosses: s.glosses,
          partsOfSpeech: s.partsOfSpeech,
        })),
      })),
      controller.signal
    )
      .then((translated) => {
        if (controller.signal.aborted) return;
        if (Object.keys(translated).length > 0) {
          setViTranslationVersion((v) => v + 1);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setTranslatingWordKeys(new Set());
      });

    return () => {
      controller.abort();
    };
  }, [showHanViet, wordResults, activeWord?.id]);

  const otherWords = useMemo<DictionaryWordEntry[]>(() => {
    if (!activeWord) return [];
    return filteredWordResults.filter((w) => w.id !== activeWord.id);
  }, [filteredWordResults, activeWord]);

  const queryKind = useMemo(() => detectQueryKind(urlQuery), [urlQuery]);

  // Decide which view is primary under "Tất cả"
  const effectiveView: 'vocab' | 'kanji' = useMemo(() => {
    if (scopeTab === 'vocab') return 'vocab';
    if (scopeTab === 'kanji') return 'kanji';
    if (queryKind === 'kanji_single') return 'kanji';
    if (wordResults.length > 0 || isLoadingOnline) return 'vocab';
    return 'kanji';
  }, [scopeTab, queryKind, wordResults.length, isLoadingOnline]);

  // Autocomplete items for the main /search omnibox (deferred for 0-lag typing)
  const autocompleteItems = useMemo<AutocompleteItem[]>(() => {
    const trimmed = deferredQueryInput.trim();
    if (!trimmed || !dictCorpus) return [];
    const matchingOnline =
      autoOnlineState.key === trimmed ? autoOnlineState.items : [];
    const words =
      matchingOnline.length > 0
        ? matchingOnline.slice(0, 5)
        : searchLocalWords(dictCorpus, trimmed, 5);
    const kanjis = buildQuickKanjiSuggestions(dictCorpus, trimmed, 3);
    return [
      ...words.map((entry): AutocompleteItem => ({ kind: 'word', entry })),
      ...kanjis.map((doc): AutocompleteItem => ({ kind: 'kanji', doc })),
    ];
  }, [deferredQueryInput, dictCorpus, autoOnlineState]);

  const visibleDropdownHistory = useMemo(
    () => searchHistory.slice(0, 8),
    [searchHistory]
  );

  const hasOmniboxText = queryInput.trim().length > 0;
  const showOmniboxHistory =
    isInputFocused && !hasOmniboxText && visibleDropdownHistory.length > 0;

  const handleSelectHistoryItem = useCallback(
    (item: SearchHistoryItem) => {
      setIsInputFocused(false);
      setActiveSuggestIdx(-1);
      setQueryInput(item.label);
      recordSearchHistory(item);
      navigate(toLocalePath(getSearchHistoryUrl(item)));
    },
    [recordSearchHistory, navigate, toLocalePath]
  );

  const handleSelectAutocomplete = useCallback(
    (item: AutocompleteItem) => {
      if (item.kind === 'word') {
        const e = item.entry;
        const pick = `${e.word}|${e.reading}`;
        const subtext = !showHanViet
          ? e.sensesEn[0]?.glosses.slice(0, 2).join(', ') ||
            e.meaningsEn?.slice(0, 2).join(', ') ||
            ''
          : [
              e.hanViet,
              e.meaningsVi[0] || e.sensesEn[0]?.glosses.slice(0, 2).join(', ') || '',
            ]
              .filter(Boolean)
              .join(' · ');
        recordSearchHistory({
          type: 'word',
          label: e.word,
          reading: e.reading,
          subtext,
          pick,
        });
        commitQueryToUrl(
          e.word,
          'vocab',
          pick,
          e.matchedConjugation
            ? { formId: e.matchedConjugation.formId, query: e.matchedConjugation.query }
            : undefined
        );
      } else {
        const d = item.doc;
        const subtext = !showHanViet
          ? (d.meaningsEn && d.meaningsEn.length > 0
              ? d.meaningsEn
              : getEnglishMeaningsSync(d.kanji)
            )
              .slice(0, 2)
              .join(', ')
          : [d.hanViet, (d.meanings || []).slice(0, 2).join(', ')]
              .filter(Boolean)
              .join(' · ');
        recordSearchHistory({
          type: 'kanji',
          label: d.kanji,
          subtext,
        });
        commitQueryToUrl(d.kanji, 'kanji');
      }
    },
    [commitQueryToUrl, recordSearchHistory, showHanViet]
  );

  const handleSwitchScopeTab = useCallback(
    (nextTab: 'all' | 'vocab' | 'kanji') => {
      setScopeTab(nextTab);
      if (urlQuery.trim()) {
        const params: Record<string, string> = { q: urlQuery.trim() };
        if (nextTab !== 'all') params.mode = nextTab;
        if (nextTab === 'vocab' && selectedWordKey) params.pick = selectedWordKey;
        setSearchParams(params, { replace: true });
      }
    },
    [urlQuery, selectedWordKey, setSearchParams]
  );

  const handleSelectWordEntry = useCallback(
    (entry: DictionaryWordEntry) => {
      const pick = `${entry.word}|${entry.reading}`;
      const subtext = !showHanViet
        ? entry.sensesEn[0]?.glosses.slice(0, 2).join(', ') ||
          entry.meaningsEn?.slice(0, 2).join(', ') ||
          ''
        : [
            entry.hanViet,
            entry.meaningsVi[0] || entry.sensesEn[0]?.glosses.slice(0, 2).join(', ') || '',
          ]
            .filter(Boolean)
            .join(' · ');
      recordSearchHistory({
        type: 'word',
        label: entry.word,
        reading: entry.reading,
        subtext,
        pick,
      });
      setSelectedWordKey(pick);
      if (urlQuery.trim()) {
        setSearchParams(
          { q: urlQuery.trim(), mode: 'vocab', pick },
          { replace: true }
        );
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [urlQuery, setSearchParams, recordSearchHistory, showHanViet]
  );

  const handleOpenPractice = useCallback(
    (doc: KanjiSearchDocument) => {
      const subtext = !showHanViet
        ? (doc.meaningsEn && doc.meaningsEn.length > 0
            ? doc.meaningsEn
            : getEnglishMeaningsSync(doc.kanji)
          )
            .slice(0, 2)
            .join(', ')
        : [doc.hanViet, (doc.meanings || []).slice(0, 2).join(', ')]
            .filter(Boolean)
            .join(' · ');
      recordSearchHistory({
        type: 'kanji',
        label: doc.kanji,
        subtext,
      });
      const contextList = visibleResults.slice(0, 60).map((r) => r.doc.kanji);
      const prefilledMap: Record<string, KanjiDetail> = {};
      visibleResults.slice(0, 60).forEach((r) => {
        prefilledMap[r.doc.kanji] = searchDocToKanjiDetail(r.doc);
      });
      if (!contextList.includes(doc.kanji)) {
        contextList.unshift(doc.kanji);
        prefilledMap[doc.kanji] = searchDocToKanjiDetail(doc);
      }
      openKanjiPracticeModal(doc.kanji, contextList, prefilledMap);
    },
    [visibleResults, openKanjiPracticeModal, recordSearchHistory, showHanViet]
  );

  const handleCopyKanjiChar = useCallback(
    async (char: string) => {
      try {
        if (navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(char);
        } else {
          const el = document.createElement('textarea');
          el.value = char;
          el.style.position = 'fixed';
          el.style.opacity = '0';
          document.body.appendChild(el);
          el.select();
          document.execCommand('copy');
          document.body.removeChild(el);
        }
        setCopiedChar(char);
        showTempNotice(t('copiedNotice', { char }));
        setTimeout(() => {
          setCopiedChar((curr) => (curr === char ? null : curr));
        }, 1800);
      } catch {
        showTempNotice(t('copyErrorNotice'));
      }
    },
    [showTempNotice, t]
  );

  const handleDownloadRowPng = useCallback(
    async (doc: KanjiSearchDocument, idx: number) => {
      setDownloadingChar(doc.kanji);
      try {
        const item = searchDocToKanjiItem(doc, idx);
        await handleDownloadPng(item);
        showTempNotice(t('downloadedPngNotice', { char: doc.kanji }));
      } catch {
        showTempNotice(t('downloadPngErrorNotice', { char: doc.kanji }));
      } finally {
        setDownloadingChar((curr) => (curr === doc.kanji ? null : curr));
      }
    },
    [handleDownloadPng, showTempNotice, t]
  );

  const handleSendToPracticePage = useCallback(
    (chars: string[]) => {
      const uniqueNew = chars.filter((c) => !inputText.includes(c));
      if (uniqueNew.length > 0) {
        setInputText((prev) =>
          prev ? `${prev.trim()} ${uniqueNew.join('')}` : uniqueNew.join('')
        );
      }
      setOpenMenuChar(null);
      navigate(toLocalePath('/kanji'));
    },
    [inputText, setInputText, navigate, toLocalePath]
  );

  const handleOpenAddDeckSingle = useCallback(
    (doc: KanjiSearchDocument) => {
      setOpenMenuChar(null);
      setDeckModalEntries([searchDocToKanjiDetail(doc)]);
      const qTitle = queryInput.trim();
      setSuggestedDeckName(
        qTitle
          ? t('defaultDeckSearch', { query: qTitle })
          : showHanViet
            ? `Kanji ${doc.kanji} (${doc.hanViet})`
            : `Kanji ${doc.kanji}`
      );
      setIsDeckModalOpen(true);
    },
    [queryInput, t, showHanViet]
  );

  const handleOpenAddDeckSelected = useCallback(() => {
    const selectedSet = new Set(selectedChars);
    const details = results
      .filter((r) => selectedSet.has(r.doc.kanji))
      .map((r) => searchDocToKanjiDetail(r.doc));
    if (details.length === 0) return;
    setDeckModalEntries(details);
    setSuggestedDeckName(
      queryInput.trim()
        ? t('defaultDeckSearch', { query: queryInput.trim() })
        : t('defaultDeckSelected')
    );
    setIsDeckModalOpen(true);
  }, [selectedChars, results, queryInput, t]);

  const toggleSelectChar = useCallback((char: string) => {
    setSelectedChars((prev) =>
      prev.includes(char) ? prev.filter((c) => c !== char) : [...prev, char]
    );
  }, []);

  const handleTriggerSvgAnim = useCallback(
    (char: string, mode: 'off' | 'once' | 'infinite') => {
      setAnimStateMap((prev) => ({
        ...prev,
        [char]: {
          animKey: (prev[char]?.animKey ?? 0) + 1,
          mode,
        },
      }));
    },
    []
  );

  return (
    <div className="w-full space-y-5 pb-10 animate-in fade-in duration-200">
      {/* Top Search Omnibox Card (clean, leads directly with search bar) */}
      <section className="bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200/90 dark:border-slate-700/80 shadow-xs p-3.5 sm:p-5 space-y-3">
        {feedbackNotice && (
          <div
            role="status"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-800 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800/70 px-3 py-1.5 rounded-xl"
          >
            <Check className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400 shrink-0" />
            <span>{feedbackNotice}</span>
          </div>
        )}

        {/* Main Omnibox Search Form with Grouped Autocomplete */}
        <form
          ref={searchFormRef}
          onSubmit={(e) => {
            e.preventDefault();
            if (hasOmniboxText && activeSuggestIdx >= 0 && autocompleteItems[activeSuggestIdx]) {
              handleSelectAutocomplete(autocompleteItems[activeSuggestIdx]);
              return;
            }
            if (!hasOmniboxText && activeSuggestIdx >= 0 && visibleDropdownHistory[activeSuggestIdx]) {
              handleSelectHistoryItem(visibleDropdownHistory[activeSuggestIdx]);
              return;
            }
            const trimmed = queryInput.trim();
            if (trimmed) {
              recordSearchHistory({ type: 'query', label: trimmed });
            }
            commitQueryToUrl(queryInput, scopeTab === 'all' ? undefined : scopeTab);
          }}
          className="relative flex items-center gap-0"
        >
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            <input
              type="text"
              value={queryInput}
              onFocus={() => setIsInputFocused(true)}
              onChange={(e) => {
                setQueryInput(e.target.value);
                setIsInputFocused(true);
                setActiveSuggestIdx(-1);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  setIsInputFocused(false);
                  setActiveSuggestIdx(-1);
                  return;
                }
                const activeCount = hasOmniboxText
                  ? autocompleteItems.length
                  : visibleDropdownHistory.length;
                if (activeCount === 0) return;
                if (e.key === 'ArrowDown') {
                  e.preventDefault();
                  setActiveSuggestIdx((prev) => (prev + 1) % activeCount);
                } else if (e.key === 'ArrowUp') {
                  e.preventDefault();
                  setActiveSuggestIdx((prev) => (prev <= 0 ? activeCount - 1 : prev - 1));
                }
              }}
              placeholder={t('placeholder')}
              aria-label={t('placeholder')}
              autoComplete="off"
              className="w-full h-11 pl-10 pr-9 text-[14px]! bg-slate-50 dark:bg-slate-900 focus:bg-white dark:focus:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-l-xl rounded-r-none border border-r-0 border-slate-200 dark:border-slate-700/80 focus:outline-none focus:ring-2 focus:ring-teal-700/20 focus:border-teal-700 focus:relative focus:z-10 font-medium transition-all"
            />
            {queryInput && (
              <button
                type="button"
                onClick={() => commitQueryToUrl('')}
                className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-700 rounded-lg absolute right-1.5 top-1/2 -translate-y-1/2 z-10 cursor-pointer transition-colors"
                title={t('common:clear')}
                aria-label={t('common:clear')}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={() => setIsHandwritingOpen(true)}
            className="h-11 px-3 bg-slate-100 dark:bg-slate-800 hover:bg-teal-50 dark:hover:bg-teal-950/60 text-slate-700 dark:text-slate-200 hover:text-teal-800 dark:hover:text-teal-300 border border-l-0 border-slate-200 dark:border-slate-700/80 transition-colors cursor-pointer shrink-0 flex items-center justify-center gap-1.5 text-xs font-semibold whitespace-nowrap"
            title={t('nav:header.handwritingTitle')}
            aria-label={t('nav:header.handwritingTitle')}
          >
            <PenLine className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400 shrink-0" />
            <span className="hidden sm:inline">{t('handwriting')}</span>
          </button>
          <button
            type="submit"
            className="h-11 w-11 sm:w-12 bg-teal-700 hover:bg-teal-800 text-white rounded-r-xl rounded-l-none border border-teal-700 transition-colors cursor-pointer shrink-0 flex items-center justify-center shadow-xs"
            title={t('common:search')}
            aria-label={t('common:search')}
          >
            <Search className="w-4 h-4" />
          </button>

          {showOmniboxHistory && (
            <SearchHistoryDropdown
              items={searchHistory}
              selectedIndex={activeSuggestIdx}
              onSelect={handleSelectHistoryItem}
              onHoverIndex={setActiveSuggestIdx}
              onRemove={(id) => {
                removeSearchHistory(id);
                setActiveSuggestIdx(-1);
              }}
              onClearAll={() => {
                clearSearchHistory();
                setActiveSuggestIdx(-1);
              }}
              className="absolute left-0 right-0 top-full mt-1.5"
            />
          )}

          {isInputFocused && hasOmniboxText && (
            <SearchAutocompleteDropdown
              query={queryInput}
              items={autocompleteItems}
              selectedIndex={activeSuggestIdx}
              isLoadingOnline={isLoadingAutoOnline}
              translatingKeys={translatingAutoKeys}
              onSelect={handleSelectAutocomplete}
              onHoverIndex={setActiveSuggestIdx}
              onSubmitRaw={() => {
                const trimmed = queryInput.trim();
                if (trimmed) {
                  recordSearchHistory({ type: 'query', label: trimmed });
                }
                commitQueryToUrl(queryInput);
              }}
              className="absolute left-0 right-0 top-full mt-1.5"
            />
          )}
        </form>

        <HandwritingSearchModal
          isOpen={isHandwritingOpen}
          onClose={() => setIsHandwritingOpen(false)}
          onSelectKanji={(kanji) => {
            recordSearchHistory({ type: 'kanji', label: kanji });
            commitQueryToUrl(kanji, 'kanji');
          }}
        />

        {/* Scope Tabs (when a query is active) */}
        {urlQuery.trim() && (
          <div className="flex items-center justify-between gap-2 flex-wrap pt-1 border-t border-slate-100 dark:border-slate-800">
            <div className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl border border-slate-200/70 dark:border-slate-700/80 overflow-x-auto">
              <button
                type="button"
                onClick={() => handleSwitchScopeTab('all')}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                  scopeTab === 'all'
                    ? 'bg-white dark:bg-[#131c2e] text-teal-800 dark:text-teal-300 shadow-2xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {t('tabAll')}
              </button>
              <button
                type="button"
                onClick={() => handleSwitchScopeTab('vocab')}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors cursor-pointer whitespace-nowrap inline-flex items-center gap-1.5 ${
                  scopeTab === 'vocab'
                    ? 'bg-white dark:bg-[#131c2e] text-teal-800 dark:text-teal-300 shadow-2xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <BookMarked className="w-3.5 h-3.5 shrink-0" />
                <span>{t('tabWords')}</span>
                <span className="tabular-nums text-[11px] font-semibold opacity-75">
                  ({wordResults.length})
                </span>
              </button>
              <button
                type="button"
                onClick={() => handleSwitchScopeTab('kanji')}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors cursor-pointer whitespace-nowrap inline-flex items-center gap-1.5 ${
                  scopeTab === 'kanji'
                    ? 'bg-white dark:bg-[#131c2e] text-teal-800 dark:text-teal-300 shadow-2xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <PenTool className="w-3.5 h-3.5 shrink-0" />
                <span>{t('tabKanji')}</span>
                <span className="tabular-nums text-[11px] font-semibold opacity-75">
                  ({results.length})
                </span>
              </button>
            </div>

            {isLoadingOnline && (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-teal-700 dark:text-teal-400">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>{t('loadingMore')}</span>
              </span>
            )}
          </div>
        )}

        {/* Vocabulary Filter Toolbar (shown when viewing Vocabulary results) */}
        {urlQuery.trim() && effectiveView === 'vocab' && wordResults.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
            <div className="flex flex-wrap items-center gap-2 max-w-full">
              {/* JLPT Level segmented buttons */}
              <div
                role="group"
                aria-label={t('vocabFilterJlptLabel')}
                className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl border border-slate-200/70 dark:border-slate-700/80 overflow-x-auto max-w-full"
              >
                {VOCAB_LEVEL_FILTERS.map((lv) => (
                  <button
                    key={lv}
                    type="button"
                    onClick={() => setVocabLevelFilter(lv)}
                    className={`px-2.5 py-1 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      vocabLevelFilter === lv
                        ? 'bg-white dark:bg-[#131c2e] text-teal-800 dark:text-teal-300 shadow-2xs font-bold'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {lv === 'all' ? t('common:all') : lv}
                  </button>
                ))}
              </div>

              {/* Part of Speech segmented buttons */}
              <div
                role="group"
                aria-label={t('vocabFilterPosLabel')}
                className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl border border-slate-200/70 dark:border-slate-700/80 overflow-x-auto max-w-full"
              >
                {VOCAB_POS_FILTERS.map((pos) => (
                  <button
                    key={pos.key}
                    type="button"
                    onClick={() => setVocabPosFilter(pos.key)}
                    className={`px-2.5 py-1 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      vocabPosFilter === pos.key
                        ? 'bg-white dark:bg-[#131c2e] text-teal-800 dark:text-teal-300 shadow-2xs font-bold'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {t(pos.labelKey)}
                  </button>
                ))}
              </div>
            </div>

            {hasActiveVocabFilter && (
              <div className="flex items-center gap-2.5 text-xs shrink-0">
                <span className="text-slate-500 dark:text-slate-400 font-medium tabular-nums">
                  {t('vocabShowingFiltered', {
                    filtered: filteredWordResults.length,
                    total: wordResults.length,
                  })}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setVocabLevelFilter('all');
                    setVocabPosFilter('all');
                  }}
                  className="h-8 px-2.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-teal-50 dark:hover:bg-teal-950/60 text-teal-800 dark:text-teal-300 font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors"
                >
                  <RotateCcw className="w-3 h-3 shrink-0" />
                  <span>{t('vocabResetFilters')}</span>
                </button>
              </div>
            )}
          </div>
        )}

        {/* Kanji Filter Toolbar (only shown when viewing Kanji results with an active query) */}
        {urlQuery.trim() && effectiveView === 'kanji' && (
          <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
            {/* Level segmented buttons */}
            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl border border-slate-200/70 dark:border-slate-700/80 overflow-x-auto max-w-full">
              {LEVEL_FILTERS.map((lv) => (
                <button
                  key={lv.key}
                  type="button"
                  onClick={() => {
                    setLevelFilter(lv.key);
                    setVisibleLimit(BATCH_SIZE);
                  }}
                  className={`px-2.5 py-1 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    levelFilter === lv.key
                      ? 'bg-white dark:bg-[#131c2e] text-teal-800 dark:text-teal-300 shadow-2xs font-bold'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {lv.key === 'all'
                    ? t('common:all')
                    : lv.key === 'EXT'
                      ? t('levelExt')
                      : lv.label}
                </button>
              ))}
            </div>

            {/* Secondary options */}
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={strokeFilter}
                onChange={(e) => {
                  setStrokeFilter(e.target.value as NonNullable<SearchFilterOptions['strokeRange']>);
                  setVisibleLimit(BATCH_SIZE);
                }}
                aria-label={t('strokesFilterAria')}
                className="h-9 px-2.5 text-xs font-semibold bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700/80 rounded-xl text-slate-700 dark:text-slate-200 focus:outline-none focus:border-teal-700 cursor-pointer"
              >
                <option value="all">{t('strokesAll')}</option>
                <option value="1-6">{t('strokes1to6')}</option>
                <option value="7-12">{t('strokes7to12')}</option>
                <option value="13+">{t('strokes13plus')}</option>
              </select>

              <button
                type="button"
                onClick={() => setIncludeGrid((v) => !v)}
                className={`h-9 px-2.5 text-xs font-semibold rounded-xl border flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap ${
                  includeGrid
                    ? 'bg-teal-50 dark:bg-teal-950/60 border-teal-600 text-teal-900 dark:text-teal-200'
                    : 'bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border-slate-200 dark:border-slate-700/80 text-slate-600 dark:text-slate-300'
                }`}
                title={t('gridTooltip')}
              >
                <Grid className="w-3.5 h-3.5" />
                <span>{t('kanji:gridToggle')}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setIsSelectMode((v) => !v);
                  if (isSelectMode) setSelectedChars([]);
                }}
                className={`h-9 px-3 text-xs font-semibold rounded-xl border flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap ${
                  isSelectMode
                    ? 'bg-amber-500 text-white border-amber-600'
                    : 'bg-white dark:bg-[#131c2e] hover:bg-teal-50 dark:hover:bg-teal-950/60 text-teal-800 dark:text-teal-300 border-teal-300 dark:border-teal-700/80'
                }`}
              >
                <CheckSquare className="w-3.5 h-3.5" />
                <span>
                  {isSelectMode ? t('selecting') : t('selectForDeck')}
                </span>
                {selectedChars.length > 0 && (
                  <span className="tabular-nums font-bold">({selectedChars.length})</span>
                )}
              </button>
            </div>
          </div>
        )}

        {/* Batch selection action bar when active */}
        {isSelectMode && effectiveView === 'kanji' && (
          <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 bg-amber-50/80 dark:bg-amber-950/40 border border-amber-200/80 dark:border-amber-800/70 rounded-xl text-xs">
            <div className="flex items-center gap-3 text-amber-900 dark:text-amber-200 font-medium">
              <span className="tabular-nums">
                {t('selectedCount', { count: selectedChars.length })}
              </span>
              {visibleResults.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    const visibleChars = visibleResults.map((r) => r.doc.kanji);
                    const allSelected = visibleChars.every((c) => selectedChars.includes(c));
                    setSelectedChars(allSelected ? [] : visibleChars);
                  }}
                  className="underline font-semibold hover:text-amber-950 cursor-pointer"
                >
                  {visibleResults.every((r) => selectedChars.includes(r.doc.kanji))
                    ? t('deselectPage')
                    : t('selectVisible', { count: visibleResults.length })}
                </button>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={selectedChars.length === 0}
                onClick={() => handleSendToPracticePage(selectedChars)}
                className="px-3 py-1.5 bg-white dark:bg-[#131c2e] hover:bg-slate-50 dark:hover:bg-slate-800/70 disabled:opacity-40 text-slate-800 dark:text-slate-100 border border-slate-300 dark:border-slate-600 rounded-lg font-semibold cursor-pointer inline-flex items-center gap-1.5"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{t('sendToPractice')}</span>
              </button>
              <button
                type="button"
                disabled={selectedChars.length === 0}
                onClick={handleOpenAddDeckSelected}
                className="px-3 py-1.5 bg-teal-700 hover:bg-teal-800 disabled:opacity-40 text-white rounded-lg font-bold cursor-pointer inline-flex items-center gap-1.5"
              >
                <FolderPlus className="w-3.5 h-3.5" />
                <span>{t('addToDeck')}</span>
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Main Content Area: Loading / Prompt / Vocab Detail / Kanji Results / Empty */}
      {isLoadingIndex ? (
        <KanjiSearchResultsSkeleton />
      ) : indexError ? (
        <div className="bg-white dark:bg-[#131c2e] rounded-2xl border border-rose-200 dark:border-rose-800/70 p-8 text-center space-y-2">
          <p className="text-sm font-bold text-rose-700 dark:text-rose-400">{indexError}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="px-4 py-2 text-xs font-bold bg-rose-50 dark:bg-rose-950/45 hover:bg-rose-100 text-rose-700 dark:text-rose-400 rounded-xl cursor-pointer"
          >
            {t('common:reloadPage')}
          </button>
        </div>
      ) : !urlQuery.trim() ? (
        /* Zero-State: Compact Typed Recent Search Chips (or minimal prompt when empty) */
        searchHistory.length > 0 ? (
          <section className="bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200/90 dark:border-slate-700/80 shadow-xs p-4 sm:p-5 space-y-3.5">
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100 inline-flex items-center gap-2 min-w-0">
                <Clock className="w-4 h-4 text-slate-400 shrink-0" />
                <span className="truncate">{t('recentTitle')}</span>
                <span className="text-xs font-medium text-slate-400 tabular-nums shrink-0">
                  ({searchHistory.length})
                </span>
              </h2>

              {confirmClearHistory ? (
                <div className="flex items-center gap-2 text-xs shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      clearSearchHistory();
                      setConfirmClearHistory(false);
                      setShowAllHistory(false);
                    }}
                    className="font-bold text-rose-600 dark:text-rose-400 hover:text-rose-800 cursor-pointer whitespace-nowrap"
                  >
                    {t('common:confirmClear')}
                  </button>
                  <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">·</span>
                  <button
                    type="button"
                    onClick={() => setConfirmClearHistory(false)}
                    className="font-medium text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer whitespace-nowrap"
                  >
                    {t('common:cancel')}
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmClearHistory(true)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400 hover:text-rose-600 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5 shrink-0" />
                  <span>{t('common:clearAll')}</span>
                </button>
              )}
            </div>

            <div className="flex flex-wrap gap-2">
              {(showAllHistory ? searchHistory : searchHistory.slice(0, 12)).map((item) => {
                const showReading =
                  item.type === 'word' && item.reading && item.reading !== item.label;
                const typeLabel =
                  item.type === 'word'
                    ? t('historyTypeWord')
                    : item.type === 'kanji'
                      ? t('historyTypeKanji')
                      : t('historyTypeQuery');
                const badgeStyle =
                  item.type === 'word'
                    ? 'bg-teal-100/80 dark:bg-teal-950/80 text-teal-800 dark:text-teal-300'
                    : item.type === 'kanji'
                      ? 'bg-amber-100/85 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300'
                      : 'bg-slate-200/80 dark:bg-slate-800 text-slate-600 dark:text-slate-300';

                return (
                  <div
                    key={item.id}
                    onClick={() => handleSelectHistoryItem(item)}
                    role="button"
                    tabIndex={0}
                    title={item.subtext ? `${item.label} — ${item.subtext}` : item.label}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleSelectHistoryItem(item);
                      }
                    }}
                    className="min-h-[40px] max-w-full sm:max-w-[340px] pl-2.5 pr-1.5 py-1.5 rounded-xl bg-slate-50/90 dark:bg-slate-900/90 hover:bg-teal-50/70 dark:hover:bg-teal-950/50 border border-slate-200/90 dark:border-slate-700/80 hover:border-teal-300 dark:hover:border-teal-700 inline-flex items-center gap-2 cursor-pointer transition-colors group"
                  >
                    <span
                      className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold tracking-tight inline-flex items-center gap-1 whitespace-nowrap shrink-0 ${badgeStyle}`}
                    >
                      {item.type === 'word' ? (
                        <BookMarked className="w-3 h-3 shrink-0" />
                      ) : item.type === 'kanji' ? (
                        <PenTool className="w-3 h-3 shrink-0" />
                      ) : (
                        <Search className="w-3 h-3 shrink-0" />
                      )}
                      <span>{typeLabel}</span>
                    </span>

                    <div className="min-w-0 flex items-baseline gap-1.5">
                      <span
                        className={`text-sm font-bold text-slate-900 dark:text-slate-100 group-hover:text-teal-800 dark:group-hover:text-teal-300 truncate ${
                          item.type !== 'query' ? 'font-kanji' : ''
                        }`}
                      >
                        {item.label}
                      </span>
                      {showReading && (
                        <span className="text-xs text-teal-700 dark:text-teal-400 truncate shrink-0">
                          {item.reading}
                        </span>
                      )}
                      {item.subtext && (
                        <span className="hidden sm:inline text-[11px] text-slate-500 dark:text-slate-400 truncate max-w-[130px]">
                          · {item.subtext}
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        removeSearchHistory(item.id);
                      }}
                      aria-label={t('removeItemAria', { label: item.label })}
                      title={t('removeFromHistory')}
                      className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 shrink-0 cursor-pointer transition-colors"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>

            {searchHistory.length > 12 && (
              <div className="pt-0.5 text-center">
                <button
                  type="button"
                  onClick={() => setShowAllHistory((v) => !v)}
                  className="text-xs font-bold text-teal-700 dark:text-teal-400 hover:text-teal-900 dark:hover:text-teal-200 cursor-pointer tabular-nums"
                >
                  {showAllHistory
                    ? t('collapseList')
                    : t('showAllHistory', { count: searchHistory.length })}
                </button>
              </div>
            )}
          </section>
        ) : (
          <div className="py-10 px-4 text-center space-y-2">
            <Search className="w-5 h-5 mx-auto text-slate-300 dark:text-slate-600" />
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
              {t('emptyHistoryMinimal')}
            </p>
          </div>
        )
      ) : effectiveView === 'vocab' ? (
        /* Vocabulary 2-Column Detail View */
        activeWord && dictCorpus ? (
          <div className="space-y-4">
            <DictionaryWordDetailView
              activeWord={activeWord}
              otherWords={otherWords}
              relatedKanji={results.map((r) => r.doc)}
              kanjiDocMap={dictCorpus.kanjiDocMap}
              isLoadingOnline={isLoadingOnline}
              isTranslatingVi={
                showHanViet &&
                activeWord.meaningsVi.length === 0 &&
                translatingWordKeys.has(makeDictWordKey(activeWord.word, activeWord.reading))
              }
              translatingKeys={translatingWordKeys}
              onSelectWord={handleSelectWordEntry}
              onSaveVocab={(entry) => setVocabModalEntry(entry)}
              onSaveKanji={(doc) => handleOpenAddDeckSingle(doc)}
              onInspectKanji={(doc) => handleOpenPractice(doc)}
            />

            {results.length > 0 && (
              <div className="flex justify-center pt-1">
                <button
                  type="button"
                  onClick={() => handleSwitchScopeTab('kanji')}
                  className="min-h-[40px] px-4 py-2 rounded-xl bg-white dark:bg-[#131c2e] hover:bg-teal-50 dark:hover:bg-teal-950/60 border border-slate-200 dark:border-slate-700/80 hover:border-teal-300 dark:hover:border-teal-700 text-xs font-bold text-teal-800 dark:text-teal-300 inline-flex items-center gap-1.5 cursor-pointer shadow-2xs"
                >
                  <PenTool className="w-3.5 h-3.5" />
                  <span>{t('viewAllRelatedKanji', { count: results.length })}</span>
                </button>
              </div>
            )}
          </div>
        ) : isLoadingOnline ? (
          <KanjiSearchResultsSkeleton />
        ) : wordResults.length > 0 && hasActiveVocabFilter ? (
          <div className="space-y-4">
            <section className="bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200/90 dark:border-slate-700/80 shadow-xs p-10 sm:p-12 text-center space-y-3">
              <h2 className="text-base sm:text-lg font-bold text-slate-800 dark:text-slate-100">
                {t('noFilteredVocabTitle')}
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                {t('noFilteredVocabDesc', { total: wordResults.length })}
              </p>
              <div className="flex items-center justify-center gap-2 flex-wrap pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setVocabLevelFilter('all');
                    setVocabPosFilter('all');
                  }}
                  className="px-4 py-2 bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold rounded-xl cursor-pointer transition-colors"
                >
                  {t('resetFilters')}
                </button>
              </div>
            </section>
          </div>
        ) : (
          <section className="bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200/90 dark:border-slate-700/80 shadow-xs p-10 sm:p-14 text-center space-y-3">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700/80 flex items-center justify-center font-kanji text-2xl text-slate-500 dark:text-slate-400">
              無
            </div>
            <h2 className="text-base sm:text-lg font-bold text-slate-800 dark:text-slate-100">
              {t('noVocabTitle', { query: urlQuery.trim() })}
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
              {t('noVocabDesc')}
            </p>
            {results.length > 0 && (
              <button
                type="button"
                onClick={() => handleSwitchScopeTab('kanji')}
                className="px-4 py-2 bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold rounded-xl cursor-pointer transition-colors"
              >
                {t('viewKanjiResults', { count: results.length })}
              </button>
            )}
          </section>
        )
      ) : results.length === 0 ? (
        /* No Result State (Kanji) */
        <section className="bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200/90 dark:border-slate-700/80 shadow-xs p-10 sm:p-14 text-center space-y-3">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700/80 flex items-center justify-center font-kanji text-2xl text-slate-500 dark:text-slate-400">
            無
          </div>
          <h2 className="text-base sm:text-lg font-bold text-slate-800 dark:text-slate-100">
            {t('noKanjiTitle', { query: urlQuery.trim() })}
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            {t('noKanjiDesc')}
          </p>
          <div className="flex items-center justify-center gap-2 flex-wrap">
            {(levelFilter !== 'all' || strokeFilter !== 'all') && (
              <button
                type="button"
                onClick={() => {
                  setLevelFilter('all');
                  setStrokeFilter('all');
                }}
                className="px-4 py-2 bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold rounded-xl cursor-pointer transition-colors"
              >
                {t('resetFilters')}
              </button>
            )}
            {wordResults.length > 0 && (
              <button
                type="button"
                onClick={() => handleSwitchScopeTab('vocab')}
                className="px-4 py-2 bg-white dark:bg-[#131c2e] hover:bg-teal-50 dark:hover:bg-teal-950/60 text-teal-800 dark:text-teal-300 border border-teal-300 dark:border-teal-700/80 text-xs font-bold rounded-xl cursor-pointer transition-colors"
              >
                {t('viewVocabResults', { count: wordResults.length })}
              </button>
            )}
          </div>
        </section>
      ) : (
        /* Kanji Results List */
        <section className="space-y-3">
          {/* Quick Compound Words Strip when viewing a Kanji */}
          {wordResults.length > 0 && (
            <div className="bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200/90 dark:border-slate-700/80 p-3.5 sm:p-4 space-y-2.5 shadow-2xs">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 inline-flex items-center gap-1.5">
                  <BookMarked className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
                  <span>{t('wordsContaining', { query: urlQuery.trim() })}</span>
                </h3>
                <button
                  type="button"
                  onClick={() => handleSwitchScopeTab('vocab')}
                  className="text-xs font-bold text-teal-700 dark:text-teal-400 hover:text-teal-900 dark:hover:text-teal-200 cursor-pointer whitespace-nowrap"
                >
                  {t('viewDetailsCount', { count: wordResults.length })}
                </button>
              </div>
              <div className="flex items-stretch gap-2 overflow-x-auto pb-1">
                {wordResults.slice(0, 8).map((w) => (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => handleSelectWordEntry(w)}
                    className="min-w-[138px] max-w-[180px] shrink-0 text-left px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 hover:bg-teal-50 dark:hover:bg-teal-950/60 border border-slate-200/80 dark:border-slate-700/80 hover:border-teal-300 dark:hover:border-teal-700 transition-colors cursor-pointer"
                  >
                    <div className="flex items-baseline gap-1.5">
                      <span className="font-kanji text-sm font-extrabold text-slate-900 dark:text-slate-100 truncate">
                        {w.word}
                      </span>
                      {w.reading && w.reading !== w.word && (
                        <span className="text-[11px] text-teal-700 dark:text-teal-400 truncate">
                          {w.reading}
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-slate-600 dark:text-slate-300 truncate mt-0.5">
                      {!showHanViet
                        ? w.sensesEn[0]?.glosses.slice(0, 2).join(', ') || w.meaningsEn?.slice(0, 2).join(', ') || ''
                        : w.meaningsVi[0] || w.sensesEn[0]?.glosses.slice(0, 2).join(', ') || ''}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
          {/* Result Summary Metadata */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-slate-500 dark:text-slate-400">
            <div className="tabular-nums">
              <strong className="text-teal-800 dark:text-teal-300 font-bold">
                {t('foundSummary', { total: results.length })}
              </strong>
              <span aria-hidden="true"> · </span>
              <span>{t('showingCount', { count: visibleResults.length })}</span>
              <span className="hidden sm:inline text-slate-400">
                {' '}· {t('clickToPracticeHint')}
              </span>
            </div>
            {selectedCompareKanji.length > 0 && (
              <button
                type="button"
                onClick={() => navigate(toLocalePath('/compare'))}
                className="text-teal-800 dark:text-teal-300 hover:text-teal-950 font-semibold underline cursor-pointer inline-flex items-center gap-1"
              >
                <Columns3 className="w-3.5 h-3.5" />
                <span>{t('compareSelected', { count: selectedCompareKanji.length })}</span>
              </button>
            )}
          </div>

          {/* 1 Card Per Row Full-Width List */}
          <div className="space-y-2.5" ref={menuWrapperRef}>
            {visibleResults.map((result, idx) => {
              const { doc, matchedTerms } = result;
              const isSelected = selectedChars.includes(doc.kanji);
              const isCopied = copiedChar === doc.kanji;
              const isDownloading = downloadingChar === doc.kanji;
              const isMenuOpen = openMenuChar === doc.kanji;
              const isInCompare = selectedCompareKanji.includes(doc.kanji);

              const animState = animStateMap[doc.kanji] || { animKey: 0, mode: 'off' };
              const staticEx = staticSentences[doc.kanji]?.[0];
              const dictEx = doc.examples?.[0];
              const hex = (doc.kanji.codePointAt(0) ?? doc.kanji.charCodeAt(0))
                .toString(16)
                .toLowerCase()
                .padStart(5, '0');
              const svgUrl = `https://cdn.jsdelivr.net/gh/kanjivg/kanjivg/kanji/${hex}.svg`;

              return (
                <article
                  key={doc.kanji}
                  className={`bg-white dark:bg-[#131c2e] rounded-2xl border transition-all p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center gap-3.5 sm:gap-4 relative ${
                    isSelected
                      ? 'border-teal-600 ring-2 ring-teal-600/15'
                      : 'border-slate-200/90 dark:border-slate-700/80 hover:border-slate-300 dark:hover:border-slate-600 shadow-2xs'
                  }`}
                >
                  {/* Left: Checkbox (when selecting), Index/Level/Strokes, Big Kanji + Han-Viet, and SVG */}
                  <div className="flex items-center gap-3 sm:gap-4 shrink-0">
                    {isSelectMode && (
                      <button
                        type="button"
                        onClick={() => toggleSelectChar(doc.kanji)}
                        className="p-1 text-slate-400 hover:text-teal-700 dark:hover:text-teal-300 cursor-pointer shrink-0"
                        aria-label={t('selectCharAria', { char: doc.kanji })}
                      >
                        {isSelected ? (
                          <CheckSquare className="w-5 h-5 text-teal-700 dark:text-teal-400" />
                        ) : (
                          <Square className="w-5 h-5" />
                        )}
                      </button>
                    )}

                    {/* Index, Level & Stroke count */}
                    <div className="w-12 sm:w-14 shrink-0 text-left tabular-nums space-y-0.5">
                      <div className="text-[11px] font-bold text-slate-400">#{idx + 1}</div>
                      <div className="text-xs font-bold text-teal-800 dark:text-teal-300">
                        {doc.level === 'EXT' ? t('levelExtShort') : doc.level}
                      </div>
                      {doc.strokeCount > 0 && (
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          {t('common:strokeCountShort', { count: doc.strokeCount })}
                        </div>
                      )}
                    </div>

                    {/* Large Kanji + (Han-Viet in VI only) */}
                    <button
                      type="button"
                      onClick={() => handleOpenPractice(doc)}
                      className="w-20 sm:w-24 shrink-0 text-center group cursor-pointer rounded-xl py-1 hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors"
                      title={t('inspectKanjiTitle', { char: doc.kanji })}
                    >
                      <div className="font-kanji font-bold text-4xl sm:text-5xl text-slate-900 dark:text-slate-100 group-hover:text-teal-800 dark:group-hover:text-teal-300 leading-none transition-colors">
                        {doc.kanji}
                      </div>
                      {showHanViet && (
                        <div className="mt-1.5 text-xs font-extrabold tracking-wide text-teal-800 dark:text-teal-300 truncate px-1">
                          {doc.hanViet ? (
                            <HighlightedVietnameseText
                              text={doc.hanViet}
                              matchedTerms={matchedTerms}
                            />
                          ) : (
                            '—'
                          )}
                        </div>
                      )}
                    </button>

                    {/* SVG Stroke Preview Box */}
                    <div className="relative w-20 h-20 sm:w-24 sm:h-24 shrink-0 rounded-xl border border-slate-200/90 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-900 flex items-center justify-center group">
                      <button
                        type="button"
                        onClick={() => handleOpenPractice(doc)}
                        className="w-full h-full p-2 flex items-center justify-center cursor-pointer relative"
                        title={t('inspectKanjiTitle', { char: doc.kanji })}
                        aria-label={t('strokeOrderAria', { char: doc.kanji })}
                      >
                        {includeGrid && <KanjiGridOverlay />}
                        <KanjiSvgView
                          svgUrl={svgUrl}
                          kanji={doc.kanji}
                          loopMode={animState.mode}
                          animKey={animState.animKey}
                          className="w-full h-full object-contain relative z-10"
                        />
                      </button>

                      {/* Small inline stroke replay button */}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleTriggerSvgAnim(
                            doc.kanji,
                            animState.mode === 'once' ? 'infinite' : 'once'
                          );
                        }}
                        className="absolute -bottom-1.5 -right-1.5 w-6 h-6 rounded-full bg-white dark:bg-[#131c2e] border border-slate-200 dark:border-slate-700/80 shadow-xs text-slate-500 dark:text-slate-400 hover:text-teal-700 dark:hover:text-teal-300 hover:border-teal-300 dark:hover:border-teal-700 flex items-center justify-center cursor-pointer z-20"
                        title={animState.mode === 'infinite' ? t('replayLoopTitle') : t('replayOnceTitle')}
                        aria-label={t('replayStrokeAria', { char: doc.kanji })}
                      >
                        {animState.mode === 'infinite' ? (
                          <Repeat1 className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
                        ) : animState.mode === 'once' ? (
                          <RotateCcw className="w-3 h-3 text-teal-700 dark:text-teal-400" />
                        ) : (
                          <PlayCircle className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Middle: Meanings (highlighted), Readings (unboxed), and Example snippet */}
                  <div className="flex-1 min-w-0 space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => handleOpenPractice(doc)}
                        className="text-left text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100 hover:text-teal-800 dark:hover:text-teal-300 transition-colors cursor-pointer leading-snug"
                      >
                        <HighlightedVietnameseText
                          text={
                            !showHanViet
                              ? (doc.meaningsEn && doc.meaningsEn.length > 0
                                  ? doc.meaningsEn
                                  : getEnglishMeaningsSync(doc.kanji)
                                )
                                  .slice(0, 4)
                                  .join(' · ') || doc.kanji
                              : doc.meanings.slice(0, 4).join(' · ') || doc.hanViet || doc.kanji
                          }
                          matchedTerms={matchedTerms}
                        />
                      </button>
                    </div>

                    {/* Readings & Radical as clean unboxed metadata */}
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-600 dark:text-slate-300">
                      {doc.on.length > 0 && (
                        <span>
                          <span className="font-semibold text-slate-400">On:</span>{' '}
                          <span className="font-kanji text-slate-800 dark:text-slate-100">
                            {doc.on.slice(0, 4).join('、')}
                          </span>
                        </span>
                      )}
                      {doc.on.length > 0 && doc.kun.length > 0 && (
                        <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">
                          ·
                        </span>
                      )}
                      {doc.kun.length > 0 && (
                        <span>
                          <span className="font-semibold text-slate-400">Kun:</span>{' '}
                          <span className="font-kanji text-slate-800 dark:text-slate-100">
                            {doc.kun.slice(0, 4).join('、')}
                          </span>
                        </span>
                      )}
                      {doc.radical && (
                        <>
                          <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">
                            ·
                          </span>
                          <span className="text-slate-500 dark:text-slate-400">
                            {t('radicalLabel', { radical: doc.radical })}
                          </span>
                        </>
                      )}
                    </div>

                    {/* Optional Compact Example Line (0ms static sentence or compound) */}
                    {showHanViet && (staticEx || dictEx) && (
                      <div className="pt-1 flex items-start gap-1.5 text-xs text-slate-600 dark:text-slate-300">
                        <button
                          type="button"
                          onClick={() => speakJapanese(staticEx ? staticEx.jp : dictEx!.word)}
                          className="p-1 text-slate-400 hover:text-teal-700 dark:hover:text-teal-300 hover:bg-teal-50 dark:hover:bg-teal-950/60 rounded-md transition-colors cursor-pointer shrink-0 -mt-0.5"
                          title={t('common:listen')}
                          aria-label={t('common:listen')}
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                        </button>
                        {staticEx ? (
                          <div className="min-w-0 leading-relaxed">
                            <span className="font-kanji font-medium text-slate-800 dark:text-slate-100">
                              {staticEx.jp}
                            </span>
                            {staticEx.kana && (
                              <span className="font-kanji text-teal-800/80 dark:text-teal-300 ml-1.5">
                                ({staticEx.kana})
                              </span>
                            )}
                            <span className="text-slate-400 mx-1.5">—</span>
                            <span className="text-slate-600 dark:text-slate-300">{staticEx.vi}</span>
                          </div>
                        ) : dictEx ? (
                          <div className="min-w-0 leading-relaxed">
                            <span className="font-kanji font-semibold text-slate-800 dark:text-slate-100">
                              {dictEx.word}
                            </span>
                            <span className="font-kanji text-teal-800/80 dark:text-teal-300 ml-1.5">
                              [{dictEx.reading}]
                            </span>
                            <span className="text-slate-400 mx-1.5">—</span>
                            <span className="text-slate-600 dark:text-slate-300">{dictEx.meaning}</span>
                          </div>
                        ) : null}
                      </div>
                    )}
                  </div>

                  {/* Right: 2 Icon-Only Action Buttons + 3-Vertical-Dots Menu */}
                  <div className="flex items-center justify-end gap-1 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100 dark:border-slate-800">
                    {/* 1. Icon-only Copy Character to Clipboard */}
                    <button
                      type="button"
                      onClick={() => handleCopyKanjiChar(doc.kanji)}
                      className={`w-9 h-9 rounded-xl border flex items-center justify-center transition-colors cursor-pointer ${
                        isCopied
                          ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-300 text-emerald-700 dark:text-emerald-400'
                          : 'bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border-slate-200/90 dark:border-slate-700/80 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                      }`}
                      title={t('copyCharTitle', { char: doc.kanji })}
                      aria-label={t('copyCharAria', { char: doc.kanji })}
                    >
                      {isCopied ? (
                        <Check className="w-4 h-4" />
                      ) : (
                        <Copy className="w-4 h-4" />
                      )}
                    </button>

                    {/* 2. Icon-only Download PNG Stroke Image */}
                    <button
                      type="button"
                      disabled={isDownloading}
                      onClick={() => handleDownloadRowPng(doc, idx)}
                      className="w-9 h-9 rounded-xl border bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border-slate-200/90 dark:border-slate-700/80 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white disabled:opacity-50 flex items-center justify-center transition-colors cursor-pointer"
                      title={t('downloadPngTitle', { char: doc.kanji })}
                      aria-label={t('downloadPngAria', { char: doc.kanji })}
                    >
                      {isDownloading ? (
                        <Loader2 className="w-4 h-4 animate-spin text-teal-700 dark:text-teal-400" />
                      ) : (
                        <Download className="w-4 h-4" />
                      )}
                    </button>

                    {/* 3. Vertical 3-Dots Dropdown Menu for Add to Deck & Extensible Options */}
                    <div className="relative">
                      <button
                        type="button"
                        onClick={() =>
                          setOpenMenuChar((curr) => (curr === doc.kanji ? null : doc.kanji))
                        }
                        className={`w-9 h-9 rounded-xl border flex items-center justify-center transition-colors cursor-pointer ${
                          isMenuOpen
                            ? 'bg-teal-700 border-teal-800 text-white'
                            : 'bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border-slate-200/90 dark:border-slate-700/80 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                        }`}
                        title={t('moreOptionsTitle')}
                        aria-label={t('moreOptionsAria', { char: doc.kanji })}
                        aria-expanded={isMenuOpen}
                        aria-haspopup="menu"
                      >
                        <MoreVertical className="w-4 h-4" />
                      </button>

                      {isMenuOpen && (
                        <div
                          role="menu"
                          className="absolute right-0 mt-1.5 w-56 bg-white dark:bg-[#131c2e] rounded-xl border border-slate-200 dark:border-slate-700/80 shadow-lg py-1.5 z-40 animate-in fade-in zoom-in-95 duration-100"
                        >
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => handleOpenAddDeckSingle(doc)}
                            className="w-full px-3.5 py-2.5 text-left text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-teal-50 dark:hover:bg-teal-950/60 hover:text-teal-800 dark:hover:text-teal-300 flex items-center gap-2.5 cursor-pointer"
                          >
                            <FolderPlus className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0" />
                            <span>{t('addToDeck')}</span>
                          </button>

                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              setOpenMenuChar(null);
                              handleOpenPractice(doc);
                            }}
                            className="w-full px-3.5 py-2.5 text-left text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-white flex items-center gap-2.5 cursor-pointer"
                          >
                            <PenTool className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" />
                            <span>{t('inspectAndPractice')}</span>
                          </button>

                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => handleSendToPracticePage([doc.kanji])}
                            className="w-full px-3.5 py-2.5 text-left text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-white flex items-center gap-2.5 cursor-pointer"
                          >
                            <Send className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" />
                            <span>{t('sendToWritingPad')}</span>
                          </button>

                          <div className="my-1 border-t border-slate-100 dark:border-slate-800" />

                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              toggleCompareKanji(doc.kanji);
                              setOpenMenuChar(null);
                              showTempNotice(
                                isInCompare
                                  ? t('removedCompareNotice', { char: doc.kanji })
                                  : t('addedCompareNotice', { char: doc.kanji })
                              );
                            }}
                            className="w-full px-3.5 py-2.5 text-left text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-white flex items-center justify-between gap-2 cursor-pointer"
                          >
                            <span className="flex items-center gap-2.5">
                              <Columns3 className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" />
                              <span>
                                {isInCompare ? t('removeFromCompare') : t('addToCompare')}
                              </span>
                            </span>
                            {isInCompare && <Check className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />}
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          {/* Load More Pagination */}
          {visibleResults.length < results.length && (
            <div className="pt-2 text-center">
              <button
                type="button"
                onClick={() => setVisibleLimit((prev) => prev + BATCH_SIZE)}
                className="px-5 py-2.5 bg-white dark:bg-[#131c2e] hover:bg-slate-50 dark:hover:bg-slate-800/70 border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200 text-xs sm:text-[13px] font-bold rounded-xl shadow-2xs transition-colors cursor-pointer tabular-nums"
              >
                {t('loadMore', {
                  batch: Math.min(BATCH_SIZE, results.length - visibleResults.length),
                  remaining: results.length - visibleResults.length,
                })}
              </button>
            </div>
          )}
        </section>
      )}

      {/* Add to Deck Modal (Shared with KanjiByLevelPage) */}
      <AddKanjiToDeckModal
        isOpen={isDeckModalOpen}
        entries={deckModalEntries}
        suggestedDeckName={suggestedDeckName}
        onClose={() => setIsDeckModalOpen(false)}
        onSuccess={({ addedCount, folderName }) => {
          showTempNotice(t('addedDeckNotice', { count: addedCount, folderName }));
          setIsSelectMode(false);
          setSelectedChars([]);
        }}
      />

      {/* Quick Save Vocabulary Card Modal (/vocab) */}
      <QuickSaveVocabModal
        isOpen={Boolean(vocabModalEntry)}
        entry={vocabModalEntry}
        onClose={() => setVocabModalEntry(null)}
        onSaved={({ folderName, created }) => {
          showTempNotice(
            created
              ? t('savedVocabNotice', { folderName })
              : t('updatedVocabNotice', { folderName })
          );
        }}
      />
    </div>
  );
};
