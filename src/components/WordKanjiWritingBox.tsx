import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Award,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  EyeOff,
  Ghost,
  Grid3X3,
  Lightbulb,
  PenTool,
  RotateCcw,
  Settings2,
  Target,
  Undo2,
} from 'lucide-react';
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
import { useTheme } from '../context/ThemeContext';
import { useLocale } from '../context/LocaleContext';
import { useTranslation } from 'react-i18next';
import { fetchKanjiSvg, saveKanjiSvgToCache } from '../utils/kanji';
import {
  evaluateUserStroke,
  Point,
  sampleSvgPathPoints,
  StrokeEvaluationResult,
} from '../utils/strokeMatcher';
import { recordKanjiMistake, recordKanjiSuccess } from '../services/mistakeBankService';

interface WordKanjiWritingBoxProps {
  word: string;
  kanjiChars: string[];
  compact?: boolean;
}

interface CharSvgData {
  char: string;
  hex: string;
  svgUrl: string;
  strokes: PracticeStrokeMeta[];
  chunks: RadicalChunk[];
  startPoints: Point[];
  loaded: boolean;
}

interface CharPracticeProgress {
  currentStrokeIdx: number;
  completedIndices: number[];
  scores: number[];
  finished: boolean;
  lastEval: StrokeEvaluationResult | null;
  wrongFlash: boolean;
}

function createInitialProgress(): CharPracticeProgress {
  return {
    currentStrokeIdx: 0,
    completedIndices: [],
    scores: [],
    finished: false,
    lastEval: null,
    wrongFlash: false,
  };
}

function toHexCode(char: string): string {
  return (char.codePointAt(0) ?? char.charCodeAt(0))
    .toString(16)
    .toLowerCase()
    .padStart(5, '0');
}

