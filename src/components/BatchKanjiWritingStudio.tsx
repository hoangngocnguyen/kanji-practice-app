import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Award,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  EyeOff,
  Ghost,
  Grid3X3,
  Lightbulb,
  PenTool,
  RefreshCw,
  RotateCcw,
  SkipForward,
  Target,
  ThumbsUp,
  Undo2,
  Volume2,
  X,
  Zap,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../context/ThemeContext';
import { useLocale } from '../context/LocaleContext';
import { useKanji } from '../context/KanjiContext';
import { useDecks } from '../context/DeckContext';
import { FolderKanjiItem, SrsRating } from '../types/deck';
import { KanjiGridOverlay } from './KanjiGridOverlay';
import { KanjiSvgView } from './KanjiSvgView';
import { adaptStrokeColorForTheme } from './StrokeAnimation';
import { StrokeHintGuide } from './StrokeHintGuide';
import { RadicalChunkBar, RadicalChunkToast } from './RadicalChunkBar';
import {
  CHUNK_NOTICE_DURATION_MS,
  PracticeStrokeMeta,
  RadicalChunk,
  parsePracticeKanjiSvg,
  findNewlyCompletedChunk,
  formatChunkFormula,
  getRadicalChunkColor,
} from '../utils/kanjiStrokeMeta';
import { fetchKanjiSvg, saveKanjiSvgToCache } from '../utils/kanji';
import {
  evaluateUserStroke,
  Point,
  sampleSvgPathPoints,
  StrokeEvaluationResult,
} from '../utils/strokeMatcher';
import { recordKanjiMistake, recordKanjiSuccess } from '../services/mistakeBankService';
import { getKanjiInfo } from '../data/kanjiDictionary';
import { getEnglishMeaningsSync, preloadEnglishMeanings } from '../services/kanjiEnService';
import { cleanMeaningsList, cleanReadingsList } from '../utils/kanjiApi';
import { formatIntervalLabel, previewNextIntervals } from '../utils/srsAlgorithm';
import { speakJapanese } from '../utils/speech';
import { getJlptBadgeClass } from '../utils/colorUtils';

export interface WritingStudioKanjiEntry {
  kanji: string;
  hex?: string;
  svgUrl?: string;
  hanViet?: string;
  onReadings?: string[];
  kunReadings?: string[];
  meanings?: string[];
  strokeCount?: number;
  jlptLevel?: string | null;
  compoundSamples?: Array<{ word: string; reading: string; meaning: string }>;
  srsItem?: FolderKanjiItem;
}

interface CharPracticeResult {
  completed: boolean;
  bestScore: number;
  lastScore: number;
  attempts: number;
  hadMistake: boolean;
  srsRating?: SrsRating;
  srsIntervalLabel?: string;
}

interface BatchKanjiWritingStudioProps {
  title: string;
  entries: WritingStudioKanjiEntry[];
  sourceMode: 'strokes' | 'deck';
  folderId?: string | null;
  initialKanji?: string;
  initialGrid?: boolean;
  onInspectKanji: (kanjiChar: string, allChars: string[]) => void;
  onClose: () => void;
}

const AUTO_ADVANCE_MS = 800;
const AUTO_ADVANCE_WITH_TOAST_MS = 1500;

function getKanjiHex(char: string): string {
  const codePoint = char.codePointAt(0) ?? char.charCodeAt(0);
  return codePoint.toString(16).toLowerCase().padStart(5, '0');
}

function getKanjiSvgUrl(hex: string): string {
  return `https://cdn.jsdelivr.net/gh/kanjivg/kanjivg/kanji/${hex}.svg`;
}

