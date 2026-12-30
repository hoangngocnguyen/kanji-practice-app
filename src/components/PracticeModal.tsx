import React, { useRef, useState, useEffect, useCallback, useMemo } from 'react';
import {
  X,
  Copy,
  Download,
  RefreshCw,
  Volume2,
  BookOpen,
  BookMarked,
  PlayCircle,
  PenTool,
  Layers3,
  Award,
  CheckCircle2,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Target,
  MessageSquareQuote,
  Ghost,
  Lightbulb,
  Undo2,
  SkipForward,
  Grid3X3,
  EyeOff,
  ExternalLink
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { getKanjiCanonicalPath } from '../utils/seoSlug';
import { KanjiItem, KanjiDetail } from '../types/kanji';
import { StrokeAnimation, adaptStrokeColorForTheme } from './StrokeAnimation';
import { useTheme } from '../context/ThemeContext';
import { useTranslation } from 'react-i18next';
import { useLocale } from '../context/LocaleContext';
import { getEnglishMeaningsSync, preloadEnglishMeanings } from '../services/kanjiEnService';
import {
  getFullKanjiDetail,
  getQuickLocalKanjiDetails,
  mergeKanjiDetails,
  enrichCompoundExamplesVietnamese,
  updateCachedKanjiExamples,
} from '../utils/kanjiApi';
import { extractUniqueKanji, isKanjiChar } from '../utils/kanji';
import { SINO_VIETNAMESE_MAP, getKanjiInfo } from '../data/kanjiDictionary';
import { speakJapanese } from '../utils/speech';
import { getJlptBadgeClass } from '../utils/colorUtils';
import { fetchKanjiSvg, saveKanjiSvgToCache } from '../utils/kanji';
import { KanjiGridOverlay } from './KanjiGridOverlay';
import { KanjiRadicalTree } from './KanjiRadicalTree';
import { MnemonicStoryCard } from './MnemonicStoryCard';
import { PracticeDecoderPanel } from './PracticeDecoderPanel';
import { getKanjiDecomposition } from '../data/radicalsData';
import { fetchAndDecomposeKanji } from '../utils/kanjiSubElementParser';
import { KanjiDecomposition } from '../types/radical';
import { KanjiSvgView } from './KanjiSvgView';
import { StrokeHintGuide } from './StrokeHintGuide';
import { RadicalChunkBar, RadicalChunkToast } from './RadicalChunkBar';
import {
  evaluateUserStroke,
  Point,
  StrokeEvaluationResult,
} from '../utils/strokeMatcher';
import {
  CHUNK_NOTICE_DURATION_MS,
  parsePracticeKanjiSvg,
  getRadicalChunkColor,
  findNewlyCompletedChunk,
  formatChunkFormula,
  PracticeStrokeMeta,
  RadicalChunk,
} from '../utils/kanjiStrokeMeta';
import {
  getStaticSentencesForKanji,
  loadKanjiSentencesStatic,
  formatTatoebaFuriganaPlain,
  KanjiExampleSentence,
} from '../services/kanjiLevelService';
import {
  recordKanjiMistake,
  recordKanjiSuccess,
} from '../services/mistakeBankService';

const STACK_Z_CLASSES = ['z-[70]', 'z-[80]', 'z-[90]', 'z-[100]'];

interface PracticeModalProps {
  item: KanjiItem | null;
  kanjiList?: KanjiItem[];
  onNavigateKanji?: (item: KanjiItem) => void;
  showGrid?: boolean;
  onToggleGrid?: (show: boolean) => void;
  onClose: () => void;
  onCopyImage: (item: KanjiItem) => void;
  onDownloadPng: (item: KanjiItem) => void;
  onSelectKanji?: (char: string) => void;
  onDetailLoaded?: (kanji: string, detail: KanjiDetail) => void;
  stackDepth?: number;
}

type TabType = 'animation' | 'dictionary' | 'radicals' | 'practice';

export const PracticeModal: React.FC<PracticeModalProps> = ({
  item,
  kanjiList,
  onNavigateKanji,
  showGrid = false,
  onToggleGrid,
  onClose,
  onCopyImage,
  onDownloadPng,
  onSelectKanji,
  onDetailLoaded,
  stackDepth = 0,
}) => {
  const { isEn, toLocalePath } = useLocale();
  const { t } = useTranslation(['kanji', 'common']);
  const [activeTab, setActiveTab] = useState<TabType>('animation');
  const [enMeaningsReady, setEnMeaningsReady] = useState<boolean>(false);

  useEffect(() => {
    if (!isEn) return;
    let mounted = true;
    preloadEnglishMeanings()
      .then(() => {
        if (mounted) setEnMeaningsReady(true);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, [isEn]);
  const [detail, setDetail] = useState<KanjiDetail | null>(null);
  const [decomposition, setDecomposition] = useState<KanjiDecomposition | null>(null);
  const [exampleSentences, setExampleSentences] = useState<KanjiExampleSentence[]>([]);
  const [nestedKanjiItem, setNestedKanjiItem] = useState<KanjiItem | null>(null);
  const [isTranslatingExamples, setIsTranslatingExamples] = useState(false);
  const bodyScrollRef = useRef<HTMLDivElement | null>(null);
  const onDetailLoadedRef = useRef(onDetailLoaded);
  onDetailLoadedRef.current = onDetailLoaded;

  useEffect(() => {
    if (bodyScrollRef.current) {
      bodyScrollRef.current.scrollTop = 0;
    }
  }, [item?.kanji, activeTab]);

  const openNestedKanji = useCallback(
    (char: string) => {
      if (!isKanjiChar(char)) return;
      if (stackDepth >= 4) {
        if (onSelectKanji) onSelectKanji(char);
        return;
      }
      const created = extractUniqueKanji(char)[0];
      if (!created) return;
      setNestedKanjiItem(created);
    },
    [stackDepth, onSelectKanji]
  );

  // Canvas drawing state
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const { isDark } = useTheme();
  const [penColor, setPenColor] = useState('#0f766e');

  // Stroke Order & Direction Verification State
  const [practiceSubMode, setPracticeSubMode] = useState<'guided' | 'blind' | 'free'>('guided');
  const [showGhostGuide, setShowGhostGuide] = useState<boolean>(true);
  const [showHintStroke, setShowHintStroke] = useState<boolean>(false);
  const [isAutoHintActive, setIsAutoHintActive] = useState<boolean>(false);
  const [showStartMarker, setShowStartMarker] = useState<boolean>(true);
  const [localShowGrid, setLocalShowGrid] = useState<boolean>(showGrid);
  const [isWrongFlash, setIsWrongFlash] = useState<boolean>(false);
  const [practiceStrokes, setPracticeStrokes] = useState<PracticeStrokeMeta[]>([]);
  const [practiceChunks, setPracticeChunks] = useState<RadicalChunk[]>([]);
  const [highlightedChunkIdx, setHighlightedChunkIdx] = useState<number | null>(null);
  const [completedChunkNotice, setCompletedChunkNotice] = useState<RadicalChunk | null>(null);
  const [currentStrokeIdx, setCurrentStrokeIdx] = useState<number>(0);
  const [completedStrokeIndices, setCompletedStrokeIndices] = useState<number[]>([]);
  const [strokeScores, setStrokeScores] = useState<number[]>([]);
  const [lastEvaluation, setLastEvaluation] = useState<StrokeEvaluationResult | null>(null);
  const [isPracticeFinished, setIsPracticeFinished] = useState<boolean>(false);
  const [strokeStartPoints, setStrokeStartPoints] = useState<Point[]>([]);

  // User drawn points of current stroke & cancelable timers
  const userPointsRef = useRef<Point[]>([]);
  const failClearTimerRef = useRef<number | null>(null);
  const chunkNoticeTimerRef = useRef<number | null>(null);
  const consecutiveWritingFailsRef = useRef<number>(0);
  const hadWritingFailOnCharRef = useRef<boolean>(false);

  useEffect(() => {
    setLocalShowGrid(showGrid);
  }, [showGrid]);

  const effectiveShowGrid = onToggleGrid ? showGrid : localShowGrid;
  const handleTogglePracticeGrid = () => {
    const nextVal = !effectiveShowGrid;
    setLocalShowGrid(nextVal);
    onToggleGrid?.(nextVal);
  };

  const clearChunkNotice = useCallback(() => {
    if (chunkNoticeTimerRef.current) {
      window.clearTimeout(chunkNoticeTimerRef.current);
      chunkNoticeTimerRef.current = null;
    }
    setCompletedChunkNotice(null);
  }, []);

  const showChunkCompleteNotice = useCallback((chunk: RadicalChunk) => {
    if (chunkNoticeTimerRef.current) {
      window.clearTimeout(chunkNoticeTimerRef.current);
    }
    setCompletedChunkNotice(chunk);
    chunkNoticeTimerRef.current = window.setTimeout(() => {
      setCompletedChunkNotice(null);
      chunkNoticeTimerRef.current = null;
    }, CHUNK_NOTICE_DURATION_MS);
  }, []);

  const clearFailTimer = useCallback(() => {
    if (failClearTimerRef.current) {
      window.clearTimeout(failClearTimerRef.current);
      failClearTimerRef.current = null;
    }
  }, []);

  // Clear canvas helper
  const clearCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  }, []);

  const resetPracticeTest = useCallback(() => {
    clearFailTimer();
    clearChunkNotice();
    setHighlightedChunkIdx(null);
    setCurrentStrokeIdx(0);
    setCompletedStrokeIndices([]);
    setStrokeScores([]);
    setLastEvaluation(null);
    setIsPracticeFinished(false);
    setShowHintStroke(false);
    setIsAutoHintActive(false);
    setIsWrongFlash(false);
    consecutiveWritingFailsRef.current = 0;
    hadWritingFailOnCharRef.current = false;
    userPointsRef.current = [];
    clearCanvas();
  }, [clearCanvas, clearChunkNotice, clearFailTimer]);

  const switchPracticeMode = useCallback(
    (nextMode: 'guided' | 'blind' | 'free') => {
      clearFailTimer();
      clearChunkNotice();
      setHighlightedChunkIdx(null);
      setIsWrongFlash(false);
      setPracticeSubMode(nextMode);
      if (nextMode === 'guided') {
        resetPracticeTest();
        setShowGhostGuide(true);
        setShowStartMarker(true);
      } else if (nextMode === 'blind') {
        resetPracticeTest();
        setShowGhostGuide(false);
        setShowStartMarker(false);
      } else {
        setLastEvaluation(null);
        setShowHintStroke(false);
        setIsAutoHintActive(false);
        userPointsRef.current = [];
        clearCanvas();
      }
    },
    [clearCanvas, clearChunkNotice, clearFailTimer, resetPracticeTest]
  );

  const lastKanjiRef = useRef<string | null>(null);

  useEffect(() => {
    if (!item) {
      lastKanjiRef.current = null;
      return;
    }

    const isKanjiChanged = lastKanjiRef.current !== item.kanji;
    lastKanjiRef.current = item.kanji;

    if (isKanjiChanged) {
      setActiveTab('animation');
      setNestedKanjiItem(null);
      resetPracticeTest();
      setShowGhostGuide(practiceSubMode !== 'blind');
      setShowStartMarker(practiceSubMode === 'guided');
    }
    // Seed immediately with any catalog detail already attached to item
    setDetail(item.detail || null);

    let isMounted = true;
    const targetKanji = item.kanji;
    const itemDetailFallback = item.detail;

    // Seed nhanh từ dữ liệu cục bộ nếu mở popup chồng lớp từ từ ghép
    getQuickLocalKanjiDetails([targetKanji])
      .then((quickMap) => {
        if (isMounted && quickMap[targetKanji]) {
          setDetail((prev) => mergeKanjiDetails(prev, quickMap[targetKanji]) || quickMap[targetKanji]);
        }
      })
      .catch(() => {});

    getFullKanjiDetail(targetKanji)
      .then(async (res) => {
        if (!isMounted || !res) return;
        const merged = mergeKanjiDetails(res, itemDetailFallback) || res;
        setDetail((prev) => mergeKanjiDetails(merged, prev) || merged);
        onDetailLoadedRef.current?.(targetKanji, merged);

        if (merged.examples && merged.examples.length > 0) {
          setIsTranslatingExamples(true);
          try {
            const translatedExamples = await enrichCompoundExamplesVietnamese(merged.examples);
            if (!isMounted) return;
            updateCachedKanjiExamples(targetKanji, translatedExamples);
            const enrichedDetail: KanjiDetail = {
              ...merged,
              examples: translatedExamples,
            };
            setDetail((prev) =>
              prev ? { ...prev, examples: translatedExamples } : enrichedDetail
            );
            onDetailLoadedRef.current?.(targetKanji, enrichedDetail);
          } finally {
            if (isMounted) setIsTranslatingExamples(false);
          }
        }
      })
      .catch(() => {});

    // Load pre-bundled static sentences instantaneously (0ms once JSON is cached)
    const immediateEx = getStaticSentencesForKanji(item.kanji, 4);
    setExampleSentences(immediateEx);
    if (immediateEx.length === 0) {
      loadKanjiSentencesStatic()
        .then(() => {
          if (isMounted) {
            setExampleSentences(getStaticSentencesForKanji(item.kanji, 4));
          }
        })
        .catch(() => {});
    }

    return () => {
      isMounted = false;
    };
  }, [item]);

  // Load SVG strokes for interactive guided practice
  useEffect(() => {
    if (!item) return;

    let isCancelled = false;
    setPracticeStrokes([]);
    setPracticeChunks([]);
    setStrokeStartPoints([]);

    async function loadStrokesForPractice() {
      try {
        const text = await fetchKanjiSvg(item!.svgUrl, item!.hex);
        if (isCancelled) return;
        saveKanjiSvgToCache(item!.svgUrl, text);

        const parsed = parsePracticeKanjiSvg(text, item!.kanji, 'p-stroke');
        setPracticeStrokes(parsed.strokes);
        setPracticeChunks(parsed.chunks);
        setStrokeStartPoints(parsed.strokes.map((s) => s.startPoint));
      } catch (err) {
        console.error('Failed to load strokes for practice test:', err);
      }
    }

    loadStrokesForPractice();

    return () => {
      isCancelled = true;
    };
  }, [item]);

  useEffect(() => {
    if (!item) return;

    let isMounted = true;
    // Set immediate initial local fallback
    setDecomposition(getKanjiDecomposition(item.kanji, detail?.hanViet));

    // Fetch full KanjiVG SVG decomposition online for 100% complete coverage
    fetchAndDecomposeKanji(item.kanji, detail?.hanViet)
      .then((res) => {
        if (isMounted) {
          setDecomposition(res);
        }
      })
      .catch(() => {});

    return () => {
      isMounted = false;
    };
  }, [item, detail?.hanViet]);

  // Navigation indexing across active Kanji list
  const currentIndex =
    kanjiList && item
      ? kanjiList.findIndex((k) => k.kanji === item.kanji || k.hex === item.hex)
      : -1;
  const hasPrev = currentIndex > 0;
  const hasNext = kanjiList && currentIndex >= 0 && currentIndex < kanjiList.length - 1;

  // Compute ~5 Kanji items centered around current item for quick navigation carousel
  const surroundingKanjiWindow = useMemo(() => {
    if (!kanjiList || kanjiList.length === 0 || currentIndex < 0) return [];

    const maxItems = 5;
    let start = Math.max(0, currentIndex - Math.floor(maxItems / 2));
    let end = start + maxItems - 1;

    if (end >= kanjiList.length) {
      end = kanjiList.length - 1;
      start = Math.max(0, end - maxItems + 1);
    }

    return kanjiList.slice(start, end + 1);
  }, [kanjiList, currentIndex]);

  const goToPrev = useCallback(() => {
    if (kanjiList && item) {
      const idx = kanjiList.findIndex((k) => k.kanji === item.kanji || k.hex === item.hex);
      if (idx > 0 && onNavigateKanji) {
        onNavigateKanji(kanjiList[idx - 1]);
      }
    }
  }, [kanjiList, item, onNavigateKanji]);

  const goToNext = useCallback(() => {
    if (kanjiList && item) {
      const idx = kanjiList.findIndex((k) => k.kanji === item.kanji || k.hex === item.hex);
      if (idx >= 0 && idx < kanjiList.length - 1 && onNavigateKanji) {
        onNavigateKanji(kanjiList[idx + 1]);
      }
    }
  }, [kanjiList, item, onNavigateKanji]);

  useEffect(() => {
    if (!item) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event: KeyboardEvent) => {
      // Nhường phím điều hướng & Esc cho popup đang mở đè lên trên
      if (nestedKanjiItem) return;

      if (event.key === 'Escape') {
        onClose();
      } else if (event.key === 'ArrowLeft') {
        const target = event.target as HTMLElement;
        if (target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA') return;
        if (hasPrev) {
          event.preventDefault();
          goToPrev();
        }
      } else if (event.key === 'ArrowRight') {
        const target = event.target as HTMLElement;
        if (target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA') return;
        if (hasNext) {
          event.preventDefault();
          goToNext();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [item, nestedKanjiItem, onClose, hasPrev, hasNext, goToPrev, goToNext]);

  const handleBackdropClick = (event: React.MouseEvent<HTMLDivElement>) => {
    if (event.target === event.currentTarget) {
      onClose();
    }
  };

  useEffect(() => {
    return () => {
      clearFailTimer();
      clearChunkNotice();
    };
  }, [clearChunkNotice, clearFailTimer]);

  if (!item) return null;

  // Drawing handlers for Practice tab with unified Pointer Events and 1:1 coordinate mapping
  const getCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>): Point | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    return {
      x: ((e.clientX - rect.left) * canvas.width) / rect.width,
      y: ((e.clientY - rect.top) * canvas.height) / rect.height,
    };
  };

  const startDrawing = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    if (practiceSubMode !== 'free' && (isPracticeFinished || practiceStrokes.length === 0)) return;

    const pt = getCanvasPoint(e);
    if (!pt) return;

    // Cancel pending auto-clear from a previous failed stroke so quick retries are never wiped
    if (practiceSubMode !== 'free') {
      clearFailTimer();
      clearCanvas();
      setIsWrongFlash(false);
    }

    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore if pointer capture is unavailable
    }

    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!ctx) return;

    ctx.beginPath();
    ctx.moveTo(pt.x, pt.y);
    setIsDrawing(true);
    userPointsRef.current = [pt];
  };

  const draw = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    const pt = getCanvasPoint(e);
    if (!pt) return;

    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!ctx) return;

    ctx.lineWidth = e.pointerType === 'pen' ? 6.5 : 7;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const activeChunkIdx = practiceStrokes[currentStrokeIdx]?.chunkIndex ?? currentStrokeIdx;
    const strokeColor =
      practiceSubMode !== 'free'
        ? getRadicalChunkColor(activeChunkIdx, isDark)
        : adaptStrokeColorForTheme(penColor, isDark);
    ctx.strokeStyle = strokeColor;
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
    userPointsRef.current.push(pt);
  };

  const stopDrawing = (e?: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    setIsDrawing(false);

    if (e) {
      try {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId);
        }
      } catch {
        // Ignore release errors
      }
    }

    if (
      practiceSubMode !== 'free' &&
      practiceStrokes.length > 0 &&
      !isPracticeFinished &&
      currentStrokeIdx < practiceStrokes.length
    ) {
      if (userPointsRef.current.length < 3) {
        clearCanvas();
        userPointsRef.current = [];
        return;
      }

      const currentStroke = practiceStrokes[currentStrokeIdx];
      if (!currentStroke) return;

      const canvas = canvasRef.current;
      const evalWidth = canvas?.width || 280;
      const evalHeight = canvas?.height || 280;

      const evalResult = evaluateUserStroke(
        userPointsRef.current,
        currentStroke.d,
        evalWidth,
        evalHeight
      );
      setLastEvaluation(evalResult);

      if (evalResult.isPass) {
        // Synchronous 0ms transition: convert passed stroke to vector ink & advance immediately
        consecutiveWritingFailsRef.current = 0;
        const finishedChunk = findNewlyCompletedChunk(
          practiceChunks,
          completedStrokeIndices,
          currentStrokeIdx
        );
        const nextScores = [...strokeScores, evalResult.score];
        setStrokeScores(nextScores);
        setCompletedStrokeIndices((prev) => [...prev, currentStrokeIdx]);
        setShowHintStroke(false);
        setIsAutoHintActive(false);
        setIsWrongFlash(false);
        userPointsRef.current = [];
        clearCanvas();

        if (currentStrokeIdx + 1 >= practiceStrokes.length) {
          clearChunkNotice();
          setIsPracticeFinished(true);
          if (!hadWritingFailOnCharRef.current) {
            recordKanjiSuccess(item.kanji);
          }
        } else {
          if (finishedChunk) {
            showChunkCompleteNotice(finishedChunk);
          }
          setCurrentStrokeIdx((prev) => prev + 1);
        }
      } else {
        consecutiveWritingFailsRef.current += 1;
        hadWritingFailOnCharRef.current = true;
        if (consecutiveWritingFailsRef.current === 2) {
          recordKanjiMistake(item.kanji, 'writing');
        }
        if (consecutiveWritingFailsRef.current >= 2) {
          setShowHintStroke(true);
          setIsAutoHintActive(true);
        }
        setIsWrongFlash(true);
        clearFailTimer();
        failClearTimerRef.current = window.setTimeout(() => {
          clearCanvas();
          setIsWrongFlash(false);
          failClearTimerRef.current = null;
        }, 280);
      }
    }
  };

  const undoLastStroke = () => {
    if (practiceSubMode === 'free' || completedStrokeIndices.length === 0) return;
    clearFailTimer();
    clearChunkNotice();
    clearCanvas();
    setIsWrongFlash(false);
    setCompletedStrokeIndices((prev) => prev.slice(0, -1));
    setStrokeScores((prev) => prev.slice(0, -1));
    setCurrentStrokeIdx((prev) => Math.max(0, prev - 1));
    setIsPracticeFinished(false);
    setLastEvaluation(null);
    setShowHintStroke(false);
    setIsAutoHintActive(false);
    consecutiveWritingFailsRef.current = 0;
    userPointsRef.current = [];
  };

  const skipCurrentStroke = () => {
    if (isPracticeFinished || currentStrokeIdx >= practiceStrokes.length) return;
    clearFailTimer();
    clearCanvas();
    setIsWrongFlash(false);
    const finishedChunk = findNewlyCompletedChunk(
      practiceChunks,
      completedStrokeIndices,
      currentStrokeIdx
    );
    setStrokeScores((prev) => [...prev, 60]);
    setCompletedStrokeIndices((prev) => [...prev, currentStrokeIdx]);
    setShowHintStroke(false);
    setIsAutoHintActive(false);
    consecutiveWritingFailsRef.current = 0;
    setLastEvaluation(null);
    userPointsRef.current = [];
    if (currentStrokeIdx + 1 >= practiceStrokes.length) {
      clearChunkNotice();
      setIsPracticeFinished(true);
    } else {
      if (finishedChunk) {
        showChunkCompleteNotice(finishedChunk);
      }
      setCurrentStrokeIdx((prev) => prev + 1);
    }
  };

  const backdropZClass = STACK_Z_CLASSES[Math.min(stackDepth, STACK_Z_CLASSES.length - 1)];

  return (
    <>
    <div
      className={`fixed inset-0 max-h-[100dvh] ${backdropZClass} bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 overflow-hidden overscroll-contain`}
      onClick={handleBackdropClick}
    >
      <div
        className={`relative ${
          stackDepth > 0 ? 'max-w-2xl' : 'max-w-3xl'
        } w-full h-full max-h-full min-h-0 flex items-center justify-center pointer-events-none`}
      >
        {/* Desktop Floating Left Arrow */}
        {hasPrev && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              goToPrev();
            }}
            className="pointer-events-auto hidden md:flex absolute -left-14 top-1/2 -translate-y-1/2 w-11 h-11 bg-white dark:bg-[#131c2e] hover:bg-teal-50 dark:hover:bg-teal-950/60 text-slate-700 dark:text-slate-200 hover:text-teal-800 dark:hover:text-teal-300 rounded-full shadow-xl items-center justify-center border border-slate-200/90 dark:border-slate-700/80 transition-all hover:scale-110 active:scale-95 cursor-pointer z-30"
            title={t('modal.prevKey')}
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
        )}

        {/* Desktop Floating Right Arrow */}
        {hasNext && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              goToNext();
            }}
            className="pointer-events-auto hidden md:flex absolute -right-14 top-1/2 -translate-y-1/2 w-11 h-11 bg-white dark:bg-[#131c2e] hover:bg-teal-50 dark:hover:bg-teal-950/60 text-slate-700 dark:text-slate-200 hover:text-teal-800 dark:hover:text-teal-300 rounded-full shadow-xl items-center justify-center border border-slate-200/90 dark:border-slate-700/80 transition-all hover:scale-110 active:scale-95 cursor-pointer z-30"
            title={t('modal.nextKey')}
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        )}

        <div
          className="pointer-events-auto bg-white dark:bg-[#131c2e] rounded-xl sm:rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700/80 w-full max-h-full sm:max-h-[90dvh] min-h-0 flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200"
          onClick={(event) => event.stopPropagation()}
        >
          {/* Header with Kanji & Sino-Vietnamese Reading */}
          <div className="shrink-0 flex items-start sm:items-center justify-between gap-2 px-3.5 sm:px-6 py-2.5 sm:py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900">
            <div className="flex items-center gap-3 min-w-0 flex-1">
              <span
                onClick={() => speakJapanese(item.kanji)}
                className="font-kanji font-black text-4xl sm:text-5xl text-teal-700 dark:text-teal-400 leading-none cursor-pointer hover:scale-105 transition-transform shrink-0"
                title={t('modal.listenClickTitle')}
              >
                {item.kanji}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                  <h4 className="text-base sm:text-lg font-black text-slate-900 dark:text-slate-100 tracking-wide leading-snug break-words">
                    {!isEn && detail?.hanViet
                      ? t('modal.headingHanViet', { hv: detail.hanViet })
                      : t('modal.headingChar', { char: item.kanji })}
                  </h4>
                  {detail?.jlpt && (
                    <span className={`px-1.5 sm:px-2 py-0.5 text-[10px] sm:text-[11px] font-bold rounded-md border shrink-0 ${getJlptBadgeClass(detail.jlpt)}`}>
                      {detail.jlpt}
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => speakJapanese(item.kanji)}
                    className="p-1 rounded-lg text-teal-700 dark:text-teal-400 hover:bg-teal-100 dark:hover:bg-teal-900/50 transition-colors cursor-pointer shrink-0"
                    title={t('common:listen')}
                    aria-label={t('common:listen')}
                  >
                    <Volume2 className="w-4 h-4" />
                  </button>
                </div>
                <p className="text-[11px] sm:text-xs font-mono text-slate-400 mt-0.5 truncate">
                  U+{item.hex.toUpperCase()} • #{item.id}
                  {detail?.strokeCount
                    ? ` • ${t('common:strokeCount', { count: detail.strokeCount })}`
                    : ''}
                </p>
              </div>
            </div>

            {/* Header Right Actions: Desktop 5-Kanji Carousel Strip & Close */}
            <div className="flex items-center gap-2 shrink-0">
              {kanjiList && kanjiList.length > 1 && currentIndex >= 0 && (
                <div className="hidden md:flex items-center gap-1.5 bg-slate-100/90 dark:bg-slate-800 border border-slate-200/90 dark:border-slate-700/80 rounded-2xl p-1 shadow-inner">
                  {/* Prev Button */}
                  <button
                    type="button"
                    onClick={goToPrev}
                    disabled={!hasPrev}
                    className="p-1 text-slate-500 dark:text-slate-400 hover:text-teal-800 dark:hover:text-teal-300 hover:bg-white dark:hover:bg-[#131c2e] disabled:opacity-25 disabled:hover:bg-transparent rounded-lg transition-colors cursor-pointer disabled:cursor-not-allowed shrink-0"
                    title={t('modal.prevKeyFull')}
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>

                  {/* 5-Kanji Chips Window with Middle Highlight */}
                  <div className="flex items-center gap-1">
                    {surroundingKanjiWindow.map((kItem) => {
                      const isSelected = kItem.kanji === item.kanji;
                      const hanViet = kItem.detail?.hanViet;

                      return (
                        <button
                          key={kItem.kanji}
                          type="button"
                          onClick={() => onNavigateKanji && onNavigateKanji(kItem)}
                          className={`flex items-center justify-center px-2.5 py-1 rounded-xl transition-all cursor-pointer font-bold ${
                            isSelected
                              ? 'bg-teal-700 text-white shadow-md border border-teal-800 scale-105 ring-2 ring-teal-500/30 font-black min-w-[38px]'
                              : 'bg-white dark:bg-[#131c2e] hover:bg-teal-50 dark:hover:bg-teal-950/60 text-slate-700 dark:text-slate-200 border border-slate-200/90 dark:border-slate-700/80 hover:border-teal-300 dark:hover:border-teal-700 min-w-[34px]'
                          }`}
                          title={t('modal.goToChar', { char: kItem.kanji, hvSuffix: !isEn && hanViet ? ` (${hanViet})` : '' })}
                        >
                          <span className="font-kanji text-base leading-none">
                            {kItem.kanji}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Next Button */}
                  <button
                    type="button"
                    onClick={goToNext}
                    disabled={!hasNext}
                    className="p-1 text-slate-500 dark:text-slate-400 hover:text-teal-800 dark:hover:text-teal-300 hover:bg-white dark:hover:bg-[#131c2e] disabled:opacity-25 disabled:hover:bg-transparent rounded-lg transition-colors cursor-pointer disabled:cursor-not-allowed shrink-0"
                    title={t('modal.nextKeyFull')}
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>

                  <span className="pl-1 pr-1.5 text-xs font-mono font-bold text-slate-500 dark:text-slate-400 border-l border-slate-200 dark:border-slate-700/80 select-none tabular-nums">
                    {currentIndex + 1}/{kanjiList.length}
                  </span>
                </div>
              )}

              <Link
                to={toLocalePath(getKanjiCanonicalPath(item.kanji))}
                onClick={onClose}
                className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold text-teal-800 dark:text-teal-300 hover:text-teal-950 bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/50 border border-teal-200 dark:border-teal-800/70 rounded-xl transition-colors shrink-0"
                title={t('modal.openFullPageTitle', { char: item.kanji })}
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>{t('modal.fullPage')}</span>
              </Link>

              <button
                type="button"
                onClick={onClose}
                className="p-1.5 sm:p-2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-700 rounded-xl transition-colors cursor-pointer shrink-0"
                title={t('modal.closeEsc')}
                aria-label={t('common:close')}
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Mobile 5-Kanji Carousel Strip (Placed cleanly below Kanji header and above Tabs) */}
          {kanjiList && kanjiList.length > 1 && currentIndex >= 0 && (
            <div className="shrink-0 md:hidden flex items-center justify-between gap-2 px-3 py-1.5 border-b border-slate-100 dark:border-slate-800 bg-white dark:bg-[#131c2e]">
              <div className="flex items-center gap-1 flex-1 min-w-0 justify-center bg-slate-100/90 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700/80 rounded-xl p-1">
                <button
                  type="button"
                  onClick={goToPrev}
                  disabled={!hasPrev}
                  className="p-1.5 text-slate-500 dark:text-slate-400 hover:text-teal-800 dark:hover:text-teal-300 hover:bg-white dark:hover:bg-[#131c2e] disabled:opacity-25 disabled:hover:bg-transparent rounded-lg transition-colors cursor-pointer disabled:cursor-not-allowed shrink-0"
                  title={t('modal.prevAria')}
                  aria-label={t('modal.prevAria')}
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>

                <div className="flex items-center justify-center gap-1 overflow-x-auto scrollbar-none">
                  {surroundingKanjiWindow.map((kItem) => {
                    const isSelected = kItem.kanji === item.kanji;
                    const hanViet = kItem.detail?.hanViet;

                    return (
                      <button
                        key={kItem.kanji}
                        type="button"
                        onClick={() => onNavigateKanji && onNavigateKanji(kItem)}
                        className={`flex items-center justify-center px-2.5 py-1 rounded-lg transition-all cursor-pointer font-bold shrink-0 ${
                          isSelected
                            ? 'bg-teal-700 text-white shadow-xs border border-teal-800 font-black min-w-[34px]'
                            : 'bg-white dark:bg-[#131c2e] hover:bg-teal-50 dark:hover:bg-teal-950/60 text-slate-700 dark:text-slate-200 border border-slate-200/90 dark:border-slate-700/80 min-w-[32px]'
                        }`}
                        title={t('modal.goToChar', { char: kItem.kanji, hvSuffix: !isEn && hanViet ? ` (${hanViet})` : '' })}
                      >
                        <span className="font-kanji text-sm leading-none">
                          {kItem.kanji}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={goToNext}
                  disabled={!hasNext}
                  className="p-1.5 text-slate-500 dark:text-slate-400 hover:text-teal-800 dark:hover:text-teal-300 hover:bg-white dark:hover:bg-[#131c2e] disabled:opacity-25 disabled:hover:bg-transparent rounded-lg transition-colors cursor-pointer disabled:cursor-not-allowed shrink-0"
                  title={t('modal.nextAria')}
                  aria-label={t('modal.nextAria')}
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              <span className="text-[11px] font-mono font-bold text-slate-500 dark:text-slate-400 shrink-0 tabular-nums px-1">
                {currentIndex + 1}/{kanjiList.length}
              </span>
            </div>
          )}

        {/* Tab Navigation with color indicators */}
        <div className="shrink-0 flex items-center border-b border-slate-200 dark:border-slate-700/80 bg-slate-100/50 dark:bg-slate-800 p-1 sm:p-1.5 gap-1 text-xs font-semibold overflow-x-auto scrollbar-none">
          <button
            type="button"
            onClick={() => setActiveTab('animation')}
            className={`flex-1 min-w-0 sm:min-w-[90px] py-2 px-1 sm:px-3 rounded-xl flex items-center justify-center gap-1 sm:gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'animation'
                ? 'bg-white dark:bg-[#131c2e] text-teal-900 dark:text-teal-200 shadow-xs font-bold ring-1 ring-slate-200 dark:ring-slate-700'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <PlayCircle className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-teal-600 shrink-0" />
            <span className="hidden sm:inline">{t('modal.tabAnimationFull')}</span>
            <span className="sm:hidden text-[11px] truncate">{t('modal.tabAnimationShort')}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('dictionary')}
            className={`flex-1 min-w-0 sm:min-w-[90px] py-2 px-1 sm:px-3 rounded-xl flex items-center justify-center gap-1 sm:gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'dictionary'
                ? 'bg-white dark:bg-[#131c2e] text-teal-900 dark:text-teal-200 shadow-xs font-bold ring-1 ring-slate-200 dark:ring-slate-700'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-teal-600 shrink-0" />
            <span className="hidden sm:inline">{t('modal.tabDictionaryFull')}</span>
            <span className="sm:hidden text-[11px] truncate">{t('modal.tabDictionaryShort')}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('radicals')}
            className={`flex-1 min-w-0 sm:min-w-[90px] py-2 px-1 sm:px-3 rounded-xl flex items-center justify-center gap-1 sm:gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'radicals'
                ? 'bg-cyan-600 text-white shadow-xs font-bold'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Layers3 className={`w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 ${activeTab === 'radicals' ? 'text-cyan-100' : 'text-cyan-500'}`} />
            <span className="hidden sm:inline">{t('modal.tabRadicalsFull')}</span>
            <span className="sm:hidden text-[11px] truncate">{t('modal.tabRadicalsShort')}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('practice')}
            className={`flex-1 min-w-0 sm:min-w-[90px] py-2 px-1 sm:px-3 rounded-xl flex items-center justify-center gap-1 sm:gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'practice'
                ? 'bg-white dark:bg-[#131c2e] text-teal-900 dark:text-teal-200 shadow-xs font-bold ring-1 ring-slate-200 dark:ring-slate-700'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <PenTool className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-teal-600 shrink-0" />
            <span className="hidden sm:inline">{t('modal.tabPracticeFull')}</span>
            <span className="sm:hidden text-[11px] truncate">{t('modal.tabPracticeShort')}</span>
          </button>
        </div>

        {/* Tab Content Body */}
        <div
          ref={bodyScrollRef}
          className="p-3.5 sm:p-6 overflow-y-auto overscroll-contain flex-1 min-h-0 space-y-4 sm:space-y-5"
        >
          {/* TAB 1: STROKE ANIMATION (Kept mounted via CSS so drawn strokes remain intact across tab switches) */}
          <div className={activeTab === 'animation' ? 'space-y-4 sm:space-y-5' : 'hidden'}>
            <StrokeAnimation
              svgUrl={item.svgUrl}
              kanji={item.kanji}
              hex={item.hex}
              size={280}
              showGrid={showGrid}
              onToggleGrid={onToggleGrid}
              isTabActive={activeTab === 'animation'}
            />

            {/* Action Buttons */}
            <div className="grid grid-cols-2 gap-2.5 sm:gap-3 pt-2">
              <button
                onClick={() => onCopyImage(item)}
                className="py-2.5 sm:py-3 px-3 sm:px-4 bg-teal-700 hover:bg-teal-800 text-white rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 sm:gap-2 shadow-xs cursor-pointer active:scale-95 transition-all min-h-[40px]"
              >
                <Copy className="w-4 h-4 shrink-0" />
                <span>{t('modal.copyImage')}</span>
              </button>

              <button
                onClick={() => onDownloadPng(item)}
                className="py-2.5 sm:py-3 px-3 sm:px-4 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 sm:gap-2 cursor-pointer transition-colors border border-slate-200/80 dark:border-slate-700/80 min-h-[40px]"
              >
                <Download className="w-4 h-4 shrink-0" />
                <span>{t('modal.downloadPng')}</span>
              </button>
            </div>
          </div>

          {/* TAB 2: DICTIONARY & EXAMPLES */}
          {activeTab === 'dictionary' && (() => {
            const enMeanings = isEn && enMeaningsReady ? getEnglishMeaningsSync(item.kanji) : isEn ? getEnglishMeaningsSync(item.kanji) : [];
            const displayedMeanings = isEn ? enMeanings : (detail?.meanings || []);
            return (
            <div className="space-y-5">
              {/* Meaning & Readings Box */}
              <div className="bg-slate-50 dark:bg-slate-900 border border-slate-200/90 dark:border-slate-700/80 rounded-2xl p-4 sm:p-5 space-y-3">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    {t('modal.meaningsLabel')}
                  </span>
                  <p className="text-base font-bold text-slate-800 dark:text-slate-100 mt-0.5">
                    {displayedMeanings.length > 0
                      ? displayedMeanings.join(', ')
                      : t('modal.updating')}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-200/60 dark:border-slate-700/80 text-xs">
                  <div>
                    <span className="text-[11px] font-bold text-blue-900 dark:text-blue-200 bg-blue-50 dark:bg-blue-950/45 border border-blue-200 dark:border-blue-800/70 px-2 py-0.5 rounded-md">
                      {t('modal.onyomiLabel')}
                    </span>
                    <div className="font-kanji font-bold text-slate-800 dark:text-slate-100 text-sm mt-1">
                      {detail?.on && detail.on.length > 0 ? detail.on.join('、 ') : '—'}
                    </div>
                  </div>

                  <div>
                    <span className="text-[11px] font-bold text-emerald-900 dark:text-emerald-200 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800/70 px-2 py-0.5 rounded-md">
                      {t('modal.kunyomiLabel')}
                    </span>
                    <div className="font-kanji font-bold text-slate-800 dark:text-slate-100 text-sm mt-1">
                      {detail?.kun && detail.kun.length > 0 ? detail.kun.join('、 ') : '—'}
                    </div>
                  </div>
                </div>

                {detail?.radical && (
                  <div className="text-xs text-slate-500 dark:text-slate-400 pt-1">
                    {t('modal.radicalLabel')}{' '}
                    <strong className="text-slate-700 dark:text-slate-200">{detail.radical}</strong>
                  </div>
                )}
              </div>

              {/* Phonology Decoder Rule Summary (Sino-Vietnamese rule engine — VI only) */}
              {!isEn && (
                <PracticeDecoderPanel
                  mode="phonology"
                  kanji={item.kanji}
                  hanViet={
                    detail?.hanViet ||
                    SINO_VIETNAMESE_MAP[item.kanji] ||
                    getKanjiInfo(item.kanji)?.hanViet
                  }
                  onReadings={detail?.on}
                  kunReadings={detail?.kun}
                  primaryRadicalChar={decomposition?.directComponents?.[0]?.radical || decomposition?.components?.[0]?.radical}
                  onSelectNestedKanji={(k) => openNestedKanji(k)}
                  onCloseModal={onClose}
                />
              )}

              {/* Compound Words Examples */}
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <h5 className="text-sm font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                    <BookMarked className="w-4 h-4 text-teal-700 dark:text-teal-400" />
                    <span>
                      {t('modal.compoundsHeading', { count: detail?.examples.length || 0 })}
                    </span>
                  </h5>
                  <span className="text-[11px] text-slate-400">
                    {t('modal.compoundsHint')}
                  </span>
                </div>

                {detail?.examples && detail.examples.length > 0 ? (
                  <div className="space-y-2">
                    {detail.examples.map((ex, idx) => (
                      <div
                        key={`${ex.word}-${idx}`}
                        className="p-3 bg-white dark:bg-[#131c2e] hover:bg-slate-50/70 dark:hover:bg-slate-800/70 rounded-xl border border-slate-200/80 dark:border-slate-700/80 transition-colors flex items-start justify-between gap-3"
                      >
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex items-baseline flex-wrap gap-x-2 gap-y-1">
                            <span className="inline-flex items-baseline flex-wrap">
                              {Array.from(ex.word).map((char, cIdx) => {
                                if (!isKanjiChar(char)) {
                                  return (
                                    <span
                                      key={cIdx}
                                      className="font-kanji font-bold text-base sm:text-[17px] text-slate-800 dark:text-slate-100 leading-snug"
                                    >
                                      {char}
                                    </span>
                                  );
                                }
                                const charHv =
                                  SINO_VIETNAMESE_MAP[char] ||
                                  getKanjiInfo(char)?.hanViet ||
                                  '';
                                const isCurrentKanji = char === item.kanji;
                                return (
                                  <button
                                    key={cIdx}
                                    type="button"
                                    onClick={() => openNestedKanji(char)}
                                    title={
                                      !isEn && charHv
                                        ? t('modal.inspectCharTitle', { char, hv: charHv })
                                        : t('modal.inspectCharFallback', { char })
                                    }
                                    className={`font-kanji font-bold text-base sm:text-[17px] leading-snug underline decoration-2 underline-offset-4 rounded px-0.5 transition-colors cursor-pointer ${
                                      isCurrentKanji
                                        ? 'text-teal-700 dark:text-teal-400 decoration-teal-400 hover:bg-teal-50 dark:hover:bg-teal-950/60'
                                        : 'text-slate-900 dark:text-slate-100 decoration-slate-300 decoration-dotted hover:text-teal-700 dark:hover:text-teal-300 hover:decoration-teal-400 hover:bg-teal-50 dark:hover:bg-teal-950/60'
                                    }`}
                                  >
                                    {char}
                                  </button>
                                );
                              })}
                            </span>

                            {ex.reading && (
                              <span className="text-xs font-kanji text-slate-500 dark:text-slate-400">
                                【{ex.reading}】
                              </span>
                            )}
                          </div>

                          {!isEn && (
                            <p className="text-xs sm:text-[13px] text-slate-700 dark:text-slate-200 font-medium leading-relaxed">
                              {ex.meaning ||
                                (isTranslatingExamples ? t('modal.translatingVi') : '')}
                            </p>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => speakJapanese(ex.word)}
                          className="min-w-[40px] min-h-[40px] flex items-center justify-center text-slate-400 hover:text-teal-700 dark:hover:text-teal-300 hover:bg-teal-50 dark:hover:bg-teal-950/60 rounded-lg transition-colors cursor-pointer shrink-0"
                          title={t('modal.listenWordTitle', { word: ex.word })}
                          aria-label={t('modal.listenWordAria', { word: ex.word })}
                        >
                          <Volume2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-xs text-slate-400 text-center py-4 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200/60 dark:border-slate-700/80">
                    {t('modal.noCompounds')}
                  </div>
                )}
              </div>

              {/* Real Example Sentences */}
              <div className="space-y-2.5 pt-2 border-t border-slate-200/70 dark:border-slate-700/80">
                <div className="flex items-center justify-between gap-2">
                  <h5 className="text-sm font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                    <MessageSquareQuote className="w-4 h-4 text-teal-600" />
                    <span>
                      {t('modal.sentencesHeading', { count: exampleSentences.length })}
                    </span>
                  </h5>
                  <span className="text-[11px] text-slate-400">
                    {t('modal.sentencesHint')}
                  </span>
                </div>

                {exampleSentences.length > 0 ? (
                  <div className="space-y-2">
                    {exampleSentences.map((sent) => {
                      const parts = sent.jp.split(item.kanji);
                      const furiganaNote = formatTatoebaFuriganaPlain(sent.furigana);
                      return (
                        <div
                          key={sent.id}
                          className="p-3 bg-slate-50/70 dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/70 rounded-xl border border-slate-200/80 dark:border-slate-700/80 flex items-start justify-between gap-3 transition-colors"
                        >
                          <div className="space-y-1 min-w-0">
                            <p className="font-kanji text-sm sm:text-[15px] text-slate-900 dark:text-slate-100 font-medium leading-relaxed break-words">
                              {parts.map((part, pIdx) => (
                                <React.Fragment key={pIdx}>
                                  {part}
                                  {pIdx < parts.length - 1 && (
                                    <span className="text-teal-700 dark:text-teal-400 font-black underline decoration-teal-300 decoration-2 underline-offset-4">
                                      {item.kanji}
                                    </span>
                                  )}
                                </React.Fragment>
                              ))}
                            </p>
                            {furiganaNote && furiganaNote !== sent.jp && (
                              <p className="text-[11px] text-slate-500 dark:text-slate-400 font-sans truncate">
                                {furiganaNote}
                              </p>
                            )}
                            {sent.kana && (
                              <p className="text-[11px] font-kanji text-teal-800 dark:text-teal-300 font-semibold leading-none">
                                {sent.kana}
                              </p>
                            )}
                            {!isEn && (
                              <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
                                {sent.vi}
                              </p>
                            )}
                          </div>

                          <button
                            type="button"
                            onClick={() => speakJapanese(sent.jp)}
                            className="p-2 text-slate-400 hover:text-teal-700 dark:hover:text-teal-300 hover:bg-white dark:hover:bg-[#131c2e] rounded-lg transition-colors cursor-pointer shrink-0 border border-transparent hover:border-slate-200"
                            title={t('modal.listenExample')}
                          >
                            <Volume2 className="w-4 h-4" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="text-xs text-slate-400 text-center py-4 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200/60 dark:border-slate-700/80">
                    {t('modal.noSentences', { char: item.kanji })}
                  </div>
                )}
              </div>

            </div>
            );
          })()}

          {/* TAB 3: RADICALS & MNEMONIC DECOMPOSITION */}
          {activeTab === 'radicals' && (
            <div className="space-y-4">
              {decomposition ? (
                <>
                  <KanjiRadicalTree
                    decomposition={decomposition}
                    onSelectKanji={(k) => openNestedKanji(k)}
                  />
                  <MnemonicStoryCard
                    decomposition={decomposition}
                    meaning={
                      isEn
                        ? getEnglishMeaningsSync(item.kanji).join(', ')
                        : detail?.meanings?.join(', ')
                    }
                  />
                  {!isEn && (
                    <PracticeDecoderPanel
                      mode="family"
                      kanji={item.kanji}
                      hanViet={
                        detail?.hanViet ||
                        SINO_VIETNAMESE_MAP[item.kanji] ||
                        getKanjiInfo(item.kanji)?.hanViet
                      }
                      onReadings={detail?.on}
                      kunReadings={detail?.kun}
                      primaryRadicalChar={
                        decomposition.directComponents?.[0]?.radical ||
                        decomposition.components?.[0]?.radical
                      }
                      onSelectNestedKanji={(k) => openNestedKanji(k)}
                      onCloseModal={onClose}
                    />
                  )}
                </>
              ) : (
                <div className="py-12 text-center text-slate-400 text-xs animate-pulse">
                  {t('modal.analyzingRadicals', { char: item.kanji })}
                </div>
              )}
            </div>
          )}

          {/* TAB 4: TRACING & WRITING PRACTICE (Kept mounted via CSS so handwriting canvas stays intact across tab switches) */}
          <div className={activeTab === 'practice' ? 'space-y-4' : 'hidden'}>
              {/* 3-Mode Segmented Control */}
              <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700/80 text-xs">
                <button
                  type="button"
                  onClick={() => switchPracticeMode('guided')}
                  className={`py-2 px-2 rounded-lg font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                    practiceSubMode === 'guided'
                      ? 'bg-teal-700 text-white shadow-2xs'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                  title={t('modal.modeGuidedTitle')}
                >
                  <Target className="w-3.5 h-3.5 shrink-0" />
                  <span>{t('modeGuided')}</span>
                </button>

                <button
                  type="button"
                  onClick={() => switchPracticeMode('blind')}
                  className={`py-2 px-2 rounded-lg font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                    practiceSubMode === 'blind'
                      ? 'bg-teal-700 text-white shadow-2xs'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                  title={t('modal.modeBlindTitle')}
                >
                  <EyeOff className="w-3.5 h-3.5 shrink-0" />
                  <span>{t('modeBlind')}</span>
                </button>

                <button
                  type="button"
                  onClick={() => switchPracticeMode('free')}
                  className={`py-2 px-2 rounded-lg font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                    practiceSubMode === 'free'
                      ? 'bg-teal-700 text-white shadow-2xs'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                  title={t('modal.modeFreeTitle')}
                >
                  <PenTool className="w-3.5 h-3.5 shrink-0" />
                  <span>{t('modeFree')}</span>
                </button>
              </div>

              {/* Two-Zone Sandbox Layout */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-4 sm:gap-5 items-start">
                {/* Left Zone: 1:1 Coordinate Writing Canvas Stage */}
                <div className="md:col-span-6 flex flex-col items-center">
                  <div
                    className={`relative w-full aspect-square max-w-[264px] sm:max-w-[280px] bg-white dark:bg-[#131c2e] rounded-2xl border-2 shadow-inner overflow-hidden select-none transition-colors duration-150 ${
                      isWrongFlash
                        ? 'border-rose-400 bg-rose-50/10 dark:bg-rose-950/45'
                        : isPracticeFinished && practiceSubMode !== 'free'
                        ? 'border-emerald-300 dark:border-emerald-700/80'
                        : 'border-slate-200 dark:border-slate-700/80'
                    }`}
                  >
                    {effectiveShowGrid && <KanjiGridOverlay />}

                    <RadicalChunkToast
                      chunk={practiceSubMode !== 'free' && !isPracticeFinished ? completedChunkNotice : null}
                      isDark={isDark}
                      isEn={isEn}
                    />

                    {/* Vector Reference & Completed Strokes Layer (Exact 1:1 0..109 SVG coordinate box) */}
                    {practiceStrokes.length > 0 ? (
                      <svg
                        viewBox="0 0 109 109"
                        className="absolute inset-0 w-full h-full pointer-events-none select-none"
                        aria-hidden="true"
                      >
                        {/* 1. Optional Ghost Shadow Guide */}
                        {showGhostGuide && (
                          <g
                            style={{
                              fill: 'none',
                              stroke: '#94a3b8',
                              strokeOpacity: practiceSubMode === 'free' ? 0.28 : 0.24,
                              strokeWidth: 4.2,
                              strokeLinecap: 'round',
                              strokeLinejoin: 'round',
                            }}
                          >
                            {practiceStrokes.map((s, idx) => (
                              <path key={`ghost-${s.id}-${idx}`} d={s.d} />
                            ))}
                          </g>
                        )}

                        {/* 1b. Highlighted Radical Chunk Guide (when hovering/clicking a chunk strip button) */}
                        {practiceSubMode !== 'free' &&
                          highlightedChunkIdx !== null &&
                          (practiceSubMode !== 'blind' ||
                            (practiceChunks[highlightedChunkIdx]?.strokeIndices.every((i) =>
                              completedStrokeIndices.includes(i)
                            ) ?? false)) && (
                            <g fill="none" strokeWidth={5.6} strokeLinecap="round" strokeLinejoin="round">
                              {practiceStrokes
                                .filter((s) => s.chunkIndex === highlightedChunkIdx)
                                .map((s) => (
                                  <path
                                    key={`hl-${s.id}-${s.index}`}
                                    d={s.d}
                                    stroke={getRadicalChunkColor(s.chunkIndex, isDark)}
                                    strokeOpacity={0.28}
                                  />
                                ))}
                            </g>
                          )}

                        {/* 2. Passed / Completed Strokes Grouped by Radical Chunk Color */}
                        {practiceSubMode !== 'free' && (
                          <g
                            style={{
                              fill: 'none',
                              strokeLinecap: 'round',
                              strokeLinejoin: 'round',
                            }}
                          >
                            {completedStrokeIndices.map((idx) => {
                              const s = practiceStrokes[idx];
                              if (!s) return null;
                              const color = getRadicalChunkColor(s.chunkIndex, isDark);
                              const isChunkDimmed =
                                highlightedChunkIdx !== null && s.chunkIndex !== highlightedChunkIdx;
                              return (
                                <path
                                  key={`done-${s.id}-${idx}`}
                                  d={s.d}
                                  style={{
                                    stroke: color,
                                    strokeWidth:
                                      highlightedChunkIdx === s.chunkIndex ? 5.2 : 4.4,
                                    strokeOpacity: isChunkDimmed ? 0.28 : 1,
                                    transition: 'stroke-opacity 150ms ease',
                                  }}
                                />
                              );
                            })}
                          </g>
                        )}

                        {/* 3. Animated Directional Stroke Hint (on-demand or auto after 2 misses) */}
                        {practiceSubMode !== 'free' &&
                          !isPracticeFinished &&
                          practiceStrokes[currentStrokeIdx] &&
                          (showHintStroke ? (
                            <StrokeHintGuide
                              key={`hint-${item.kanji}-${currentStrokeIdx}`}
                              d={practiceStrokes[currentStrokeIdx].d}
                              startPoint={strokeStartPoints[currentStrokeIdx]}
                              strokeNumber={currentStrokeIdx + 1}
                              isDark={isDark}
                            />
                          ) : (
                            practiceSubMode === 'guided' &&
                            showStartMarker &&
                            strokeStartPoints[currentStrokeIdx] && (
                              <g pointerEvents="none">
                                <circle
                                  cx={strokeStartPoints[currentStrokeIdx].x}
                                  cy={strokeStartPoints[currentStrokeIdx].y}
                                  r="3.2"
                                  fill={isDark ? '#14b8a6' : '#059669'}
                                  stroke={isDark ? '#0f172a' : '#ffffff'}
                                  strokeWidth="0.9"
                                />
                                <text
                                  x={Math.min(98, strokeStartPoints[currentStrokeIdx].x + 4.4)}
                                  y={Math.max(8, strokeStartPoints[currentStrokeIdx].y - 3.2)}
                                  fontSize="5.4"
                                  fontWeight="700"
                                  fill={isDark ? '#5eead4' : '#047857'}
                                >
                                  #{currentStrokeIdx + 1}
                                </text>
                              </g>
                            )
                          ))}
                      </svg>
                    ) : (
                      showGhostGuide && (
                        <KanjiSvgView
                          svgUrl={item.svgUrl}
                          kanji={item.kanji}
                          monochrome={true}
                          className="w-full h-full object-contain pointer-events-none select-none opacity-25"
                        />
                      )
                    )}

                    {/* Interactive Pointer Canvas Layer (Exact 1:1 0..280 backing store) */}
                    <canvas
                      ref={canvasRef}
                      width={280}
                      height={280}
                      onPointerDown={startDrawing}
                      onPointerMove={draw}
                      onPointerUp={stopDrawing}
                      onPointerCancel={stopDrawing}
                      className="absolute inset-0 w-full h-full cursor-crosshair touch-none z-10"
                      title={t('practice.canvasTitle')}
                    />

                    {/* Completion Summary Overlay */}
                    {practiceSubMode !== 'free' && isPracticeFinished && (
                      <div className="absolute inset-0 bg-white/95 dark:bg-[#131c2e] backdrop-blur-xs flex flex-col items-center justify-center p-4 text-center z-20 animate-in zoom-in-95 duration-150">
                        <div className="w-11 h-11 bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-400 border border-teal-200 dark:border-teal-800/70 rounded-xl flex items-center justify-center mb-2">
                          <Award className="w-5 h-5" />
                        </div>
                        <h4 className="text-sm font-black text-slate-900 dark:text-slate-100">
                          {t('practice.completedChar', { char: item.kanji })}
                        </h4>
                        <div className="text-2xl font-black text-teal-700 dark:text-teal-400 font-mono tabular-nums my-1">
                          {Math.round(
                            strokeScores.reduce((a, b) => a + b, 0) / (strokeScores.length || 1)
                          )}
                          %
                        </div>
                        {practiceChunks.length >= 2 && (
                          <p className="text-xs font-bold text-slate-700 dark:text-slate-200 font-kanji mb-1">
                            {formatChunkFormula(practiceChunks, item.kanji, isEn)}
                          </p>
                        )}
                        <p className="text-xs text-slate-600 dark:text-slate-300 mb-3">
                          {Math.round(
                            strokeScores.reduce((a, b) => a + b, 0) / (strokeScores.length || 1)
                          ) >= 80
                            ? t('practice.greatResult')
                            : t('practice.allStrokesDone')}
                        </p>
                        <div className="flex flex-wrap items-center justify-center gap-2">
                          <button
                            type="button"
                            onClick={resetPracticeTest}
                            className="px-3 py-1.5 bg-teal-700 hover:bg-teal-800 text-white rounded-xl text-xs font-bold transition-colors flex items-center gap-1 cursor-pointer"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span>{t('retry')}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              switchPracticeMode(practiceSubMode === 'guided' ? 'blind' : 'guided')
                            }
                            className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 rounded-xl text-xs font-semibold transition-colors border border-slate-200 dark:border-slate-700/80 cursor-pointer"
                          >
                            {practiceSubMode === 'guided'
                              ? t('practice.tryBlind')
                              : t('practice.backToGuided')}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Right Zone: Clean Practice Controls & Live Feedback */}
                <div className="md:col-span-6 space-y-3.5">
                  {practiceSubMode !== 'free' ? (
                    <>
                      {/* Progress & Average Score + Slim Progress Bar */}
                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-xs tabular-nums">
                          <div className="font-bold text-slate-800 dark:text-slate-100">
                            {isPracticeFinished ? (
                              <span className="text-emerald-700 dark:text-emerald-400">
                                {t('practice.doneProgress', { total: practiceStrokes.length })}
                              </span>
                            ) : (
                              <span>
                                {t('practice.strokeLabel')}{' '}
                                <strong className="text-teal-700 dark:text-teal-400 font-black">
                                  {Math.min(currentStrokeIdx + 1, practiceStrokes.length || 1)}
                                </strong>{' '}
                                / {practiceStrokes.length || '?'}
                              </span>
                            )}
                          </div>
                          <div className="text-slate-500 dark:text-slate-400 font-medium">
                            {strokeScores.length > 0 ? (
                              <>
                                {t('practice.avgLabel')}{' '}
                                <strong className="text-slate-900 dark:text-slate-100 font-mono">
                                  {Math.round(
                                    strokeScores.reduce((a, b) => a + b, 0) / strokeScores.length
                                  )}
                                  %
                                </strong>
                              </>
                            ) : (
                              <span>
                                {practiceSubMode === 'blind'
                                  ? t('practice.memoryMode')
                                  : t('practice.strokeOrder')}
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="h-1.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-teal-600 dark:bg-teal-400 rounded-full transition-[width] duration-200 ease-out"
                            style={{
                              width: `${
                                practiceStrokes.length > 0
                                  ? Math.min(
                                      100,
                                      Math.round(
                                        (completedStrokeIndices.length / practiceStrokes.length) *
                                          100
                                      )
                                    )
                                  : 0
                              }%`,
                            }}
                          />
                        </div>
                      </div>

                      {/* Interactive Radical Progress Strip, Active Stroke Type & Brief Completion Notice */}
                      <RadicalChunkBar
                        chunks={practiceChunks}
                        strokes={practiceStrokes}
                        currentStrokeIdx={currentStrokeIdx}
                        completedIndices={completedStrokeIndices}
                        isFinished={isPracticeFinished}
                        isBlindMode={practiceSubMode === 'blind'}
                        showHintStroke={showHintStroke}
                        isDark={isDark}
                        isEn={isEn}
                        highlightedChunkIdx={highlightedChunkIdx}
                        onHighlightChunk={setHighlightedChunkIdx}
                      />

                      {/* Real-time Stroke Feedback Strip (Outside Canvas so strokes are never covered) */}
                      <div
                        className={`min-h-[58px] rounded-xl border px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs transition-colors ${
                          lastEvaluation && !isPracticeFinished
                            ? lastEvaluation.isPass
                              ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800/70 text-emerald-900 dark:text-emerald-200'
                              : 'bg-rose-50 dark:bg-rose-950/45 border-rose-200 dark:border-rose-800/70 text-rose-900 dark:text-rose-200'
                            : 'bg-slate-50 dark:bg-slate-900 border-slate-200/80 dark:border-slate-700/80 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {lastEvaluation && !isPracticeFinished ? (
                          <>
                            <div className="flex items-start gap-2 min-w-0">
                              {lastEvaluation.isPass ? (
                                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                              ) : (
                                <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                              )}
                              <div className="min-w-0 space-y-0.5">
                                <div className="font-semibold leading-snug">
                                  {isEn
                                    ? lastEvaluation.isPass
                                      ? t('practice.passStroke')
                                      : t('practice.wrongStroke')
                                    : lastEvaluation.feedback}
                                </div>
                                {!lastEvaluation.isPass && isAutoHintActive && (
                                  <div className="text-[11px] font-medium text-teal-700 dark:text-teal-300">
                                    {t('practice.autoHintActive')}
                                  </div>
                                )}
                              </div>
                            </div>
                            <span className="font-mono font-bold tabular-nums shrink-0 text-[11px]">
                              {lastEvaluation.score}%
                            </span>
                          </>
                        ) : (
                          <div className="leading-snug">
                            {practiceSubMode === 'blind'
                              ? t('practice.blindHintModal')
                              : t('practice.guidedHintModal')}
                          </div>
                        )}
                      </div>

                      {/* Visual Assistance Toggles — Balanced grid with zero orphan wrapping */}
                      <div
                        className={`grid gap-2 ${
                          practiceSubMode === 'guided' ? 'grid-cols-2' : 'grid-cols-3'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => setShowGhostGuide((v) => !v)}
                          className={`py-2 px-2.5 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap min-h-[38px] ${
                            showGhostGuide
                              ? 'bg-teal-50 dark:bg-teal-950/60 border-teal-300 dark:border-teal-700/80 text-teal-800 dark:text-teal-300'
                              : 'bg-white dark:bg-[#131c2e] hover:bg-slate-50 dark:hover:bg-slate-800/70 border-slate-200 dark:border-slate-700/80 text-slate-700 dark:text-slate-200'
                          }`}
                          title={t('modal.ghostTitle')}
                        >
                          <Ghost className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">{t('ghostGuide')}</span>
                        </button>

                        <button
                          type="button"
                          disabled={isPracticeFinished || practiceStrokes.length === 0}
                          onClick={() => {
                            setShowHintStroke((v) => {
                              const next = !v;
                              if (!next) setIsAutoHintActive(false);
                              return next;
                            });
                          }}
                          className={`py-2 px-2.5 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-45 transition-colors whitespace-nowrap min-h-[38px] ${
                            showHintStroke
                              ? 'bg-teal-600 dark:bg-teal-500 border-teal-700 dark:border-teal-400 text-white dark:text-slate-950 font-bold shadow-2xs'
                              : 'bg-white dark:bg-[#131c2e] hover:bg-slate-50 dark:hover:bg-slate-800/70 border-slate-200 dark:border-slate-700/80 text-slate-700 dark:text-slate-200'
                          }`}
                          title={t('modal.hintTitle')}
                        >
                          <Lightbulb className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">{t('modal.hintShort')}</span>
                        </button>

                        {practiceSubMode === 'guided' && (
                          <button
                            type="button"
                            disabled={isPracticeFinished}
                            onClick={() => setShowStartMarker((v) => !v)}
                            className={`py-2 px-2.5 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-45 transition-colors whitespace-nowrap min-h-[38px] ${
                              showStartMarker
                                ? 'bg-teal-50 dark:bg-teal-950/60 border-teal-300 dark:border-teal-700/80 text-teal-800 dark:text-teal-300'
                                : 'bg-white dark:bg-[#131c2e] hover:bg-slate-50 dark:hover:bg-slate-800/70 border-slate-200 dark:border-slate-700/80 text-slate-700 dark:text-slate-200'
                            }`}
                            title={t('modal.startDotTitle')}
                          >
                            <Target className="w-3.5 h-3.5 shrink-0" />
                            <span className="truncate">{t('practice.startDot')}</span>
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={handleTogglePracticeGrid}
                          className={`py-2 px-2.5 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap min-h-[38px] ${
                            effectiveShowGrid
                              ? 'bg-teal-50 dark:bg-teal-950/60 border-teal-300 dark:border-teal-700/80 text-teal-800 dark:text-teal-300'
                              : 'bg-white dark:bg-[#131c2e] hover:bg-slate-50 dark:hover:bg-slate-800/70 border-slate-200 dark:border-slate-700/80 text-slate-700 dark:text-slate-200'
                          }`}
                          title={t('modal.gridTitle')}
                        >
                          <Grid3X3 className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">{t('grid')}</span>
                        </button>
                      </div>

                      {/* Stroke Flow Controls: Undo / Skip / Reset */}
                      <div className="grid grid-cols-3 gap-2 pt-2.5 border-t border-slate-200/70 dark:border-slate-700/80">
                        <button
                          type="button"
                          onClick={undoLastStroke}
                          disabled={completedStrokeIndices.length === 0}
                          className="py-2 px-2.5 bg-white dark:bg-[#131c2e] hover:bg-slate-50 dark:hover:bg-slate-800/70 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700/80 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-40 transition-colors whitespace-nowrap min-h-[38px]"
                          title={t('modal.undoTitle')}
                        >
                          <Undo2 className="w-3.5 h-3.5 shrink-0" />
                          <span>{t('undo')}</span>
                        </button>

                        <button
                          type="button"
                          onClick={skipCurrentStroke}
                          disabled={isPracticeFinished || practiceStrokes.length === 0}
                          className="py-2 px-2.5 bg-white dark:bg-[#131c2e] hover:bg-slate-50 dark:hover:bg-slate-800/70 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700/80 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-40 transition-colors whitespace-nowrap min-h-[38px]"
                          title={t('modal.skipTitle')}
                        >
                          <SkipForward className="w-3.5 h-3.5 shrink-0" />
                          <span>{t('modal.skipShort')}</span>
                        </button>

                        <button
                          type="button"
                          onClick={resetPracticeTest}
                          className="py-2 px-2.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 border border-slate-200/80 dark:border-slate-700/80 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap min-h-[38px]"
                          title={t('modal.resetTitle')}
                        >
                          <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                          <span>{t('retry')}</span>
                        </button>
                      </div>
                    </>
                  ) : (
                    /* Freehand Mode Controls */
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <span className="text-xs font-semibold text-slate-700 dark:text-slate-200 block">
                          {t('practice.inkColorShort')}
                        </span>
                        <div className="flex items-center gap-2.5 flex-wrap">
                          {[
                            { color: '#0f766e', label: t('colors.tealJade') },
                            { color: '#2563eb', label: t('colors.blue') },
                            { color: '#dc2626', label: t('colors.red') },
                            { color: '#16a34a', label: t('colors.green') },
                            { color: '#9333ea', label: t('colors.purple') },
                            { color: '#d97706', label: t('colors.amber') },
                            { color: '#0f172a', label: t('colors.inkBlack') },
                          ].map(({ color, label }) => (
                            <button
                              key={color}
                              type="button"
                              onClick={() => setPenColor(color)}
                              style={{ backgroundColor: color }}
                              className={`w-7 h-7 rounded-full border-2 transition-transform cursor-pointer ${
                                penColor === color
                                  ? 'scale-110 border-white ring-2 ring-teal-600 shadow-xs'
                                  : 'border-transparent hover:scale-105'
                              }`}
                              title={label}
                              aria-label={label}
                            />
                          ))}
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setShowGhostGuide((v) => !v)}
                          className={`py-2 px-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap min-h-[38px] ${
                            showGhostGuide
                              ? 'bg-teal-50 dark:bg-teal-950/60 border-teal-300 dark:border-teal-700/80 text-teal-800 dark:text-teal-300'
                              : 'bg-white dark:bg-[#131c2e] hover:bg-slate-50 dark:hover:bg-slate-800/70 border-slate-200 dark:border-slate-700/80 text-slate-700 dark:text-slate-200'
                          }`}
                        >
                          <Ghost className="w-3.5 h-3.5 shrink-0" />
                          <span>{t('ghostGuide')}</span>
                        </button>

                        <button
                          type="button"
                          onClick={handleTogglePracticeGrid}
                          className={`py-2 px-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap min-h-[38px] ${
                            effectiveShowGrid
                              ? 'bg-teal-50 dark:bg-teal-950/60 border-teal-300 dark:border-teal-700/80 text-teal-800 dark:text-teal-300'
                              : 'bg-white dark:bg-[#131c2e] hover:bg-slate-50 dark:hover:bg-slate-800/70 border-slate-200 dark:border-slate-700/80 text-slate-700 dark:text-slate-200'
                          }`}
                        >
                          <Grid3X3 className="w-3.5 h-3.5 shrink-0" />
                          <span>{t('grid')}</span>
                        </button>
                      </div>

                      <div className="pt-2 border-t border-slate-200/70 dark:border-slate-700/80">
                        <button
                          type="button"
                          onClick={clearCanvas}
                          className="w-full py-2.5 px-3 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#131c2e] hover:bg-rose-50 dark:hover:bg-rose-950/50 hover:border-rose-200 hover:text-rose-700 text-slate-700 dark:text-slate-200 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                        >
                          <RefreshCw className="w-3.5 h-3.5 shrink-0" />
                          <span>{t('practice.clearCanvas')}</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
          </div>
        </div>

        {/* Footer info & Navigation */}
        <div className="shrink-0 px-4 sm:px-6 py-2.5 sm:py-3 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-[11px] text-slate-500 dark:text-slate-400 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span>{t('modal.footerTitle')}</span>
            <span className="hidden sm:inline text-slate-400 font-mono">
              {t('modal.footerShortcut')}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {kanjiList && kanjiList.length > 1 && (
              <div className="flex items-center gap-1 sm:hidden">
                <button
                  type="button"
                  onClick={goToPrev}
                  disabled={!hasPrev}
                  className="px-2.5 py-1 bg-white dark:bg-[#131c2e] border border-slate-200 dark:border-slate-700/80 rounded-lg text-slate-700 dark:text-slate-200 font-bold disabled:opacity-30 text-xs flex items-center gap-0.5"
                >
                  <ChevronLeft className="w-3.5 h-3.5" /> {t('modal.prevShort')}
                </button>
                <button
                  type="button"
                  onClick={goToNext}
                  disabled={!hasNext}
                  className="px-2.5 py-1 bg-white dark:bg-[#131c2e] border border-slate-200 dark:border-slate-700/80 rounded-lg text-slate-700 dark:text-slate-200 font-bold disabled:opacity-30 text-xs flex items-center gap-0.5"
                >
                  {t('modal.nextShort')} <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
            <button
              onClick={onClose}
              className="px-4 py-1.5 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-xs font-bold cursor-pointer transition-colors shadow-2xs"
            >
              {t('common:close')}
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
    {nestedKanjiItem && (
      <PracticeModal
        item={nestedKanjiItem}
        stackDepth={stackDepth + 1}
        showGrid={showGrid}
        onToggleGrid={onToggleGrid}
        onClose={() => setNestedKanjiItem(null)}
        onCopyImage={onCopyImage}
        onDownloadPng={onDownloadPng}
        onSelectKanji={onSelectKanji}
        onDetailLoaded={onDetailLoaded}
      />
    )}
    </>
  );
};