export const WordKanjiWritingBox: React.FC<WordKanjiWritingBoxProps> = ({
  word,
  kanjiChars,
  compact = false,
}) => {
  const { isDark } = useTheme();
  const { isEn } = useLocale();
  const { t } = useTranslation(['search', 'kanji', 'common']);

  const [practiceMode, setPracticeMode] = useState<'guided' | 'blind' | 'free'>('guided');
  const [showGrid, setShowGrid] = useState<boolean>(true);
  const [showGhostGuide, setShowGhostGuide] = useState<boolean>(true);
  const [showStartMarker, setShowStartMarker] = useState<boolean>(true);
  const [showHintStroke, setShowHintStroke] = useState<boolean>(false);
  const [penColor, setPenColor] = useState<string>('#0f766e');
  const [isOptionsOpen, setIsOptionsOpen] = useState<boolean>(false);

  const [charDataMap, setCharDataMap] = useState<Record<string, CharSvgData>>({});
  const [activeCharIdx, setActiveCharIdx] = useState<number>(0);
  const [slotPage, setSlotPage] = useState<number>(0);
  const [progressByIdx, setProgressByIdx] = useState<Record<number, CharPracticeProgress>>({});
  const [drawingSlotIdx, setDrawingSlotIdx] = useState<number | null>(null);
  const [highlightedChunkIdx, setHighlightedChunkIdx] = useState<number | null>(null);
  const [completedChunkNotice, setCompletedChunkNotice] = useState<{
    slotIdx: number;
    chunk: RadicalChunk;
  } | null>(null);

  const optionsPopoverRef = useRef<HTMLDivElement | null>(null);
  const canvasRefs = useRef<Record<number, HTMLCanvasElement | null>>({});
  const userPointsRef = useRef<Point[]>([]);
  const failTimersRef = useRef<Record<number, number>>({});
  const consecutiveFailsRef = useRef<Record<number, number>>({});
  const hadFailRef = useRef<Record<number, boolean>>({});
  const chunkNoticeTimerRef = useRef<number | null>(null);

  const clearChunkNotice = useCallback(() => {
    if (chunkNoticeTimerRef.current) {
      window.clearTimeout(chunkNoticeTimerRef.current);
      chunkNoticeTimerRef.current = null;
    }
    setCompletedChunkNotice(null);
  }, []);

  const showChunkCompleteNotice = useCallback(
    (slotIdx: number, chunk: RadicalChunk) => {
      clearChunkNotice();
      setCompletedChunkNotice({ slotIdx, chunk });
      chunkNoticeTimerRef.current = window.setTimeout(() => {
        setCompletedChunkNotice(null);
        chunkNoticeTimerRef.current = null;
      }, CHUNK_NOTICE_DURATION_MS);
    },
    [clearChunkNotice]
  );

  const clearSlotFailTimer = useCallback((slotIdx: number) => {
    const timer = failTimersRef.current[slotIdx];
    if (timer) {
      window.clearTimeout(timer);
      delete failTimersRef.current[slotIdx];
    }
  }, []);

  const clearAllFailTimers = useCallback(() => {
    for (const key of Object.keys(failTimersRef.current)) {
      window.clearTimeout(failTimersRef.current[Number(key)]);
    }
    failTimersRef.current = {};
  }, []);

  const clearSlotCanvas = useCallback((slotIdx: number) => {
    const canvas = canvasRefs.current[slotIdx];
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  }, []);

  const clearAllCanvases = useCallback(() => {
    for (const canvas of Object.values(canvasRefs.current)) {
      if (!canvas) continue;
      const ctx = canvas.getContext('2d');
      ctx?.clearRect(0, 0, canvas.width, canvas.height);
    }
  }, []);

  const resetAllPractice = useCallback(() => {
    clearAllFailTimers();
    clearChunkNotice();
    setHighlightedChunkIdx(null);
    setActiveCharIdx(0);
    setSlotPage(0);
    setProgressByIdx({});
    setShowHintStroke(false);
    setDrawingSlotIdx(null);
    userPointsRef.current = [];
    consecutiveFailsRef.current = {};
    hadFailRef.current = {};
    clearAllCanvases();
  }, [clearAllCanvases, clearAllFailTimers, clearChunkNotice]);

  // Reset when the inspected word changes
  useEffect(() => {
    resetAllPractice();
    setIsOptionsOpen(false);
  }, [word, kanjiChars.join(','), resetAllPractice]);

  // Close options popover on outside click or Escape
  useEffect(() => {
    if (!isOptionsOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (optionsPopoverRef.current && !optionsPopoverRef.current.contains(e.target as Node)) {
        setIsOptionsOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOptionsOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOptionsOpen]);

  // Load KanjiVG strokes for every Kanji in the word
  useEffect(() => {
    if (kanjiChars.length === 0) return;
    let cancelled = false;

    async function loadAllChars() {
      const entries = await Promise.all(
        kanjiChars.map(async (ch): Promise<[string, CharSvgData]> => {
          const hex = toHexCode(ch);
          const svgUrl = `https://cdn.jsdelivr.net/gh/kanjivg/kanjivg/kanji/${hex}.svg`;
          try {
            const text = await fetchKanjiSvg(svgUrl, hex);
            saveKanjiSvgToCache(svgUrl, text);
            const parsed = parsePracticeKanjiSvg(text, ch, `wkb-${hex}`);
            const startPoints = parsed.strokes.map((s) => {
              const pts = sampleSvgPathPoints(s.d, 4);
              return pts[0] || { x: 50, y: 50 };
            });
            return [
              ch,
              {
                char: ch,
                hex,
                svgUrl,
                strokes: parsed.strokes,
                chunks: parsed.chunks,
                startPoints,
                loaded: true,
              },
            ];
          } catch {
            return [
              ch,
              { char: ch, hex, svgUrl, strokes: [], chunks: [], startPoints: [], loaded: true },
            ];
          }
        })
      );

      if (cancelled) return;
      const nextMap: Record<string, CharSvgData> = {};
      for (const [ch, data] of entries) {
        nextMap[ch] = data;
      }
      setCharDataMap(nextMap);
    }

    loadAllChars();
    return () => {
      cancelled = true;
      clearAllFailTimers();
      clearChunkNotice();
    };
  }, [kanjiChars.join(','), clearAllFailTimers, clearChunkNotice]);

  const switchMode = useCallback(
    (nextMode: 'guided' | 'blind' | 'free') => {
      setPracticeMode(nextMode);
      resetAllPractice();
      if (nextMode === 'guided') {
        setShowGhostGuide(true);
        setShowStartMarker(true);
      } else if (nextMode === 'blind') {
        setShowGhostGuide(false);
        setShowStartMarker(false);
      } else {
        setShowGhostGuide(true);
      }
    },
    [resetAllPractice]
  );

  const visibleStartIdx = kanjiChars.length <= 2 ? 0 : slotPage * 2;
  const visibleSlots = useMemo(
    () =>
      kanjiChars
        .slice(visibleStartIdx, visibleStartIdx + 2)
        .map((char, offset) => ({ char, slotIdx: visibleStartIdx + offset })),
    [kanjiChars, visibleStartIdx]
  );

  const totalPages = Math.max(1, Math.ceil(kanjiChars.length / 2));

  const allSlotsFinished =
    practiceMode !== 'free' &&
    kanjiChars.length > 0 &&
    kanjiChars.every((_, idx) => progressByIdx[idx]?.finished);

  const overallAccuracy = useMemo(() => {
    const allScores: number[] = [];
    for (let i = 0; i < kanjiChars.length; i++) {
      const scores = progressByIdx[i]?.scores;
      if (scores && scores.length > 0) allScores.push(...scores);
    }
    if (allScores.length === 0) return 0;
    return Math.round(allScores.reduce((a, b) => a + b, 0) / allScores.length);
  }, [kanjiChars.length, progressByIdx]);

  const activeChar = kanjiChars[activeCharIdx] || kanjiChars[0] || '';
  const activeCharData = charDataMap[activeChar];
  const activeProgress = progressByIdx[activeCharIdx] || createInitialProgress();
  const activeTotalStrokes = activeCharData?.strokes.length || 0;

  const getCanvasPoint = (
    canvas: HTMLCanvasElement | null,
    e: React.PointerEvent<HTMLCanvasElement>
  ): Point | null => {
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    return {
      x: ((e.clientX - rect.left) * canvas.width) / rect.width,
      y: ((e.clientY - rect.top) * canvas.height) / rect.height,
    };
  };

  const handlePointerDown = (slotIdx: number, e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;

    const char = kanjiChars[slotIdx];
    const data = charDataMap[char];
    const progress = progressByIdx[slotIdx] || createInitialProgress();

    if (practiceMode !== 'free') {
      if (slotIdx !== activeCharIdx || progress.finished || !data || data.strokes.length === 0) {
        return;
      }
      clearSlotFailTimer(slotIdx);
      clearSlotCanvas(slotIdx);
      setProgressByIdx((prev) => ({
        ...prev,
        [slotIdx]: { ...(prev[slotIdx] || createInitialProgress()), wrongFlash: false },
      }));
    }

    const canvas = canvasRefs.current[slotIdx];
    const pt = getCanvasPoint(canvas, e);
    if (!canvas || !pt) return;

    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {}

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.beginPath();
    ctx.moveTo(pt.x, pt.y);
    setDrawingSlotIdx(slotIdx);
    userPointsRef.current = [pt];
  };

  const handlePointerMove = (slotIdx: number, e: React.PointerEvent<HTMLCanvasElement>) => {
    if (drawingSlotIdx !== slotIdx) return;
    const canvas = canvasRefs.current[slotIdx];
    const pt = getCanvasPoint(canvas, e);
    if (!canvas || !pt) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prog = progressByIdx[slotIdx] || createInitialProgress();
    const slotData = charDataMap[kanjiChars[slotIdx]];
    const liveChunkIdx = slotData?.strokes[prog.currentStrokeIdx]?.chunkIndex ?? 0;
    ctx.lineWidth = e.pointerType === 'pen' ? 6.5 : 7;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle =
      practiceMode !== 'free'
        ? getRadicalChunkColor(liveChunkIdx, isDark)
        : adaptStrokeColorForTheme(penColor, isDark);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
    userPointsRef.current.push(pt);
  };

  const handlePointerUp = (slotIdx: number, e?: React.PointerEvent<HTMLCanvasElement>) => {
    if (drawingSlotIdx !== slotIdx) return;
    setDrawingSlotIdx(null);

    if (e) {
      try {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId);
        }
      } catch {}
    }

    if (practiceMode === 'free') {
      userPointsRef.current = [];
      return;
    }

    const char = kanjiChars[slotIdx];
    const data = charDataMap[char];
    const prog = progressByIdx[slotIdx] || createInitialProgress();
    if (!data || data.strokes.length === 0 || prog.finished || slotIdx !== activeCharIdx) {
      return;
    }

    if (userPointsRef.current.length < 3) {
      clearSlotCanvas(slotIdx);
      userPointsRef.current = [];
      return;
    }

    const currentStroke = data.strokes[prog.currentStrokeIdx];
    if (!currentStroke) return;

    const canvas = canvasRefs.current[slotIdx];
    const evalResult = evaluateUserStroke(
      userPointsRef.current,
      currentStroke.d,
      canvas?.width || 240,
      canvas?.height || 240
    );

    if (evalResult.isPass) {
      consecutiveFailsRef.current[slotIdx] = 0;
      const nextCompleted = [...prog.completedIndices, prog.currentStrokeIdx];
      const nextScores = [...prog.scores, evalResult.score];
      const isCharDone = prog.currentStrokeIdx + 1 >= data.strokes.length;

      setProgressByIdx((prev) => ({
        ...prev,
        [slotIdx]: {
          currentStrokeIdx: isCharDone ? prog.currentStrokeIdx : prog.currentStrokeIdx + 1,
          completedIndices: nextCompleted,
          scores: nextScores,
          finished: isCharDone,
          lastEval: evalResult,
          wrongFlash: false,
        },
      }));
      setShowHintStroke(false);
      userPointsRef.current = [];
      clearSlotCanvas(slotIdx);

      const finishedChunk = findNewlyCompletedChunk(
        data.chunks,
        prog.completedIndices,
        prog.currentStrokeIdx
      );
      if (finishedChunk) {
        showChunkCompleteNotice(slotIdx, finishedChunk);
      }

      if (isCharDone) {
        setHighlightedChunkIdx(null);
        if (!hadFailRef.current[slotIdx]) {
          recordKanjiSuccess(char);
        }
        if (slotIdx + 1 < kanjiChars.length) {
          const nextIdx = slotIdx + 1;
          setActiveCharIdx(nextIdx);
          if (kanjiChars.length > 2) {
            setSlotPage(Math.floor(nextIdx / 2));
          }
        }
      }
    } else {
      consecutiveFailsRef.current[slotIdx] = (consecutiveFailsRef.current[slotIdx] || 0) + 1;
      hadFailRef.current[slotIdx] = true;
      if (consecutiveFailsRef.current[slotIdx] === 2) {
        recordKanjiMistake(char, 'writing');
      }
      if (consecutiveFailsRef.current[slotIdx] >= 2) {
        setShowHintStroke(true);
      }
      setProgressByIdx((prev) => ({
        ...prev,
        [slotIdx]: {
          ...(prev[slotIdx] || createInitialProgress()),
          lastEval: evalResult,
          wrongFlash: true,
        },
      }));
      clearSlotFailTimer(slotIdx);
      failTimersRef.current[slotIdx] = window.setTimeout(() => {
        clearSlotCanvas(slotIdx);
        setProgressByIdx((prev) => ({
          ...prev,
          [slotIdx]: {
            ...(prev[slotIdx] || createInitialProgress()),
            wrongFlash: false,
          },
        }));
        delete failTimersRef.current[slotIdx];
      }, 280);
    }
  };

  const handleUndoActiveStroke = () => {
    if (practiceMode === 'free' || activeProgress.completedIndices.length === 0) return;
    clearSlotFailTimer(activeCharIdx);
    clearChunkNotice();
    clearSlotCanvas(activeCharIdx);
    setProgressByIdx((prev) => {
      const curr = prev[activeCharIdx] || createInitialProgress();
      return {
        ...prev,
        [activeCharIdx]: {
          currentStrokeIdx: Math.max(0, curr.currentStrokeIdx - 1),
          completedIndices: curr.completedIndices.slice(0, -1),
          scores: curr.scores.slice(0, -1),
          finished: false,
          lastEval: null,
          wrongFlash: false,
        },
      };
    });
    setShowHintStroke(false);
    consecutiveFailsRef.current[activeCharIdx] = 0;
    userPointsRef.current = [];
  };

  if (kanjiChars.length === 0) return null;

  const lastFeedback =
    practiceMode !== 'free' && !allSlotsFinished ? activeProgress.lastEval : null;

  return (
    <section
      className={`bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200/90 dark:border-slate-700/80 shadow-xs space-y-3 relative ${
        compact ? 'p-3.5' : 'p-4'
      }`}
    >
      {/* Minimalist Top Bar: Title + Sequential Progress + Undo + Reset + Gear Options */}
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0 flex items-center gap-2 flex-wrap">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 dark:text-slate-300">
            <PenTool className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400 shrink-0" />
            <span>{t('writingBox.title')}</span>
          </span>

          {practiceMode !== 'free' ? (
            <span className="text-xs font-bold text-teal-700 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60 border border-teal-200/70 dark:border-teal-800/70 px-2 py-0.5 rounded-md tabular-nums">
              {allSlotsFinished
                ? `${overallAccuracy}%`
                : kanjiChars.length > 1
                  ? `${activeCharIdx + 1}/${kanjiChars.length} · ${t('kanji:practice.strokeLabel')} ${Math.min(
                      activeProgress.currentStrokeIdx + 1,
                      activeTotalStrokes || 1
                    )}/${activeTotalStrokes || '?'}`
                  : `${t('kanji:practice.strokeLabel')} ${Math.min(
                      activeProgress.currentStrokeIdx + 1,
                      activeTotalStrokes || 1
                    )}/${activeTotalStrokes || '?'}`}
            </span>
          ) : (
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-md">
              {t('kanji:modeFree')}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1 shrink-0" ref={optionsPopoverRef}>
          {practiceMode !== 'free' && (
            <button
              type="button"
              onClick={handleUndoActiveStroke}
              disabled={activeProgress.completedIndices.length === 0 || allSlotsFinished}
              className="w-8 h-8 rounded-lg border border-slate-200/90 dark:border-slate-700/80 bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 disabled:opacity-35 flex items-center justify-center cursor-pointer transition-colors"
              title={t('kanji:undo')}
              aria-label={t('kanji:undo')}
            >
              <Undo2 className="w-3.5 h-3.5" />
            </button>
          )}

          <button
            type="button"
            onClick={resetAllPractice}
            className="w-8 h-8 rounded-lg border border-slate-200/90 dark:border-slate-700/80 bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center cursor-pointer transition-colors"
            title={t('kanji:reset')}
            aria-label={t('kanji:reset')}
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => setIsOptionsOpen((v) => !v)}
            className={`w-8 h-8 rounded-lg border flex items-center justify-center cursor-pointer transition-colors ${
              isOptionsOpen
                ? 'bg-teal-700 border-teal-800 text-white'
                : 'border-slate-200/90 dark:border-slate-700/80 bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300'
            }`}
            title={t('writingBox.options')}
            aria-label={t('writingBox.options')}
            aria-expanded={isOptionsOpen}
          >
            <Settings2 className="w-3.5 h-3.5" />
          </button>

          {/* Compact Options Popover */}
          {isOptionsOpen && (
            <div className="absolute right-3 top-12 w-64 bg-white dark:bg-[#131c2e] rounded-xl border border-slate-200 dark:border-slate-700/80 shadow-2xl p-3 z-40 space-y-3 animate-in fade-in zoom-in-95 duration-100">
              {/* Practice mode */}
              <div className="space-y-1.5">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
                  {t('writingBox.modeLabel')}
                </span>
                <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg text-xs">
                  {(
                    [
                      { id: 'guided', label: t('kanji:modeGuided'), Icon: Target },
                      { id: 'blind', label: t('kanji:modeBlind'), Icon: EyeOff },
                      { id: 'free', label: t('kanji:modeFree'), Icon: PenTool },
                    ] as const
                  ).map(({ id, label, Icon }) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => switchMode(id)}
                      className={`py-1 px-1.5 rounded-md font-bold flex items-center justify-center gap-1 cursor-pointer transition-colors ${
                        practiceMode === id
                          ? 'bg-white dark:bg-[#131c2e] text-teal-800 dark:text-teal-300 shadow-2xs'
                          : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      <Icon className="w-3 h-3 shrink-0" />
                      <span className="truncate">{label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Visual toggles */}
              <div className="space-y-1.5">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
                  {t('writingBox.displayLabel')}
                </span>
                <div className="grid grid-cols-2 gap-1.5 text-xs">
                  <button
                    type="button"
                    onClick={() => setShowGrid((v) => !v)}
                    className={`px-2 py-1.5 rounded-lg border font-semibold flex items-center gap-1.5 cursor-pointer transition-colors ${
                      showGrid
                        ? 'bg-teal-50 dark:bg-teal-950/60 border-teal-300 dark:border-teal-700/80 text-teal-800 dark:text-teal-300'
                        : 'border-slate-200 dark:border-slate-700/80 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <Grid3X3 className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{t('kanji:gridToggle')}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowGhostGuide((v) => !v)}
                    className={`px-2 py-1.5 rounded-lg border font-semibold flex items-center gap-1.5 cursor-pointer transition-colors ${
                      showGhostGuide
                        ? 'bg-teal-50 dark:bg-teal-950/60 border-teal-300 dark:border-teal-700/80 text-teal-800 dark:text-teal-300'
                        : 'border-slate-200 dark:border-slate-700/80 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <Ghost className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{t('kanji:ghostGuide')}</span>
                  </button>

                  {practiceMode !== 'free' && (
                    <>
                      <button
                        type="button"
                        onClick={() => setShowStartMarker((v) => !v)}
                        className={`px-2 py-1.5 rounded-lg border font-semibold flex items-center gap-1.5 cursor-pointer transition-colors ${
                          showStartMarker
                            ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-300 dark:border-emerald-700/80 text-emerald-800 dark:text-emerald-300'
                            : 'border-slate-200 dark:border-slate-700/80 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        <Target className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{t('kanji:practice.startDot')}</span>
                      </button>

                      <button
                        type="button"
                        disabled={allSlotsFinished}
                        onClick={() => {
                          setShowHintStroke((v) => !v);
                          setIsOptionsOpen(false);
                        }}
                        className={`px-2 py-1.5 rounded-lg border font-semibold flex items-center gap-1.5 cursor-pointer transition-colors disabled:opacity-40 ${
                          showHintStroke
                            ? 'bg-teal-600 dark:bg-teal-500 border-teal-700 dark:border-teal-400 text-white dark:text-slate-950 font-bold'
                            : 'border-slate-200 dark:border-slate-700/80 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        <Lightbulb className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{t('kanji:hintStroke')}</span>
                      </button>
                    </>
                  )}
                </div>
              </div>

              {/* Ink color for Free mode */}
              {practiceMode === 'free' && (
                <div className="space-y-1.5">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
                    {t('kanji:practice.inkColor')}
                  </span>
                  <div className="flex items-center gap-2">
                    {[
                      { color: '#0f766e', bg: 'bg-[#0f766e]' },
                      { color: '#2563eb', bg: 'bg-[#2563eb]' },
                      { color: '#dc2626', bg: 'bg-[#dc2626]' },
                      { color: '#16a34a', bg: 'bg-[#16a34a]' },
                      { color: '#0f172a', bg: 'bg-[#0f172a]' },
                    ].map(({ color, bg }) => (
                      <button
                        key={color}
                        type="button"
                        onClick={() => setPenColor(color)}
                        className={`w-6 h-6 rounded-full border-2 cursor-pointer transition-transform ${bg} ${
                          penColor === color
                            ? 'scale-110 border-white ring-2 ring-teal-600'
                            : 'border-transparent'
                        }`}
                        aria-label={color}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Unified Multi-Slot Square Writing Frame */}
      <div className="relative">
        <div
          className={`grid gap-2 ${
            visibleSlots.length === 1
              ? 'grid-cols-1 max-w-[230px] mx-auto'
              : 'grid-cols-2'
          }`}
        >
          {visibleSlots.map(({ char, slotIdx }) => {
            const data = charDataMap[char];
            const prog = progressByIdx[slotIdx] || createInitialProgress();
            const isActive = practiceMode === 'free' || slotIdx === activeCharIdx;
            const isWaiting = practiceMode !== 'free' && slotIdx > activeCharIdx && !prog.finished;
            const slotAvg =
              prog.scores.length > 0
                ? Math.round(prog.scores.reduce((a, b) => a + b, 0) / prog.scores.length)
                : 0;
            const svgUrl =
              data?.svgUrl ||
              `https://cdn.jsdelivr.net/gh/kanjivg/kanjivg/kanji/${toHexCode(char)}.svg`;

            return (
              <div
                key={`${word}-${char}-${slotIdx}`}
                className={`relative aspect-square w-full rounded-xl bg-slate-50/70 dark:bg-slate-900 border-2 overflow-hidden select-none transition-all duration-150 ${
                  prog.wrongFlash
                    ? 'border-rose-400 bg-rose-50/20 dark:bg-rose-950/40'
                    : prog.finished
                      ? 'border-emerald-400/80 dark:border-emerald-700/80'
                      : isActive
                        ? 'border-teal-500/80 dark:border-teal-500/70 ring-2 ring-teal-500/15 bg-white dark:bg-[#131c2e]'
                        : 'border-slate-200 dark:border-slate-700/80 opacity-65'
                }`}
              >
                {showGrid && <KanjiGridOverlay />}

                {practiceMode !== 'free' && completedChunkNotice?.slotIdx === slotIdx && (
                  <RadicalChunkToast
                    chunk={completedChunkNotice.chunk}
                    isDark={isDark}
                    isEn={isEn}
                    compact
                    aboveCornerBadge={prog.finished}
                  />
                )}

                {data && data.strokes.length > 0 ? (
                  <svg
                    viewBox="0 0 109 109"
                    className="absolute inset-0 w-full h-full pointer-events-none select-none"
                    aria-hidden="true"
                  >
                    {/* Faint ghost template */}
                    {showGhostGuide && (
                      <g
                        fill="none"
                        stroke="#94a3b8"
                        strokeOpacity={practiceMode === 'free' ? 0.28 : isWaiting ? 0.18 : 0.24}
                        strokeWidth={4.2}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        {data.strokes.map((s, idx) => (
                          <path key={`g-${slotIdx}-${idx}`} d={s.d} />
                        ))}
                      </g>
                    )}

                    {/* Highlighted radical chunk guide on active slot */}
                    {practiceMode !== 'free' &&
                      isActive &&
                      highlightedChunkIdx !== null &&
                      (practiceMode !== 'blind' ||
                        (data.chunks[highlightedChunkIdx]?.strokeIndices.every((i) =>
                          prog.completedIndices.includes(i)
                        ) ?? false)) && (
                        <g fill="none" strokeWidth={5.8} strokeLinecap="round" strokeLinejoin="round">
                          {data.strokes
                            .filter((s) => s.chunkIndex === highlightedChunkIdx)
                            .map((s) => (
                              <path
                                key={`hl-${slotIdx}-${s.index}`}
                                d={s.d}
                                stroke={getRadicalChunkColor(s.chunkIndex, isDark)}
                                strokeOpacity={0.28}
                              />
                            ))}
                        </g>
                      )}

                    {/* Completed strokes grouped by radical chunk color */}
                    {practiceMode !== 'free' && (
                      <g
                        fill="none"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        {prog.completedIndices.map((idx) => {
                          const s = data.strokes[idx];
                          if (!s) return null;
                          const color = getRadicalChunkColor(s.chunkIndex, isDark);
                          const isChunkDimmed =
                            isActive &&
                            highlightedChunkIdx !== null &&
                            s.chunkIndex !== highlightedChunkIdx;
                          return (
                            <path
                              key={`d-${slotIdx}-${idx}`}
                              d={s.d}
                              stroke={color}
                              strokeWidth={
                                isActive && highlightedChunkIdx === s.chunkIndex ? 5.2 : 4.6
                              }
                              strokeOpacity={isChunkDimmed ? 0.28 : 1}
                              style={{ transition: 'stroke-opacity 150ms ease' }}
                            />
                          );
                        })}
                      </g>
                    )}

                    {/* Animated directional stroke hint or start marker on active slot */}
                    {practiceMode !== 'free' &&
                      isActive &&
                      !prog.finished &&
                      data.strokes[prog.currentStrokeIdx] &&
                      (showHintStroke ? (
                        <StrokeHintGuide
                          key={`word-hint-${char}-${slotIdx}-${prog.currentStrokeIdx}`}
                          d={data.strokes[prog.currentStrokeIdx].d}
                          startPoint={data.startPoints[prog.currentStrokeIdx]}
                          strokeNumber={prog.currentStrokeIdx + 1}
                          isDark={isDark}
                        />
                      ) : (
                        practiceMode === 'guided' &&
                        showStartMarker &&
                        data.startPoints[prog.currentStrokeIdx] && (
                          <g pointerEvents="none">
                            <circle
                              cx={data.startPoints[prog.currentStrokeIdx].x}
                              cy={data.startPoints[prog.currentStrokeIdx].y}
                              r="3.4"
                              fill={isDark ? '#14b8a6' : '#059669'}
                              stroke={isDark ? '#0f172a' : '#ffffff'}
                              strokeWidth="0.9"
                            />
                            <text
                              x={Math.min(96, data.startPoints[prog.currentStrokeIdx].x + 4.5)}
                              y={Math.max(9, data.startPoints[prog.currentStrokeIdx].y - 3)}
                              fontSize="5.8"
                              fontWeight="700"
                              fill={isDark ? '#5eead4' : '#047857'}
                            >
                              {prog.currentStrokeIdx + 1}
                            </text>
                          </g>
                        )
                      ))}
                  </svg>
                ) : (
                  showGhostGuide && (
                    <KanjiSvgView
                      svgUrl={svgUrl}
                      kanji={char}
                      monochrome={true}
                      className="w-full h-full object-contain pointer-events-none select-none opacity-25"
                    />
                  )
                )}

                <canvas
                  ref={(el) => {
                    canvasRefs.current[slotIdx] = el;
                  }}
                  width={240}
                  height={240}
                  onPointerDown={(e) => handlePointerDown(slotIdx, e)}
                  onPointerMove={(e) => handlePointerMove(slotIdx, e)}
                  onPointerUp={(e) => handlePointerUp(slotIdx, e)}
                  onPointerCancel={(e) => handlePointerUp(slotIdx, e)}
                  className={`absolute inset-0 w-full h-full touch-none z-10 ${
                    isActive && !prog.finished ? 'cursor-crosshair' : 'pointer-events-none'
                  }`}
                />

                {/* Top-left subtle slot char tag */}
                {kanjiChars.length > 1 && (
                  <span
                    className={`absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded text-[11px] font-bold pointer-events-none z-20 ${
                      prog.finished
                        ? 'bg-emerald-100/90 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-300'
                        : isActive
                          ? 'bg-teal-100/90 dark:bg-teal-950/80 text-teal-800 dark:text-teal-300'
                          : 'bg-slate-200/80 dark:bg-slate-800/80 text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {slotIdx + 1}. {char}
                  </span>
                )}

                {/* Finished slot badge */}
                {prog.finished && practiceMode !== 'free' && (
                  <span className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded-md bg-emerald-600 text-white text-[11px] font-bold inline-flex items-center gap-1 pointer-events-none z-20 tabular-nums shadow-2xs">
                    <Check className="w-2.5 h-2.5" />
                    {slotAvg}%
                  </span>
                )}

                {/* Waiting overlay badge */}
                {isWaiting && (
                  <span className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded bg-slate-900/60 text-white text-[11px] font-semibold pointer-events-none z-20">
                    {t('writingBox.waitPrev')}
                  </span>
                )}
              </div>
            );
          })}
        </div>

        {/* All characters finished overlay banner */}
        {allSlotsFinished && (
          <div className="mt-2.5 rounded-xl bg-emerald-50/90 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800/70 px-3 py-2.5 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Award className="w-4 h-4 text-emerald-700 dark:text-emerald-300 shrink-0" />
                <div className="text-xs font-bold text-emerald-900 dark:text-emerald-100 truncate">
                  {t('writingBox.completedWord', { word, score: overallAccuracy })}
                </div>
              </div>
              <button
                type="button"
                onClick={resetAllPractice}
                className="px-2.5 py-1 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer shrink-0 transition-colors whitespace-nowrap"
              >
                <RotateCcw className="w-3 h-3" />
                <span>{t('kanji:reset')}</span>
              </button>
            </div>
            {kanjiChars.some((ch) => (charDataMap[ch]?.chunks.length || 0) >= 2) && (
              <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-xs font-kanji text-emerald-900/85 dark:text-emerald-200/90">
                {kanjiChars
                  .filter((ch) => (charDataMap[ch]?.chunks.length || 0) >= 2)
                  .map((ch, idx) => (
                    <span key={`formula-${ch}-${idx}`}>
                      {formatChunkFormula(charDataMap[ch].chunks, ch, isEn)}
                    </span>
                  ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Radical Chunk Progress Strip + Active Stroke Type */}
      {practiceMode !== 'free' &&
        !allSlotsFinished &&
        activeCharData &&
        activeCharData.chunks.length > 0 && (
          <RadicalChunkBar
            chunks={activeCharData.chunks}
            strokes={activeCharData.strokes}
            currentStrokeIdx={activeProgress.currentStrokeIdx}
            completedIndices={activeProgress.completedIndices}
            isFinished={activeProgress.finished}
            isBlindMode={practiceMode === 'blind'}
            showHintStroke={showHintStroke}
            isDark={isDark}
            isEn={isEn}
            compact
            highlightedChunkIdx={highlightedChunkIdx}
            onHighlightChunk={setHighlightedChunkIdx}
          />
        )}

      {/* Live stroke feedback line or 3+ Kanji pagination footer */}
      {!allSlotsFinished && (lastFeedback || kanjiChars.length > 2) && (
        <div className="flex items-center justify-between gap-2 text-xs">
          {lastFeedback ? (
            <div
              className={`min-w-0 flex-1 flex items-center gap-1.5 truncate font-semibold ${
                lastFeedback.isPass
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-rose-600 dark:text-rose-400'
              }`}
            >
              {lastFeedback.isPass ? (
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              )}
              <span className="truncate">
                {isEn
                  ? lastFeedback.isPass
                    ? t('kanji:practice.passStroke')
                    : t('kanji:practice.wrongStroke')
                  : lastFeedback.feedback}
              </span>
              <span className="font-mono font-bold tabular-nums shrink-0">
                {lastFeedback.score}%
              </span>
            </div>
          ) : (
            <span className="text-slate-400 truncate">
              {t('writingBox.sequentialHint')}
            </span>
          )}

          {kanjiChars.length > 2 && (
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                disabled={slotPage === 0}
                onClick={() => setSlotPage((p) => Math.max(0, p - 1))}
                className="w-6 h-6 rounded border border-slate-200 dark:border-slate-700/80 flex items-center justify-center text-slate-600 dark:text-slate-300 disabled:opacity-35 cursor-pointer"
                aria-label="Prev"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <span className="text-xs font-bold text-slate-500 tabular-nums px-1">
                {slotPage + 1}/{totalPages}
              </span>
              <button
                type="button"
                disabled={slotPage + 1 >= totalPages}
                onClick={() => setSlotPage((p) => Math.min(totalPages - 1, p + 1))}
                className="w-6 h-6 rounded border border-slate-200 dark:border-slate-700/80 flex items-center justify-center text-slate-600 dark:text-slate-300 disabled:opacity-35 cursor-pointer"
                aria-label="Next"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  );
};