export const BatchKanjiWritingStudio: React.FC<BatchKanjiWritingStudioProps> = ({
  title,
  entries,
  sourceMode,
  folderId,
  initialKanji,
  initialGrid = true,
  onInspectKanji,
  onClose,
}) => {
  const { isDark } = useTheme();
  const { locale, isEn, showHanViet } = useLocale();
  const { t } = useTranslation(['kanji', 'srs', 'common']);
  const { enrichedDetails, inspectedKanji } = useKanji();
  const { srsConfig, gradeKanjiCharSrs } = useDecks();

  const [enMeaningsReady, setEnMeaningsReady] = useState(false);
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

  const [practiceEntries, setPracticeEntries] = useState<WritingStudioKanjiEntry[]>(entries);
  useEffect(() => {
    setPracticeEntries(entries);
  }, [entries]);

  const [activeIndex, setActiveIndex] = useState<number>(() => {
    if (!initialKanji) return 0;
    const idx = entries.findIndex((e) => e.kanji === initialKanji);
    return idx >= 0 ? idx : 0;
  });

  useEffect(() => {
    if (practiceEntries.length === 0) return;
    if (activeIndex >= practiceEntries.length) {
      setActiveIndex(Math.max(0, practiceEntries.length - 1));
    }
  }, [activeIndex, practiceEntries.length]);

  const [charResults, setCharResults] = useState<Record<string, CharPracticeResult>>({});
  const [showSummary, setShowSummary] = useState(false);

  // Persistent writing configuration across characters
  const [practiceSubMode, setPracticeSubMode] = useState<'guided' | 'blind' | 'free'>('guided');
  const [showGrid, setShowGrid] = useState<boolean>(initialGrid);
  const [showGhostGuide, setShowGhostGuide] = useState<boolean>(true);
  const [showHintStroke, setShowHintStroke] = useState<boolean>(false);
  const [isAutoHintActive, setIsAutoHintActive] = useState<boolean>(false);
  const [showStartMarker, setShowStartMarker] = useState<boolean>(true);
  const [penColor, setPenColor] = useState<string>('#0f766e');
  const [autoAdvance, setAutoAdvance] = useState<boolean>(true);

  // Current character canvas & stroke grading state
  const [practiceStrokes, setPracticeStrokes] = useState<PracticeStrokeMeta[]>([]);
  const [practiceChunks, setPracticeChunks] = useState<RadicalChunk[]>([]);
  const [highlightedChunkIdx, setHighlightedChunkIdx] = useState<number | null>(null);
  const [completedChunkNotice, setCompletedChunkNotice] = useState<RadicalChunk | null>(null);
  const [strokeStartPoints, setStrokeStartPoints] = useState<Point[]>([]);
  const [currentStrokeIdx, setCurrentStrokeIdx] = useState<number>(0);
  const [completedStrokeIndices, setCompletedStrokeIndices] = useState<number[]>([]);
  const [strokeScores, setStrokeScores] = useState<number[]>([]);
  const [lastEvaluation, setLastEvaluation] = useState<StrokeEvaluationResult | null>(null);
  const [isPracticeFinished, setIsPracticeFinished] = useState<boolean>(false);
  const [isAutoAdvancing, setIsAutoAdvancing] = useState<boolean>(false);
  const [autoAdvanceDurationMs, setAutoAdvanceDurationMs] = useState<number>(AUTO_ADVANCE_MS);
  const [shrinkStarted, setShrinkStarted] = useState<boolean>(false);
  const [isWrongFlash, setIsWrongFlash] = useState<boolean>(false);
  const [isDrawing, setIsDrawing] = useState<boolean>(false);
  const [srsNotice, setSrsNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!isAutoAdvancing) {
      setShrinkStarted(false);
      return;
    }
    const raf = requestAnimationFrame(() => {
      setShrinkStarted(true);
    });
    return () => cancelAnimationFrame(raf);
  }, [isAutoAdvancing]);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const userPointsRef = useRef<Point[]>([]);
  const failClearTimerRef = useRef<number | null>(null);
  const autoAdvanceTimerRef = useRef<number | null>(null);
  const chunkNoticeTimerRef = useRef<number | null>(null);
  const consecutiveWritingFailsRef = useRef<number>(0);
  const hadWritingFailOnCharRef = useRef<boolean>(false);
  const chipRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const currentEntry = practiceEntries[activeIndex] || null;
  const currentChar = currentEntry?.kanji || '';
  const currentHex = currentEntry
    ? currentEntry.hex || getKanjiHex(currentEntry.kanji)
    : '';
  const currentSvgUrl = currentEntry
    ? currentEntry.svgUrl || getKanjiSvgUrl(currentHex)
    : '';

  const allQueueChars = useMemo(
    () => practiceEntries.map((e) => e.kanji),
    [practiceEntries]
  );

  const clearFailTimer = useCallback(() => {
    if (failClearTimerRef.current) {
      window.clearTimeout(failClearTimerRef.current);
      failClearTimerRef.current = null;
    }
  }, []);

  const clearAutoAdvanceTimer = useCallback(() => {
    if (autoAdvanceTimerRef.current) {
      window.clearTimeout(autoAdvanceTimerRef.current);
      autoAdvanceTimerRef.current = null;
    }
    setIsAutoAdvancing(false);
  }, []);

  const clearChunkNotice = useCallback(() => {
    if (chunkNoticeTimerRef.current) {
      window.clearTimeout(chunkNoticeTimerRef.current);
      chunkNoticeTimerRef.current = null;
    }
    setCompletedChunkNotice(null);
  }, []);

  const showChunkCompleteNotice = useCallback(
    (chunk: RadicalChunk) => {
      clearChunkNotice();
      setCompletedChunkNotice(chunk);
      chunkNoticeTimerRef.current = window.setTimeout(() => {
        setCompletedChunkNotice(null);
        chunkNoticeTimerRef.current = null;
      }, CHUNK_NOTICE_DURATION_MS);
    },
    [clearChunkNotice]
  );

  const clearCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  }, []);

  const resetCharacterCanvasState = useCallback(() => {
    clearFailTimer();
    clearAutoAdvanceTimer();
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
    setSrsNotice(null);
    consecutiveWritingFailsRef.current = 0;
    hadWritingFailOnCharRef.current = false;
    userPointsRef.current = [];
    clearCanvas();
  }, [clearAutoAdvanceTimer, clearCanvas, clearChunkNotice, clearFailTimer]);

  const switchPracticeMode = useCallback(
    (nextMode: 'guided' | 'blind' | 'free') => {
      clearFailTimer();
      clearAutoAdvanceTimer();
      clearChunkNotice();
      setHighlightedChunkIdx(null);
      setIsWrongFlash(false);
      setPracticeSubMode(nextMode);
      if (nextMode === 'guided') {
        resetCharacterCanvasState();
        setShowGhostGuide(true);
        setShowStartMarker(true);
      } else if (nextMode === 'blind') {
        resetCharacterCanvasState();
        setShowGhostGuide(false);
        setShowStartMarker(false);
      } else {
        setLastEvaluation(null);
        setShowHintStroke(false);
        setIsAutoHintActive(false);
        setIsPracticeFinished(false);
        userPointsRef.current = [];
        clearCanvas();
      }
    },
    [clearAutoAdvanceTimer, clearCanvas, clearChunkNotice, clearFailTimer, resetCharacterCanvasState]
  );

  // Load current Kanji SVG paths & prefetch next item
  useEffect(() => {
    if (!currentEntry || !currentHex || !currentSvgUrl) return;
    let cancelled = false;
    resetCharacterCanvasState();
    setPracticeStrokes([]);
    setPracticeChunks([]);
    setHighlightedChunkIdx(null);
    clearChunkNotice();
    setStrokeStartPoints([]);

    async function loadStrokes() {
      try {
        const text = await fetchKanjiSvg(currentSvgUrl, currentHex);
        if (cancelled) return;
        saveKanjiSvgToCache(currentSvgUrl, text);

        const parsed = parsePracticeKanjiSvg(text, currentChar, 'studio-stroke');
        setPracticeStrokes(parsed.strokes);
        setPracticeChunks(parsed.chunks);
        const startPoints = parsed.strokes.map((s) => {
          const pts = sampleSvgPathPoints(s.d, 4);
          return pts[0] || { x: 50, y: 50 };
        });
        setStrokeStartPoints(startPoints);
      } catch {
        // Fallback SVG view still renders smoothly
      }
    }

    void loadStrokes();

    // Prefetch next character SVG so 0.8s transition is instantaneous
    const nextEntry = practiceEntries[activeIndex + 1];
    if (nextEntry) {
      const nextHex = nextEntry.hex || getKanjiHex(nextEntry.kanji);
      const nextSvgUrl = nextEntry.svgUrl || getKanjiSvgUrl(nextHex);
      void fetchKanjiSvg(nextSvgUrl, nextHex).catch(() => {});
    }

    return () => {
      cancelled = true;
      clearFailTimer();
      clearAutoAdvanceTimer();
      clearChunkNotice();
    };
  }, [
    activeIndex,
    clearAutoAdvanceTimer,
    clearChunkNotice,
    clearFailTimer,
    currentChar,
    currentEntry,
    currentHex,
    currentSvgUrl,
    practiceEntries,
    resetCharacterCanvasState,
  ]);

  // Keep active quick-jump chip scrolled into view
  useEffect(() => {
    if (!currentChar) return;
    const chipEl = chipRefs.current[currentChar];
    if (chipEl) {
      chipEl.scrollIntoView({
        behavior: 'smooth',
        inline: 'center',
        block: 'nearest',
      });
    }
  }, [activeIndex, currentChar]);

  // Pause auto-advance timer immediately if user opens Detail Modal
  useEffect(() => {
    if (inspectedKanji) {
      clearAutoAdvanceTimer();
    }
  }, [clearAutoAdvanceTimer, inspectedKanji]);

  const goToIndex = useCallback(
    (targetIdx: number) => {
      if (targetIdx < 0 || targetIdx >= practiceEntries.length) return;
      clearAutoAdvanceTimer();
      setShowSummary(false);
      setActiveIndex(targetIdx);
    },
    [clearAutoAdvanceTimer, practiceEntries.length]
  );

  const handleGoNext = useCallback(() => {
    clearAutoAdvanceTimer();
    if (activeIndex + 1 < practiceEntries.length) {
      setActiveIndex((prev) => prev + 1);
    } else {
      setShowSummary(true);
    }
  }, [activeIndex, clearAutoAdvanceTimer, practiceEntries.length]);

  const handleGoPrev = useCallback(() => {
    clearAutoAdvanceTimer();
    if (activeIndex > 0) {
      setActiveIndex((prev) => prev - 1);
    }
  }, [activeIndex, clearAutoAdvanceTimer]);

  // Keyboard navigation: ← / → / Esc
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented || inspectedKanji) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }

      if (e.key === 'Escape') {
        e.preventDefault();
        if (showSummary) {
          setShowSummary(false);
        } else {
          onClose();
        }
        return;
      }

      if (showSummary) return;

      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handleGoPrev();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleGoNext();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleGoNext, handleGoPrev, inspectedKanji, onClose, showSummary]);

  const finishCharacter = useCallback(
    (finalScores: number[], advanceDelayMs: number = AUTO_ADVANCE_MS) => {
      if (!currentChar) return;
      const finalAvg = Math.round(
        finalScores.reduce((a, b) => a + b, 0) / (finalScores.length || 1)
      );
      const hadMistake = hadWritingFailOnCharRef.current;

      setHighlightedChunkIdx(null);
      setIsPracticeFinished(true);
      if (!hadMistake) {
        recordKanjiSuccess(currentChar);
      }

      setCharResults((prev) => {
        const existing = prev[currentChar];
        return {
          ...prev,
          [currentChar]: {
            completed: true,
            bestScore: Math.max(existing?.bestScore ?? 0, finalAvg),
            lastScore: finalAvg,
            attempts: (existing?.attempts ?? 0) + 1,
            hadMistake,
            srsRating: existing?.srsRating,
            srsIntervalLabel: existing?.srsIntervalLabel,
          },
        };
      });

      if (autoAdvance && !inspectedKanji) {
        clearAutoAdvanceTimer();
        setAutoAdvanceDurationMs(advanceDelayMs);
        setIsAutoAdvancing(true);
        autoAdvanceTimerRef.current = window.setTimeout(() => {
          autoAdvanceTimerRef.current = null;
          setIsAutoAdvancing(false);
          if (activeIndex + 1 < practiceEntries.length) {
            setActiveIndex((prev) => prev + 1);
          } else {
            setShowSummary(true);
          }
        }, advanceDelayMs);
      }
    },
    [
      activeIndex,
      autoAdvance,
      clearAutoAdvanceTimer,
      currentChar,
      inspectedKanji,
      practiceEntries.length,
    ]
  );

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
    if (
      practiceSubMode !== 'free' &&
      (isPracticeFinished || practiceStrokes.length === 0)
    ) {
      return;
    }

    const pt = getCanvasPoint(e);
    if (!pt) return;

    if (practiceSubMode !== 'free') {
      clearFailTimer();
      clearCanvas();
      setIsWrongFlash(false);
    }

    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {}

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

    const liveChunkIdx = practiceStrokes[currentStrokeIdx]?.chunkIndex ?? 0;
    ctx.lineWidth = e.pointerType === 'pen' ? 6.5 : 7;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle =
      practiceSubMode !== 'free'
        ? getRadicalChunkColor(liveChunkIdx, isDark)
        : adaptStrokeColorForTheme(penColor, isDark);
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
      } catch {}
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
      const evalResult = evaluateUserStroke(
        userPointsRef.current,
        currentStroke.d,
        canvas?.width || 280,
        canvas?.height || 280
      );
      setLastEvaluation(evalResult);

      if (evalResult.isPass) {
        consecutiveWritingFailsRef.current = 0;
        const nextScores = [...strokeScores, evalResult.score];
        setStrokeScores(nextScores);
        setCompletedStrokeIndices((prev) => [...prev, currentStrokeIdx]);
        setShowHintStroke(false);
        setIsAutoHintActive(false);
        setIsWrongFlash(false);
        userPointsRef.current = [];
        clearCanvas();

        const finishedChunk = findNewlyCompletedChunk(
          practiceChunks,
          completedStrokeIndices,
          currentStrokeIdx
        );
        if (finishedChunk) {
          showChunkCompleteNotice(finishedChunk);
        }

        if (currentStrokeIdx + 1 >= practiceStrokes.length) {
          finishCharacter(
            nextScores,
            finishedChunk ? AUTO_ADVANCE_WITH_TOAST_MS : AUTO_ADVANCE_MS
          );
        } else {
          setCurrentStrokeIdx((prev) => prev + 1);
        }
      } else {
        consecutiveWritingFailsRef.current += 1;
        hadWritingFailOnCharRef.current = true;
        if (consecutiveWritingFailsRef.current === 2 && currentChar) {
          recordKanjiMistake(currentChar, 'writing');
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
    clearAutoAdvanceTimer();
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
    const nextScores = [...strokeScores, 60];
    setStrokeScores(nextScores);
    setCompletedStrokeIndices((prev) => [...prev, currentStrokeIdx]);
    setShowHintStroke(false);
    setIsAutoHintActive(false);
    consecutiveWritingFailsRef.current = 0;
    userPointsRef.current = [];
    const finishedChunk = findNewlyCompletedChunk(
      practiceChunks,
      completedStrokeIndices,
      currentStrokeIdx
    );
    if (finishedChunk) {
      showChunkCompleteNotice(finishedChunk);
    }
    if (currentStrokeIdx + 1 >= practiceStrokes.length) {
      finishCharacter(
        nextScores,
        finishedChunk ? AUTO_ADVANCE_WITH_TOAST_MS : AUTO_ADVANCE_MS
      );
    } else {
      setCurrentStrokeIdx((prev) => prev + 1);
    }
  };

  const handleSrsGrade = (rating: SrsRating) => {
    if (!currentChar) return;
    const res = gradeKanjiCharSrs(currentChar, rating, {
      folderId,
      mistakeSource: 'writing',
    });
    const label = res.nextIntervalLabel || '';
    setCharResults((prev) => ({
      ...prev,
      [currentChar]: {
        completed: prev[currentChar]?.completed ?? false,
        bestScore: prev[currentChar]?.bestScore ?? 0,
        lastScore: prev[currentChar]?.lastScore ?? 0,
        attempts: prev[currentChar]?.attempts ?? 0,
        hadMistake: prev[currentChar]?.hadMistake ?? rating === 'hard',
        srsRating: rating,
        srsIntervalLabel: label,
      },
    }));
    const ratingWord =
      rating === 'hard' ? t('srs:hard') : rating === 'easy' ? t('srs:easy') : t('srs:good');
    setSrsNotice(
      label
        ? t('kanji:studio.srsSavedWithInterval', { rating: ratingWord, interval: label })
        : t('kanji:studio.srsSaved', { rating: ratingWord })
    );
  };

  const handleOpenDetailModal = () => {
    if (!currentChar) return;
    clearAutoAdvanceTimer();
    onInspectKanji(currentChar, allQueueChars);
  };

  // Resolve display info for current Kanji
  const resolvedInfo = useMemo(() => {
    if (!currentEntry) return null;
    const cachedDetail = enrichedDetails[currentEntry.kanji];
    const localDetail = getKanjiInfo(currentEntry.kanji);

    const hanViet = showHanViet
      ? (
          currentEntry.hanViet ||
          cachedDetail?.hanViet ||
          localDetail?.hanViet ||
          ''
        ).trim()
      : '';

    const onReadings = cleanReadingsList(
      currentEntry.onReadings?.length
        ? currentEntry.onReadings
        : cachedDetail?.on?.length
        ? cachedDetail.on
        : localDetail?.on
    );

    const kunReadings = cleanReadingsList(
      currentEntry.kunReadings?.length
        ? currentEntry.kunReadings
        : cachedDetail?.kun?.length
        ? cachedDetail.kun
        : localDetail?.kun
    );

    void enMeaningsReady;
    const enMeanings = isEn
      ? getEnglishMeaningsSync(currentEntry.kanji)
      : [];

    const meanings = isEn
      ? enMeanings.length > 0
        ? enMeanings
        : cleanMeaningsList(cachedDetail?.meanings || localDetail?.meanings)
      : cleanMeaningsList(
          currentEntry.meanings?.length
            ? currentEntry.meanings
            : cachedDetail?.meanings?.length
            ? cachedDetail.meanings
            : localDetail?.meanings
        );

    const strokeCount =
      practiceStrokes.length ||
      currentEntry.strokeCount ||
      cachedDetail?.strokeCount ||
      localDetail?.strokeCount ||
      null;

    const jlptLevel =
      currentEntry.jlptLevel ??
      cachedDetail?.jlpt ??
      localDetail?.jlpt ??
      null;

    const compounds =
      currentEntry.compoundSamples && currentEntry.compoundSamples.length > 0
        ? currentEntry.compoundSamples.slice(0, 3)
        : (cachedDetail?.examples || localDetail?.examples || [])
            .slice(0, 3)
            .map((ex) => ({
              word: ex.word,
              reading: ex.reading,
              meaning: ex.meaning,
            }));

    return {
      hanViet,
      onReadings,
      kunReadings,
      meanings,
      strokeCount,
      jlptLevel,
      compounds,
    };
  }, [
    currentEntry,
    enMeaningsReady,
    enrichedDetails,
    isEn,
    practiceStrokes.length,
    showHanViet,
  ]);

  const completedCount = useMemo(
    () =>
      practiceEntries.filter((e) => charResults[e.kanji]?.completed).length,
    [charResults, practiceEntries]
  );

  const avgScore = Math.round(
    strokeScores.reduce((a, b) => a + b, 0) / (strokeScores.length || 1)
  );

  const sessionAvgScore = useMemo(() => {
    const done = practiceEntries
      .map((e) => charResults[e.kanji])
      .filter((r): r is CharPracticeResult => Boolean(r?.completed));
    if (done.length === 0) return 0;
    return Math.round(done.reduce((s, r) => s + r.bestScore, 0) / done.length);
  }, [charResults, practiceEntries]);

  const lowScoreEntries = useMemo(
    () =>
      practiceEntries.filter((e) => {
        const res = charResults[e.kanji];
        return res && (res.hadMistake || res.bestScore < 80);
      }),
    [charResults, practiceEntries]
  );

  const srsIntervals = useMemo(() => {
    if (sourceMode !== 'deck' || !currentEntry?.srsItem) return null;
    return previewNextIntervals(currentEntry.srsItem.srsState, srsConfig, locale);
  }, [currentEntry?.srsItem, locale, sourceMode, srsConfig]);

  if (!currentEntry || practiceEntries.length === 0) {
    return null;
  }

  return (
    <div
      id="batch-writing-studio"
      className="bg-white dark:bg-[#131c2e] rounded-2xl border border-teal-200/90 dark:border-teal-800/70 shadow-sm overflow-hidden animate-in fade-in duration-200"
    >
      {/* Top Studio Header */}
      <div className="px-4 sm:px-5 py-3 border-b border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/70 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white dark:bg-[#131c2e] border border-slate-200 dark:border-slate-700/80 hover:border-teal-300 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:text-teal-800 dark:hover:text-teal-300 transition-colors cursor-pointer shrink-0"
            title={t('kanji:studio.backTitle')}
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{t('kanji:studio.backBtn')}</span>
          </button>

          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-slate-100 truncate">
                {title}
              </h3>
              <span className="text-xs font-bold text-teal-800 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800/70 px-2 py-0.5 rounded-lg tabular-nums shrink-0">
                {t('kanji:studio.progressCount', {
                  done: completedCount,
                  total: practiceEntries.length,
                })}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              setAutoAdvance((prev) => {
                if (prev) clearAutoAdvanceTimer();
                return !prev;
              });
            }}
            className={`px-2.5 py-1.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
              autoAdvance
                ? 'bg-teal-50 dark:bg-teal-950/60 border-teal-300 dark:border-teal-700/80 text-teal-800 dark:text-teal-300'
                : 'bg-white dark:bg-[#131c2e] border-slate-200 dark:border-slate-700/80 text-slate-600 dark:text-slate-300'
            }`}
            title={t('kanji:studio.autoNextTitle')}
          >
            <Zap className={`w-3.5 h-3.5 ${autoAdvance ? 'text-teal-700 dark:text-teal-400' : 'text-slate-400'}`} />
            <span>{t('kanji:studio.autoNextLabel')}</span>
            <span
              className={`px-1.5 py-0.5 rounded-full text-xs font-bold ${
                autoAdvance
                  ? 'bg-teal-700 text-white'
                  : 'bg-slate-200 dark:bg-slate-700 text-slate-500 dark:text-slate-400'
              }`}
            >
              {autoAdvance ? t('kanji:animation.onShort') : t('kanji:animation.offShort')}
            </span>
          </button>

          {completedCount > 0 && !showSummary && (
            <button
              type="button"
              onClick={() => {
                clearAutoAdvanceTimer();
                setShowSummary(true);
              }}
              className="px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#131c2e] hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer whitespace-nowrap"
            >
              {t('kanji:studio.summaryBtn')}
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            title={t('kanji:studio.closeTitle')}
            aria-label={t('kanji:studio.closeTitle')}
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Quick-Jump Horizontal Queue Strip */}
      <div className="px-3 sm:px-5 py-2.5 border-b border-slate-100 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-900/40">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
          {practiceEntries.map((entry, idx) => {
            const isActive = !showSummary && idx === activeIndex;
            const res = charResults[entry.kanji];
            const isDone = Boolean(res?.completed);
            const hasLowScore = Boolean(res && (res.hadMistake || res.bestScore < 80));

            return (
              <button
                key={`${entry.kanji}-${idx}`}
                ref={(el) => {
                  chipRefs.current[entry.kanji] = el;
                }}
                type="button"
                onClick={() => goToIndex(idx)}
                className={`relative shrink-0 min-w-[46px] h-12 px-2 rounded-xl border flex flex-col items-center justify-center transition-all cursor-pointer select-none ${
                  isActive
                    ? 'bg-teal-700 text-white border-teal-800 shadow-sm ring-2 ring-teal-500/25 scale-[1.03]'
                    : isDone
                    ? hasLowScore
                      ? 'bg-amber-50/80 dark:bg-amber-950/35 border-amber-300/80 dark:border-amber-800/70 text-slate-900 dark:text-slate-100 hover:border-amber-400'
                      : 'bg-emerald-50/80 dark:bg-emerald-950/40 border-emerald-300/80 dark:border-emerald-800/70 text-slate-900 dark:text-slate-100 hover:border-emerald-400'
                    : 'bg-white dark:bg-[#131c2e] border-slate-200 dark:border-slate-700/80 text-slate-800 dark:text-slate-200 hover:border-teal-300 hover:bg-teal-50/40 dark:hover:bg-teal-950/40'
                }`}
                title={`${entry.kanji}${isDone ? ` · ${res.bestScore}%` : ''}`}
              >
                <span className="font-kanji text-lg font-bold leading-none">
                  {entry.kanji}
                </span>
                {isDone ? (
                  <span
                    className={`text-[11px] font-bold font-mono tabular-nums mt-0.5 leading-none ${
                      isActive
                        ? 'text-teal-100'
                        : hasLowScore
                        ? 'text-amber-700 dark:text-amber-400'
                        : 'text-emerald-700 dark:text-emerald-400'
                    }`}
                  >
                    {res.bestScore}%
                  </span>
                ) : (
                  <span
                    className={`text-[11px] font-mono tabular-nums mt-0.5 leading-none ${
                      isActive ? 'text-teal-100' : 'text-slate-400'
                    }`}
                  >
                    #{idx + 1}
                  </span>
                )}
                {isDone && (
                  <span
                    className={`absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full flex items-center justify-center ${
                      hasLowScore ? 'bg-amber-500 text-white' : 'bg-emerald-600 text-white'
                    }`}
                  >
                    <Check className="w-2.5 h-2.5 stroke-[3]" />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Studio Body or Summary View */}
      {showSummary ? (
        <div className="p-6 sm:p-8 max-w-2xl mx-auto text-center space-y-5">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800/70 flex items-center justify-center text-teal-700 dark:text-teal-400">
            <Award className="w-7 h-7" />
          </div>

          <div className="space-y-1.5">
            <h4 className="text-lg sm:text-xl font-black text-slate-900 dark:text-slate-100">
              {t('kanji:studio.summaryTitle')}
            </h4>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 tabular-nums">
              {t('kanji:studio.summaryStats', {
                done: completedCount,
                total: practiceEntries.length,
                avg: sessionAvgScore,
              })}
            </p>
          </div>

          {lowScoreEntries.length > 0 && (
            <div className="bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/90 dark:border-amber-800/70 rounded-2xl p-4 space-y-2.5 text-left">
              <div className="text-xs font-bold text-amber-900 dark:text-amber-300">
                {t('kanji:studio.needsPracticeTitle', { count: lowScoreEntries.length })}
              </div>
              <div className="flex flex-wrap gap-2">
                {lowScoreEntries.map((entry) => {
                  const res = charResults[entry.kanji];
                  const origIdx = practiceEntries.findIndex(
                    (e) => e.kanji === entry.kanji
                  );
                  return (
                    <button
                      key={entry.kanji}
                      type="button"
                      onClick={() => {
                        if (origIdx >= 0) goToIndex(origIdx);
                      }}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white dark:bg-[#131c2e] border border-amber-200 dark:border-amber-800/70 hover:border-teal-500 text-xs font-bold text-slate-900 dark:text-slate-100 cursor-pointer"
                    >
                      <span className="font-kanji text-base">{entry.kanji}</span>
                      {res && (
                        <span className="text-xs font-mono tabular-nums text-amber-700 dark:text-amber-400">
                          {res.bestScore}%
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
            {lowScoreEntries.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setPracticeEntries(lowScoreEntries);
                  setShowSummary(false);
                  setActiveIndex(0);
                }}
                className="px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs sm:text-[13px] font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Target className="w-4 h-4" />
                <span>{t('kanji:studio.practiceWeakOnly', { count: lowScoreEntries.length })}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                setPracticeEntries(entries);
                setCharResults({});
                setShowSummary(false);
                setActiveIndex(0);
              }}
              className="px-4 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs sm:text-[13px] font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>{t('kanji:studio.restartAll')}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-xs sm:text-[13px] font-semibold cursor-pointer"
            >
              {t('kanji:studio.backBtn')}
            </button>
          </div>
        </div>
      ) : (
        <div className="p-4 sm:p-5 lg:p-6 space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start">
            {/* Left Column: Interactive Writing Canvas & Controls */}
            <div className="lg:col-span-7 space-y-3.5">
              {/* Mode Switcher */}
              <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700/80 text-xs">
                <button
                  type="button"
                  onClick={() => switchPracticeMode('guided')}
                  className={`py-1.5 px-2 rounded-lg font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                    practiceSubMode === 'guided'
                      ? 'bg-teal-700 text-white shadow-2xs'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Target className="w-3.5 h-3.5 shrink-0" />
                  <span>{t('kanji:modeGuided')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => switchPracticeMode('blind')}
                  className={`py-1.5 px-2 rounded-lg font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                    practiceSubMode === 'blind'
                      ? 'bg-teal-700 text-white shadow-2xs'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <EyeOff className="w-3.5 h-3.5 shrink-0" />
                  <span>{t('kanji:modeBlind')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => switchPracticeMode('free')}
                  className={`py-1.5 px-2 rounded-lg font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                    practiceSubMode === 'free'
                      ? 'bg-teal-700 text-white shadow-2xs'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <PenTool className="w-3.5 h-3.5 shrink-0" />
                  <span>{t('kanji:modeFree')}</span>
                </button>
              </div>

              {/* Writing Stage + Live Status */}
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
                <div className="sm:col-span-7 flex flex-col items-center justify-center">
                  <div
                    className={`relative w-full aspect-square max-w-[300px] bg-white dark:bg-[#131c2e] rounded-2xl border-2 shadow-inner overflow-hidden select-none transition-colors duration-150 ${
                      isWrongFlash
                        ? 'border-rose-400 bg-rose-50/10 dark:bg-rose-950/45'
                        : isPracticeFinished && practiceSubMode !== 'free'
                        ? 'border-emerald-400 dark:border-emerald-700'
                        : 'border-slate-200 dark:border-slate-700/80'
                    }`}
                  >
                    {showGrid && <KanjiGridOverlay />}

                    <RadicalChunkToast
                      chunk={practiceSubMode !== 'free' ? completedChunkNotice : null}
                      isDark={isDark}
                      isEn={isEn}
                    />

                    {practiceStrokes.length > 0 ? (
                      <svg
                        viewBox="0 0 109 109"
                        className="absolute inset-0 w-full h-full pointer-events-none select-none"
                        aria-hidden="true"
                      >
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
                              <path key={`sg-${s.id}-${idx}`} d={s.d} />
                            ))}
                          </g>
                        )}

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
                                    key={`shl-${s.id}-${s.index}`}
                                    d={s.d}
                                    stroke={getRadicalChunkColor(s.chunkIndex, isDark)}
                                    strokeOpacity={0.28}
                                  />
                                ))}
                            </g>
                          )}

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
                                  key={`sd-${s.id}-${idx}`}
                                  d={s.d}
                                  style={{
                                    stroke: color,
                                    strokeWidth:
                                      highlightedChunkIdx === s.chunkIndex ? 5.2 : 4.5,
                                    strokeOpacity: isChunkDimmed ? 0.28 : 1,
                                    transition: 'stroke-opacity 150ms ease',
                                  }}
                                />
                              );
                            })}
                          </g>
                        )}

                        {practiceSubMode !== 'free' &&
                          !isPracticeFinished &&
                          practiceStrokes[currentStrokeIdx] &&
                          (showHintStroke ? (
                            <StrokeHintGuide
                              key={`studio-hint-${currentChar}-${currentStrokeIdx}`}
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
                          svgUrl={currentSvgUrl}
                          kanji={currentChar}
                          monochrome={true}
                          className="w-full h-full object-contain pointer-events-none select-none opacity-25"
                        />
                      )
                    )}

                    <canvas
                      ref={canvasRef}
                      width={280}
                      height={280}
                      onPointerDown={startDrawing}
                      onPointerMove={draw}
                      onPointerUp={stopDrawing}
                      onPointerCancel={stopDrawing}
                      className="absolute inset-0 w-full h-full cursor-crosshair touch-none z-10"
                      title={t('kanji:practice.canvasTitle')}
                    />

                    {/* Completed Character Overlay */}
                    {practiceSubMode !== 'free' && isPracticeFinished && (
                      <div className="absolute inset-x-3 bottom-3 bg-white/95 dark:bg-[#131c2e]/95 backdrop-blur-xs rounded-xl border border-emerald-200 dark:border-emerald-800/80 shadow-lg p-3 z-20 space-y-2 animate-in fade-in zoom-in-95 duration-150">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                            <span className="text-xs font-extrabold text-slate-900 dark:text-slate-100 truncate">
                              {t('kanji:practice.completedChar', { char: currentChar })}
                            </span>
                          </div>
                          <span className="text-sm font-black font-mono tabular-nums text-teal-700 dark:text-teal-400 shrink-0">
                            {avgScore}%
                          </span>
                        </div>

                        {practiceChunks.length >= 2 && (
                          <p className="text-xs font-bold text-slate-700 dark:text-slate-200 font-kanji">
                            {formatChunkFormula(practiceChunks, currentChar, isEn)}
                          </p>
                        )}

                        {isAutoAdvancing && (
                          <div className="space-y-1">
                            <div className="text-xs font-medium text-teal-700 dark:text-teal-300">
                              {activeIndex + 1 < practiceEntries.length
                                ? t('kanji:studio.advancingNext')
                                : t('kanji:studio.advancingSummary')}
                            </div>
                            <div className="w-full h-1 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                              <div
                                className={`h-full bg-teal-600 rounded-full transition-[width] ease-linear ${
                                  shrinkStarted ? 'w-0' : 'w-full'
                                }`}
                                style={{ transitionDuration: `${autoAdvanceDurationMs}ms` }}
                              />
                            </div>
                          </div>
                        )}

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={resetCharacterCanvasState}
                            className="flex-1 py-1.5 px-2.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-xs font-bold inline-flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap"
                          >
                            <RotateCcw className="w-3 h-3" />
                            <span>
                              {isAutoAdvancing
                                ? t('kanji:studio.stayRewrite')
                                : t('kanji:reset')}
                            </span>
                          </button>

                          <button
                            type="button"
                            onClick={handleGoNext}
                            className="flex-1 py-1.5 px-2.5 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold inline-flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap"
                          >
                            <span>
                              {activeIndex + 1 < practiceEntries.length
                                ? t('kanji:studio.nextNow')
                                : t('kanji:studio.summaryBtn')}
                            </span>
                            <ArrowRight className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Live Feedback & Progress */}
                <div className="sm:col-span-5 space-y-3">
                  {practiceSubMode !== 'free' ? (
                    <>
                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-xs tabular-nums">
                          <div className="font-bold text-slate-800 dark:text-slate-100">
                            {isPracticeFinished ? (
                              <span className="text-emerald-700 dark:text-emerald-400">
                                {t('kanji:practice.doneProgress', {
                                  total: practiceStrokes.length,
                                })}
                              </span>
                            ) : (
                              <span>
                                {t('kanji:practice.strokeLabel')}{' '}
                                <strong className="text-teal-700 dark:text-teal-400 font-black">
                                  {Math.min(
                                    currentStrokeIdx + 1,
                                    practiceStrokes.length || 1
                                  )}
                                </strong>{' '}
                                / {practiceStrokes.length || '?'}
                              </span>
                            )}
                          </div>
                          {strokeScores.length > 0 && (
                            <div className="text-slate-500 dark:text-slate-400 font-medium">
                              {t('kanji:practice.avgLabel')}{' '}
                              <strong className="text-slate-900 dark:text-slate-100 font-mono">
                                {avgScore}%
                              </strong>
                            </div>
                          )}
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

                      <div
                        className={`min-h-[68px] rounded-xl border px-3 py-2.5 flex items-center justify-between gap-2 text-xs ${
                          lastEvaluation && !isPracticeFinished
                            ? lastEvaluation.isPass
                              ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800/70 text-emerald-900 dark:text-emerald-200'
                              : 'bg-rose-50 dark:bg-rose-950/45 border-rose-200 dark:border-rose-800/70 text-rose-900 dark:text-rose-200'
                            : 'bg-slate-50/80 dark:bg-slate-900 border-slate-200/80 dark:border-slate-700/80 text-slate-600 dark:text-slate-300'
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
                                      ? t('kanji:practice.passStroke')
                                      : t('kanji:practice.wrongStroke')
                                    : lastEvaluation.feedback}
                                </div>
                                {!lastEvaluation.isPass && isAutoHintActive && (
                                  <div className="text-xs font-medium text-teal-700 dark:text-teal-300">
                                    {t('kanji:practice.autoHintActive')}
                                  </div>
                                )}
                              </div>
                            </div>
                            <span className="font-mono font-bold tabular-nums shrink-0 text-xs">
                              {lastEvaluation.score}%
                            </span>
                          </>
                        ) : (
                          <div className="leading-relaxed">
                            {practiceSubMode === 'blind'
                              ? t('kanji:practice.blindHint')
                              : t('kanji:practice.guidedHintModal')}
                          </div>
                        )}
                      </div>
                    </>
                  ) : (
                    <div className="space-y-3">
                      <div className="min-h-[68px] rounded-xl border border-slate-200/80 dark:border-slate-700/80 bg-slate-50/80 dark:bg-slate-900 px-3 py-2.5 flex items-center text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                        {t('kanji:practice.freeHint')}
                      </div>

                      <div className="space-y-2">
                        <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
                          {t('kanji:practice.inkColor')}
                        </span>
                        <div className="flex items-center gap-2 flex-wrap">
                          {[
                            { color: '#0f766e', bgClass: 'bg-[#0f766e]', label: t('kanji:colors.teal') },
                            { color: '#2563eb', bgClass: 'bg-[#2563eb]', label: t('kanji:colors.blue') },
                            { color: '#dc2626', bgClass: 'bg-[#dc2626]', label: t('kanji:colors.red') },
                            { color: '#16a34a', bgClass: 'bg-[#16a34a]', label: t('kanji:colors.green') },
                            { color: '#0f172a', bgClass: 'bg-[#0f172a]', label: t('kanji:colors.inkBlack') },
                          ].map(({ color, bgClass, label }) => (
                            <button
                              key={color}
                              type="button"
                              onClick={() => setPenColor(color)}
                              className={`w-7 h-7 rounded-full border-2 cursor-pointer transition-transform ${bgClass} ${
                                penColor === color
                                  ? 'scale-110 border-white ring-2 ring-teal-600'
                                  : 'border-transparent hover:scale-105'
                              }`}
                              title={label}
                              aria-label={label}
                            />
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Canvas Controls Bar */}
              <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setShowGhostGuide((v) => !v)}
                    className={`px-2.5 py-1.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
                      showGhostGuide
                        ? 'bg-teal-50 dark:bg-teal-950/60 border-teal-300 dark:border-teal-700/80 text-teal-800 dark:text-teal-300'
                        : 'bg-white dark:bg-[#131c2e] hover:bg-slate-50 dark:hover:bg-slate-800/70 border-slate-200 dark:border-slate-700/80 text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    <Ghost className="w-3.5 h-3.5 shrink-0" />
                    <span>{t('kanji:ghostGuide')}</span>
                  </button>

                  {practiceSubMode !== 'free' && (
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
                      className={`px-2.5 py-1.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors disabled:opacity-45 ${
                        showHintStroke
                          ? 'bg-teal-600 dark:bg-teal-500 border-teal-700 dark:border-teal-400 text-white dark:text-slate-950 font-bold'
                          : 'bg-white dark:bg-[#131c2e] hover:bg-slate-50 dark:hover:bg-slate-800/70 border-slate-200 dark:border-slate-700/80 text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      <Lightbulb className="w-3.5 h-3.5 shrink-0" />
                      <span>{t('kanji:hintStroke')}</span>
                    </button>
                  )}

                  {practiceSubMode === 'guided' && (
                    <button
                      type="button"
                      disabled={isPracticeFinished}
                      onClick={() => setShowStartMarker((v) => !v)}
                      className={`px-2.5 py-1.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors disabled:opacity-45 ${
                        showStartMarker
                          ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-300 text-emerald-800 dark:text-emerald-300'
                          : 'bg-white dark:bg-[#131c2e] hover:bg-slate-50 dark:hover:bg-slate-800/70 border-slate-200 dark:border-slate-700/80 text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      <Target className="w-3.5 h-3.5 shrink-0" />
                      <span>{t('kanji:practice.startDot')}</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setShowGrid((v) => !v)}
                    className={`px-2.5 py-1.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
                      showGrid
                        ? 'bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-slate-600 text-slate-900 dark:text-slate-100'
                        : 'bg-white dark:bg-[#131c2e] hover:bg-slate-50 dark:hover:bg-slate-800/70 border-slate-200 dark:border-slate-700/80 text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    <Grid3X3 className="w-3.5 h-3.5 shrink-0" />
                    <span>{t('kanji:gridToggle')}</span>
                  </button>
                </div>

                {practiceSubMode !== 'free' ? (
                  <div className="flex items-center gap-1.5 ml-auto">
                    <button
                      type="button"
                      onClick={undoLastStroke}
                      disabled={completedStrokeIndices.length === 0}
                      className="py-1.5 px-2.5 bg-white dark:bg-[#131c2e] hover:bg-slate-50 dark:hover:bg-slate-800/70 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700/80 rounded-xl text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap cursor-pointer transition-colors disabled:opacity-40"
                    >
                      <Undo2 className="w-3.5 h-3.5 shrink-0" />
                      <span>{t('kanji:undo')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={skipCurrentStroke}
                      disabled={isPracticeFinished || practiceStrokes.length === 0}
                      className="py-1.5 px-2.5 bg-white dark:bg-[#131c2e] hover:bg-slate-50 dark:hover:bg-slate-800/70 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700/80 rounded-xl text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap cursor-pointer transition-colors disabled:opacity-40"
                    >
                      <SkipForward className="w-3.5 h-3.5 shrink-0" />
                      <span>{t('kanji:skip')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={resetCharacterCanvasState}
                      className="py-1.5 px-2.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-700/80 rounded-xl text-xs font-bold inline-flex items-center gap-1 whitespace-nowrap cursor-pointer transition-colors"
                    >
                      <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                      <span>{t('kanji:reset')}</span>
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={clearCanvas}
                    className="ml-auto py-1.5 px-3 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#131c2e] hover:bg-rose-50 dark:hover:bg-rose-950/50 hover:border-rose-200 hover:text-rose-700 text-slate-700 dark:text-slate-200 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
                  >
                    <RefreshCw className="w-3.5 h-3.5 shrink-0" />
                    <span>{t('common:clear')}</span>
                  </button>
                )}
              </div>
            </div>

            {/* Right Column: Compact Info Card (Clickable Kanji -> Detail Modal) + Optional Deck SRS */}
            <div className="lg:col-span-5 space-y-3.5">
              <div className="bg-slate-50/80 dark:bg-slate-900/70 rounded-2xl border border-slate-200/90 dark:border-slate-700/80 p-4 space-y-3.5">
                {/* Kanji Header: Clickable Glyph + Han-Viet / Badges + Audio */}
                <div className="flex items-start gap-3.5">
                  <button
                    type="button"
                    onClick={handleOpenDetailModal}
                    className="group relative w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-white dark:bg-[#131c2e] border-2 border-slate-200 dark:border-slate-700/80 hover:border-teal-600 dark:hover:border-teal-500 shadow-xs flex items-center justify-center shrink-0 transition-all cursor-pointer active:scale-95"
                    title={t('kanji:studio.inspectKanjiTitle', { char: currentChar })}
                    aria-label={t('kanji:studio.inspectKanjiTitle', { char: currentChar })}
                  >
                    <span className="font-kanji text-5xl sm:text-[54px] font-bold text-slate-900 dark:text-slate-100 leading-none group-hover:text-teal-800 dark:group-hover:text-teal-300 transition-colors">
                      {currentChar}
                    </span>
                    <span className="absolute bottom-1 right-1 p-1 rounded-md bg-slate-100/90 dark:bg-slate-800/90 text-slate-500 dark:text-slate-400 group-hover:text-teal-700 dark:group-hover:text-teal-300 transition-colors">
                      <ExternalLink className="w-3 h-3" />
                    </span>
                  </button>

                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        {showHanViet && resolvedInfo?.hanViet ? (
                          <div className="text-xl sm:text-2xl font-black uppercase tracking-wide text-slate-900 dark:text-slate-100 truncate">
                            {resolvedInfo.hanViet}
                          </div>
                        ) : (
                          <div className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-slate-100 line-clamp-2">
                            {resolvedInfo?.meanings?.[0] || currentChar}
                          </div>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => speakJapanese(currentChar)}
                        className="p-2 rounded-xl bg-white dark:bg-[#131c2e] border border-slate-200 dark:border-slate-700/80 hover:border-teal-400 text-slate-600 dark:text-slate-300 hover:text-teal-700 dark:hover:text-teal-300 transition-colors cursor-pointer shrink-0"
                        title={t('kanji:animation.listenTitle')}
                        aria-label={t('kanji:animation.listenTitle')}
                      >
                        <Volume2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="flex items-center flex-wrap gap-1.5 text-xs">
                      {resolvedInfo?.jlptLevel && (
                        <span
                          className={`px-2 py-0.5 rounded-md font-bold border ${getJlptBadgeClass(
                            resolvedInfo.jlptLevel
                          )}`}
                        >
                          {resolvedInfo.jlptLevel}
                        </span>
                      )}
                      {resolvedInfo?.strokeCount && (
                        <span className="px-2 py-0.5 rounded-md font-semibold bg-white dark:bg-[#131c2e] border border-slate-200 dark:border-slate-700/80 text-slate-600 dark:text-slate-300 tabular-nums">
                          {resolvedInfo.strokeCount} {t('kanji:unitStroke_other')}
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={handleOpenDetailModal}
                      className="text-xs font-semibold text-teal-700 dark:text-teal-400 hover:underline cursor-pointer inline-flex items-center gap-1"
                    >
                      <span>{t('kanji:studio.tapKanjiForDetail')}</span>
                    </button>
                  </div>
                </div>

                {/* Readings & Meanings */}
                <div className="space-y-2.5 pt-3 border-t border-slate-200/80 dark:border-slate-700/70">
                  {resolvedInfo?.meanings && resolvedInfo.meanings.length > 0 && (
                    <div>
                      <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block mb-0.5">
                        {t('srs:session.meaningLabel')}
                      </span>
                      <p className="text-sm sm:text-[0.95rem] text-slate-800 dark:text-slate-100 font-semibold leading-relaxed">
                        {resolvedInfo.meanings.slice(0, 5).join(', ')}
                      </p>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-0.5">
                    <div className="bg-white dark:bg-[#131c2e] rounded-xl border border-slate-200/80 dark:border-slate-700/80 px-3 py-2.5">
                      <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block mb-0.5">
                        {t('srs:session.onyomiShort')}
                      </span>
                      <span className="font-kanji text-sm sm:text-base font-bold text-slate-800 dark:text-slate-100 break-words leading-snug">
                        {resolvedInfo?.onReadings && resolvedInfo.onReadings.length > 0
                          ? resolvedInfo.onReadings.slice(0, 4).join('、')
                          : '—'}
                      </span>
                    </div>

                    <div className="bg-white dark:bg-[#131c2e] rounded-xl border border-slate-200/80 dark:border-slate-700/80 px-3 py-2.5">
                      <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block mb-0.5">
                        {t('srs:session.kunyomiShort')}
                      </span>
                      <span className="font-kanji text-sm sm:text-base font-bold text-slate-800 dark:text-slate-100 break-words leading-snug">
                        {resolvedInfo?.kunReadings && resolvedInfo.kunReadings.length > 0
                          ? resolvedInfo.kunReadings.slice(0, 4).join('、')
                          : '—'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Compound Samples (if available) */}
                {resolvedInfo?.compounds && resolvedInfo.compounds.length > 0 && (
                  <div className="space-y-2 pt-2.5 border-t border-slate-200/80 dark:border-slate-700/70">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
                      {t('kanji:examples')}
                    </span>
                    <div className="space-y-1.5">
                      {resolvedInfo.compounds.map((c, i) => (
                        <button
                          key={`${c.word}-${i}`}
                          type="button"
                          onClick={() => speakJapanese(c.word)}
                          className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#131c2e] border border-slate-200/80 dark:border-slate-700/80 hover:border-teal-300 flex items-center justify-between gap-2.5 text-left cursor-pointer transition-colors"
                          title={t('srs:session.listenTitle')}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="font-kanji font-bold text-base text-slate-900 dark:text-slate-100 shrink-0">
                              {c.word}
                            </span>
                            {c.reading && (
                              <span className="text-sm text-teal-700 dark:text-teal-400 font-medium truncate">
                                {c.reading}
                              </span>
                            )}
                          </div>
                          <span className="text-sm text-slate-600 dark:text-slate-300 truncate">
                            {c.meaning}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Optional SRS Rating Panel (when launched from Ôn Kanji deck) */}
              {sourceMode === 'deck' && currentEntry.srsItem && srsIntervals && (
                <div className="bg-slate-50/80 dark:bg-slate-900/70 rounded-2xl border border-slate-200/90 dark:border-slate-700/80 p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      {t('kanji:studio.optionalSrsTitle')}
                    </span>
                    <span className="text-xs font-semibold tabular-nums text-slate-500 dark:text-slate-400">
                      {currentEntry.srsItem.srsState.dueAt <= Date.now()
                        ? t('srs:kanjiTable.dueBullet')
                        : t('srs:kanjiTable.reviewAfter', {
                            interval: formatIntervalLabel(
                              currentEntry.srsItem.srsState.intervalMinutes,
                              locale
                            ),
                          })}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => handleSrsGrade('hard')}
                      className={`py-2 px-2 rounded-xl border transition-colors cursor-pointer flex flex-col items-center justify-center ${
                        charResults[currentChar]?.srsRating === 'hard'
                          ? 'bg-rose-600 text-white border-rose-700'
                          : 'border-rose-200 dark:border-rose-800/70 bg-rose-50 dark:bg-rose-950/45 hover:bg-rose-100 text-rose-900 dark:text-rose-200'
                      }`}
                    >
                      <span className="flex items-center gap-1 text-xs sm:text-sm font-bold whitespace-nowrap">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        <span>{t('srs:hard')}</span>
                      </span>
                      <span className="text-xs font-mono tabular-nums opacity-85">
                        {srsIntervals.hard}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleSrsGrade('good')}
                      className={`py-2 px-2 rounded-xl border transition-colors cursor-pointer flex flex-col items-center justify-center ${
                        charResults[currentChar]?.srsRating === 'good'
                          ? 'bg-teal-700 text-white border-teal-800'
                          : 'border-sky-200 dark:border-sky-800/70 bg-sky-50 dark:bg-sky-950/45 hover:bg-sky-100 text-sky-900 dark:text-sky-200'
                      }`}
                    >
                      <span className="flex items-center gap-1 text-xs sm:text-sm font-bold whitespace-nowrap">
                        <ThumbsUp className="w-3.5 h-3.5" />
                        <span>{t('srs:good')}</span>
                      </span>
                      <span className="text-xs font-mono tabular-nums opacity-85">
                        {srsIntervals.good}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleSrsGrade('easy')}
                      className={`py-2 px-2 rounded-xl border transition-colors cursor-pointer flex flex-col items-center justify-center ${
                        charResults[currentChar]?.srsRating === 'easy'
                          ? 'bg-emerald-700 text-white border-emerald-800'
                          : 'border-emerald-200 dark:border-emerald-800/70 bg-emerald-50 dark:bg-emerald-950/50 hover:bg-emerald-100 text-emerald-900 dark:text-emerald-200'
                      }`}
                    >
                      <span className="flex items-center gap-1 text-xs sm:text-sm font-bold whitespace-nowrap">
                        <Zap className="w-3.5 h-3.5" />
                        <span>{t('srs:easy')}</span>
                      </span>
                      <span className="text-xs font-mono tabular-nums opacity-85">
                        {srsIntervals.easy}
                      </span>
                    </button>
                  </div>

                  {srsNotice && (
                    <div className="text-xs font-semibold text-teal-800 dark:text-teal-300 flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                      <span>{srsNotice}</span>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Bottom Prev / Position / Next Footer */}
          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={handleGoPrev}
              disabled={activeIndex <= 0}
              className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#131c2e] hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 text-xs font-bold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 cursor-pointer disabled:cursor-not-allowed transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>{t('kanji:prevChar')}</span>
            </button>

            <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 tabular-nums text-center">
              <span>
                {activeIndex + 1} / {practiceEntries.length}
              </span>
              <span className="hidden sm:inline text-slate-400 dark:text-slate-500 ml-2">
                · {t('kanji:studio.keyboardHint')}
              </span>
            </div>

            <button
              type="button"
              onClick={handleGoNext}
              className="px-3.5 py-2 rounded-xl border border-teal-700 bg-teal-700 hover:bg-teal-800 text-xs font-bold text-white inline-flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <span>
                {activeIndex + 1 < practiceEntries.length
                  ? t('kanji:nextChar')
                  : t('kanji:studio.summaryBtn')}
              </span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
