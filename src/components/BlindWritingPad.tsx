import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  Ghost,
  Lightbulb,
  Loader2,
  RotateCcw,
  Undo2,
  Volume2,
} from 'lucide-react';
import { KanjiGridOverlay } from './KanjiGridOverlay';
import { StrokeHintGuide } from './StrokeHintGuide';
import { RadicalChunkToast } from './RadicalChunkBar';
import { evaluateUserStroke, Point, StrokeEvaluationResult } from '../utils/strokeMatcher';
import { fetchKanjiSvg, saveKanjiSvgToCache } from '../utils/kanji';
import {
  CHUNK_NOTICE_DURATION_MS,
  PracticeStrokeMeta,
  RadicalChunk,
  findNewlyCompletedChunk,
  getRadicalChunkColor,
  parsePracticeKanjiSvg,
} from '../utils/kanjiStrokeMeta';
import { useTheme } from '../context/ThemeContext';
import { speakJapanese } from '../utils/speech';
import { useTranslation } from 'react-i18next';
import { useLocale } from '../context/LocaleContext';

interface BlindWritingPadProps {
  kanjiChars: string[];
  hanViet?: string;
  meaning: string;
  readingHint?: string;
  audioText?: string;
  onCompleteOrReveal: () => void;
}

interface SlotStrokeData {
  char: string;
  hex: string;
  strokes: PracticeStrokeMeta[];
  chunks: RadicalChunk[];
  loading: boolean;
  error: boolean;
}

interface SlotProgress {
  currentStrokeIdx: number;
  completedIndices: number[];
  scores: number[];
  finished: boolean;
  showNextHint: boolean;
  isAutoHintActive: boolean;
  showGhostAll: boolean;
  lastEval: StrokeEvaluationResult | null;
  wrongFlash: boolean;
}

function createInitialSlotProgress(): SlotProgress {
  return {
    currentStrokeIdx: 0,
    completedIndices: [],
    scores: [],
    finished: false,
    showNextHint: false,
    isAutoHintActive: false,
    showGhostAll: false,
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

function getCleanKanjiChar(raw: string): string {
  return Array.from(raw || '').find((ch) => /\p{Script=Han}/u.test(ch)) || raw;
}

export const BlindWritingPad: React.FC<BlindWritingPadProps> = ({
  kanjiChars,
  hanViet,
  meaning,
  readingHint,
  audioText,
  onCompleteOrReveal,
}) => {
  const { t } = useTranslation(['srs', 'common']);
  const { showHanViet, locale, isEn } = useLocale();
  const { isDark } = useTheme();

  const availableChars = useMemo(
    () =>
      kanjiChars
        .map((c) => getCleanKanjiChar(c))
        .filter((c) => Boolean(c)),
    [kanjiChars]
  );
  const charsKey = availableChars.join('|');
  const isMultiChar = availableChars.length > 1;
  const totalPages = Math.max(1, Math.ceil(availableChars.length / 2));

  const [slotDataByIdx, setSlotDataByIdx] = useState<Record<number, SlotStrokeData>>({});
  const [progressByIdx, setProgressByIdx] = useState<Record<number, SlotProgress>>({});
  const [activeSlotIdx, setActiveSlotIdx] = useState<number>(0);
  const [slotPage, setSlotPage] = useState<number>(0);
  const [drawingSlotIdx, setDrawingSlotIdx] = useState<number | null>(null);
  const [completedChunkToast, setCompletedChunkToast] = useState<{
    slotIdx: number;
    chunk: RadicalChunk;
  } | null>(null);
  const [allCompletedBanner, setAllCompletedBanner] = useState<boolean>(false);

  const canvasRefs = useRef<Record<number, HTMLCanvasElement | null>>({});
  const userPointsRef = useRef<Point[]>([]);
  const failTimersRef = useRef<Record<number, number>>({});
  const consecutiveFailsRef = useRef<Record<number, number>>({});
  const autoRevealTimerRef = useRef<number | null>(null);
  const chunkToastTimerRef = useRef<number | null>(null);

  const clearAutoRevealTimer = useCallback(() => {
    if (autoRevealTimerRef.current) {
      window.clearTimeout(autoRevealTimerRef.current);
      autoRevealTimerRef.current = null;
    }
  }, []);

  const clearChunkToast = useCallback(() => {
    if (chunkToastTimerRef.current) {
      window.clearTimeout(chunkToastTimerRef.current);
      chunkToastTimerRef.current = null;
    }
    setCompletedChunkToast(null);
  }, []);

  const showChunkToast = useCallback(
    (slotIdx: number, chunk: RadicalChunk) => {
      clearChunkToast();
      setCompletedChunkToast({ slotIdx, chunk });
      chunkToastTimerRef.current = window.setTimeout(() => {
        setCompletedChunkToast(null);
        chunkToastTimerRef.current = null;
      }, CHUNK_NOTICE_DURATION_MS);
    },
    [clearChunkToast]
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
    ctx?.clearRect(0, 0, canvas.width, canvas.height);
  }, []);

  const clearAllCanvases = useCallback(() => {
    for (const canvas of Object.values(canvasRefs.current)) {
      if (!canvas) continue;
      const ctx = canvas.getContext('2d');
      ctx?.clearRect(0, 0, canvas.width, canvas.height);
    }
  }, []);

  // Load KanjiVG SVG & radical metadata for ALL characters in the word in parallel
  useEffect(() => {
    clearAllFailTimers();
    clearAutoRevealTimer();
    clearChunkToast();
    setActiveSlotIdx(0);
    setSlotPage(0);
    setDrawingSlotIdx(null);
    setAllCompletedBanner(false);
    setProgressByIdx({});
    consecutiveFailsRef.current = {};
    userPointsRef.current = [];
    clearAllCanvases();

    if (availableChars.length === 0) {
      setSlotDataByIdx({});
      return;
    }

    let cancelled = false;
    const initialMap: Record<number, SlotStrokeData> = {};
    availableChars.forEach((ch, idx) => {
      initialMap[idx] = {
        char: ch,
        hex: toHexCode(ch),
        strokes: [],
        chunks: [],
        loading: true,
        error: false,
      };
    });
    setSlotDataByIdx(initialMap);

    async function loadAllSlots() {
      const results = await Promise.all(
        availableChars.map(async (ch, idx): Promise<[number, SlotStrokeData]> => {
          const hex = toHexCode(ch);
          const svgUrl = `https://cdn.jsdelivr.net/gh/kanjivg/kanjivg/kanji/${hex}.svg`;
          try {
            const svgText = await fetchKanjiSvg(svgUrl, hex);
            saveKanjiSvgToCache(svgUrl, svgText);
            const parsed = parsePracticeKanjiSvg(svgText, ch, `blind-${hex}-${idx}`);
            return [
              idx,
              {
                char: ch,
                hex,
                strokes: parsed.strokes,
                chunks: parsed.chunks,
                loading: false,
                error: parsed.strokes.length === 0,
              },
            ];
          } catch {
            return [
              idx,
              {
                char: ch,
                hex,
                strokes: [],
                chunks: [],
                loading: false,
                error: true,
              },
            ];
          }
        })
      );

      if (cancelled) return;
      const nextMap: Record<number, SlotStrokeData> = {};
      for (const [idx, data] of results) {
        nextMap[idx] = data;
      }
      setSlotDataByIdx(nextMap);
    }

    void loadAllSlots();

    return () => {
      cancelled = true;
      clearAllFailTimers();
      clearAutoRevealTimer();
      clearChunkToast();
    };
  }, [charsKey, clearAllCanvases, clearAllFailTimers, clearAutoRevealTimer, clearChunkToast]);

  const activeData = slotDataByIdx[activeSlotIdx];
  const activeProg = progressByIdx[activeSlotIdx] || createInitialSlotProgress();
  const activeTotalStrokes = activeData?.strokes.length || 0;
  const activeCompletedCount = activeProg.completedIndices.length;

  const finishedCharCount = useMemo(
    () => availableChars.filter((_, idx) => progressByIdx[idx]?.finished).length,
    [availableChars, progressByIdx]
  );

  const visibleStartIdx = availableChars.length <= 2 ? 0 : slotPage * 2;
  const visibleSlots = useMemo(
    () =>
      availableChars
        .slice(visibleStartIdx, visibleStartIdx + 2)
        .map((char, offset) => ({ char, slotIdx: visibleStartIdx + offset })),
    [availableChars, visibleStartIdx]
  );

  const focusSlot = useCallback(
    (slotIdx: number) => {
      if (slotIdx < 0 || slotIdx >= availableChars.length) return;
      clearChunkToast();
      setActiveSlotIdx(slotIdx);
      if (availableChars.length > 2) {
        setSlotPage(Math.floor(slotIdx / 2));
      }
    },
    [availableChars.length, clearChunkToast]
  );

  const handleResetActiveOrAll = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    clearAutoRevealTimer();
    clearChunkToast();
    setAllCompletedBanner(false);

    if (allCompletedBanner || !isMultiChar) {
      // Full reset when single char or whole word already finished
      clearAllFailTimers();
      clearAllCanvases();
      setProgressByIdx({});
      setActiveSlotIdx(0);
      setSlotPage(0);
      consecutiveFailsRef.current = {};
      userPointsRef.current = [];
      return;
    }

    // Reset just the currently active character slot so other completed slots stay intact
    clearSlotFailTimer(activeSlotIdx);
    clearSlotCanvas(activeSlotIdx);
    consecutiveFailsRef.current[activeSlotIdx] = 0;
    userPointsRef.current = [];
    setProgressByIdx((prev) => ({
      ...prev,
      [activeSlotIdx]: createInitialSlotProgress(),
    }));
  };

  const handleUndoActiveStroke = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    const prog = progressByIdx[activeSlotIdx] || createInitialSlotProgress();
    if (prog.completedIndices.length === 0 || allCompletedBanner) return;

    clearSlotFailTimer(activeSlotIdx);
    clearAutoRevealTimer();
    clearChunkToast();
    clearSlotCanvas(activeSlotIdx);
    consecutiveFailsRef.current[activeSlotIdx] = 0;
    userPointsRef.current = [];

    setProgressByIdx((prev) => {
      const curr = prev[activeSlotIdx] || createInitialSlotProgress();
      return {
        ...prev,
        [activeSlotIdx]: {
          ...curr,
          currentStrokeIdx: Math.max(0, curr.currentStrokeIdx - 1),
          completedIndices: curr.completedIndices.slice(0, -1),
          scores: curr.scores.slice(0, -1),
          finished: false,
          showNextHint: false,
          isAutoHintActive: false,
          lastEval: null,
          wrongFlash: false,
        },
      };
    });
  };

  const toggleActiveHint = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!activeData || activeData.strokes.length === 0 || activeProg.finished) return;
    setProgressByIdx((prev) => {
      const curr = prev[activeSlotIdx] || createInitialSlotProgress();
      const nextHint = !curr.showNextHint;
      return {
        ...prev,
        [activeSlotIdx]: {
          ...curr,
          showNextHint: nextHint,
          isAutoHintActive: nextHint ? curr.isAutoHintActive : false,
        },
      };
    });
  };

  const toggleActiveGhost = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!activeData || activeData.strokes.length === 0 || activeProg.finished) return;
    setProgressByIdx((prev) => {
      const curr = prev[activeSlotIdx] || createInitialSlotProgress();
      return {
        ...prev,
        [activeSlotIdx]: {
          ...curr,
          showGhostAll: !curr.showGhostAll,
        },
      };
    });
  };

  const getPointFromEvent = (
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

  const startDrawing = (slotIdx: number, e: React.PointerEvent<HTMLCanvasElement>) => {
    e.stopPropagation();
    if (e.button !== 0 && e.pointerType === 'mouse') return;

    const data = slotDataByIdx[slotIdx];
    const prog = progressByIdx[slotIdx] || createInitialSlotProgress();
    if (!data || data.loading || data.error || data.strokes.length === 0 || prog.finished) {
      return;
    }

    // Allow jumping straight to any uncompleted slot just by starting to write inside it
    if (slotIdx !== activeSlotIdx) {
      focusSlot(slotIdx);
    }

    clearSlotFailTimer(slotIdx);
    clearSlotCanvas(slotIdx);
    setProgressByIdx((prev) => ({
      ...prev,
      [slotIdx]: { ...(prev[slotIdx] || createInitialSlotProgress()), wrongFlash: false },
    }));

    const canvas = canvasRefs.current[slotIdx];
    const pt = getPointFromEvent(canvas, e);
    if (!canvas || !pt) return;

    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore if unsupported
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.beginPath();
    ctx.moveTo(pt.x, pt.y);
    setDrawingSlotIdx(slotIdx);
    userPointsRef.current = [pt];
  };

  const draw = (slotIdx: number, e: React.PointerEvent<HTMLCanvasElement>) => {
    e.stopPropagation();
    if (drawingSlotIdx !== slotIdx) return;

    const canvas = canvasRefs.current[slotIdx];
    const pt = getPointFromEvent(canvas, e);
    if (!canvas || !pt) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const data = slotDataByIdx[slotIdx];
    const prog = progressByIdx[slotIdx] || createInitialSlotProgress();
    const chunkIdx = data?.strokes[prog.currentStrokeIdx]?.chunkIndex ?? 0;

    ctx.lineWidth = e.pointerType === 'pen' ? 6.5 : 7;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = getRadicalChunkColor(chunkIdx, isDark);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
    userPointsRef.current.push(pt);
  };

  const stopDrawing = (slotIdx: number, e?: React.PointerEvent<HTMLCanvasElement>) => {
    e?.stopPropagation();
    if (drawingSlotIdx !== slotIdx) return;
    setDrawingSlotIdx(null);

    if (e) {
      try {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId);
        }
      } catch {
        // Ignore release errors
      }
    }

    const data = slotDataByIdx[slotIdx];
    const prog = progressByIdx[slotIdx] || createInitialSlotProgress();
    if (!data || prog.finished || prog.currentStrokeIdx >= data.strokes.length) {
      return;
    }

    if (userPointsRef.current.length < 3) {
      clearSlotCanvas(slotIdx);
      userPointsRef.current = [];
      return;
    }

    const canvas = canvasRefs.current[slotIdx];
    const targetStroke = data.strokes[prog.currentStrokeIdx];
    const result = evaluateUserStroke(
      userPointsRef.current,
      targetStroke.d,
      canvas?.width || 260,
      canvas?.height || 260,
      {
        strictness: 'normal',
        locale,
      }
    );

    if (result.isPass) {
      consecutiveFailsRef.current[slotIdx] = 0;
      const nextCompleted = [...prog.completedIndices, prog.currentStrokeIdx];
      const nextScores = [...prog.scores, result.score];
      const isSlotDone = prog.currentStrokeIdx + 1 >= data.strokes.length;

      setProgressByIdx((prev) => ({
        ...prev,
        [slotIdx]: {
          ...prog,
          currentStrokeIdx: isSlotDone ? prog.currentStrokeIdx : prog.currentStrokeIdx + 1,
          completedIndices: nextCompleted,
          scores: nextScores,
          finished: isSlotDone,
          showNextHint: false,
          isAutoHintActive: false,
          lastEval: result,
          wrongFlash: false,
        },
      }));

      userPointsRef.current = [];
      clearSlotCanvas(slotIdx);

      const finishedChunk = findNewlyCompletedChunk(
        data.chunks,
        prog.completedIndices,
        prog.currentStrokeIdx
      );
      if (finishedChunk) {
        showChunkToast(slotIdx, finishedChunk);
      }

      if (isSlotDone) {
        // Check if there are remaining unfinished characters in this card
        const remainingIndices = availableChars
          .map((_, i) => i)
          .filter((i) => {
            if (i === slotIdx) return false;
            const slotErr = slotDataByIdx[i]?.error;
            if (slotErr) return false;
            return !progressByIdx[i]?.finished;
          });

        if (remainingIndices.length > 0) {
          // Prefer the next unfinished slot after current, wrapping around if needed
          const nextAfter = remainingIndices.find((i) => i > slotIdx);
          const nextIdx = nextAfter !== undefined ? nextAfter : remainingIndices[0];
          setActiveSlotIdx(nextIdx);
          if (availableChars.length > 2) {
            setSlotPage(Math.floor(nextIdx / 2));
          }
        } else {
          // Every character in the compound word is complete!
          setAllCompletedBanner(true);
          speakJapanese(audioText || availableChars.join(''));
          autoRevealTimerRef.current = window.setTimeout(
            () => {
              onCompleteOrReveal();
            },
            finishedChunk ? 1500 : 900
          );
        }
      }
    } else {
      const nextFails = (consecutiveFailsRef.current[slotIdx] || 0) + 1;
      consecutiveFailsRef.current[slotIdx] = nextFails;
      const triggerAutoHint = nextFails >= 2;

      setProgressByIdx((prev) => ({
        ...prev,
        [slotIdx]: {
          ...(prev[slotIdx] || createInitialSlotProgress()),
          lastEval: result,
          wrongFlash: true,
          showNextHint: triggerAutoHint ? true : prog.showNextHint,
          isAutoHintActive: triggerAutoHint ? true : prog.isAutoHintActive,
        },
      }));

      clearSlotFailTimer(slotIdx);
      failTimersRef.current[slotIdx] = window.setTimeout(() => {
        clearSlotCanvas(slotIdx);
        setProgressByIdx((prev) => ({
          ...prev,
          [slotIdx]: {
            ...(prev[slotIdx] || createInitialSlotProgress()),
            wrongFlash: false,
          },
        }));
        delete failTimersRef.current[slotIdx];
      }, 280);
    }
  };

  const overallAccuracy = useMemo(() => {
    const allScores: number[] = [];
    for (let i = 0; i < availableChars.length; i++) {
      const scores = progressByIdx[i]?.scores;
      if (scores && scores.length > 0) allScores.push(...scores);
    }
    if (allScores.length === 0) return 0;
    return Math.round(allScores.reduce((a, b) => a + b, 0) / allScores.length);
  }, [availableChars.length, progressByIdx]);

  const anyLoadableError =
    availableChars.length > 0 &&
    availableChars.every((_, idx) => slotDataByIdx[idx] && !slotDataByIdx[idx].loading && slotDataByIdx[idx].error);

  return (
    <div
      onClick={(e) => e.stopPropagation()}
      className="w-full max-w-5xl mx-auto h-full flex flex-col lg:grid lg:grid-cols-12 gap-5 lg:gap-7 items-center justify-center my-auto px-2"
    >
      {/* Left Zone: Recall Prompt (Unfinished Kanji Hidden) + Action Controls */}
      <div
        className={`${
          isMultiChar ? 'lg:col-span-5' : 'lg:col-span-6'
        } w-full flex flex-col items-center lg:items-start text-center lg:text-left space-y-3`}
      >
        <div className="space-y-1.5 w-full">
          <div className="text-[11px] font-bold uppercase tracking-wider text-teal-700 dark:text-teal-400">
            {t('srs:blindWrite.eyebrow')}
          </div>
          {showHanViet && hanViet && (
            <div className="text-xl sm:text-2xl font-black text-slate-900 dark:text-slate-100 tracking-tight">
              {hanViet}
            </div>
          )}
          <div className="p-3 rounded-xl bg-teal-50/70 dark:bg-teal-950/60 border border-teal-100 dark:border-teal-800/70 text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">
            {meaning || t('srs:blindWrite.meaningFallback')}
          </div>
          {readingHint && (
            <div className="text-xs font-mono text-slate-600 dark:text-slate-300 flex items-center justify-center lg:justify-start gap-2">
              <span>{readingHint}</span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  speakJapanese(audioText || availableChars.join(''));
                }}
                className="p-1 rounded-lg hover:bg-teal-50 dark:hover:bg-teal-950/60 text-teal-700 dark:text-teal-400 cursor-pointer"
                title={t('srs:blindWrite.listenHint')}
                aria-label={t('srs:blindWrite.listenHint')}
              >
                <Volume2 className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>

        {/* Multi-character progress indicator chips (only reveals glyph AFTER slot finishes) */}
        {isMultiChar && (
          <div className="flex items-center flex-wrap gap-1.5 justify-center lg:justify-start">
            <span className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
              {t('srs:blindWrite.charProgress')}{' '}
              <strong className="text-teal-800 dark:text-teal-300">
                {finishedCharCount}/{availableChars.length}
              </strong>
            </span>
            {availableChars.map((ch, idx) => {
              const prog = progressByIdx[idx] || createInitialSlotProgress();
              const isSelected = idx === activeSlotIdx && !allCompletedBanner;
              return (
                <button
                  key={`${ch}-${idx}`}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    focusSlot(idx);
                  }}
                  className={`px-2 py-0.5 text-xs font-bold rounded-lg border inline-flex items-center gap-1 cursor-pointer tabular-nums transition-colors ${
                    prog.finished
                      ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-300 dark:border-emerald-700/80'
                      : isSelected
                        ? 'bg-teal-700 text-white border-teal-800'
                        : 'bg-white dark:bg-[#131c2e] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700/80 hover:border-teal-400'
                  }`}
                >
                  {prog.finished ? (
                    <>
                      <Check className="w-3 h-3 stroke-[3]" />
                      <span className="font-kanji">{ch}</span>
                    </>
                  ) : (
                    <span>#{idx + 1}</span>
                  )}
                </button>
              );
            })}
          </div>
        )}

        {/* Active Slot Stroke Progress & Feedback */}
        <div className="w-full flex flex-wrap items-center justify-center lg:justify-start gap-2 text-xs tabular-nums min-h-[20px]">
          {allCompletedBanner ? (
            <span className="inline-flex items-center gap-1.5 font-bold text-emerald-700 dark:text-emerald-400">
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              <span>
                {isMultiChar
                  ? t('srs:blindWrite.allCharsDone', { count: availableChars.length })
                  : t('srs:blindWrite.successRevealing')}
                {overallAccuracy > 0 ? ` (${overallAccuracy}%)` : ''}
              </span>
            </span>
          ) : (
            <>
              <span className="font-semibold text-slate-700 dark:text-slate-200">
                {isMultiChar ? `#${activeSlotIdx + 1} · ` : ''}
                {t('srs:blindWrite.strokeProgress')}{' '}
                <strong className="text-teal-800 dark:text-teal-300">
                  {activeCompletedCount}/{activeTotalStrokes || '?'}
                </strong>
              </span>

              {activeProg.lastEval && !activeProg.finished && (
                <span
                  className={`inline-flex items-center gap-1 font-semibold ${
                    activeProg.lastEval.isPass
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-rose-600 dark:text-rose-400'
                  }`}
                >
                  {activeProg.lastEval.isPass ? (
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  ) : (
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  )}
                  <span>
                    {activeProg.lastEval.isPass
                      ? t('srs:blindWrite.strokePass', { score: activeProg.lastEval.score })
                      : activeProg.lastEval.feedback}
                  </span>
                </span>
              )}

              {activeProg.isAutoHintActive && activeProg.showNextHint && !activeProg.finished && (
                <span className="text-[11px] font-medium text-teal-700 dark:text-teal-300">
                  · {t('srs:blindWrite.autoHintActive')}
                </span>
              )}
            </>
          )}
        </div>

        {/* Utility Buttons */}
        <div className="flex flex-wrap items-center justify-center lg:justify-start gap-2 pt-1">
          <button
            type="button"
            disabled={!activeData || activeData.strokes.length === 0 || activeProg.finished || allCompletedBanner}
            onClick={toggleActiveHint}
            className={`px-3 py-1.5 text-xs font-semibold rounded-xl border flex items-center gap-1.5 cursor-pointer disabled:opacity-45 transition-colors ${
              activeProg.showNextHint
                ? 'bg-teal-600 dark:bg-teal-500 border-teal-700 dark:border-teal-400 text-white dark:text-slate-950 font-bold'
                : 'bg-white dark:bg-[#131c2e] hover:bg-slate-50 dark:hover:bg-slate-800/70 border-slate-200 dark:border-slate-700/80 text-slate-700 dark:text-slate-200'
            }`}
          >
            <Lightbulb className={`w-3.5 h-3.5 ${activeProg.showNextHint ? '' : 'text-amber-500'}`} />
            <span>{t('srs:blindWrite.hintOneStroke')}</span>
          </button>

          <button
            type="button"
            disabled={!activeData || activeData.strokes.length === 0 || activeProg.finished || allCompletedBanner}
            onClick={toggleActiveGhost}
            className={`px-3 py-1.5 text-xs font-semibold rounded-xl border flex items-center gap-1.5 cursor-pointer disabled:opacity-45 transition-colors ${
              activeProg.showGhostAll
                ? 'bg-teal-50 dark:bg-teal-950/60 border-teal-300 dark:border-teal-700/80 text-teal-800 dark:text-teal-300'
                : 'bg-white dark:bg-[#131c2e] hover:bg-slate-50 dark:hover:bg-slate-800/70 border-slate-200 dark:border-slate-700/80 text-slate-700 dark:text-slate-200'
            }`}
          >
            <Ghost className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
            <span>{t('srs:blindWrite.showGhost')}</span>
          </button>

          <button
            type="button"
            disabled={activeProg.completedIndices.length === 0 || allCompletedBanner}
            onClick={handleUndoActiveStroke}
            className="px-2.5 py-1.5 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#131c2e] hover:bg-slate-50 dark:hover:bg-slate-800/70 text-slate-700 dark:text-slate-200 flex items-center gap-1 cursor-pointer disabled:opacity-40 transition-colors"
            title={t('srs:blindWrite.undo')}
            aria-label={t('srs:blindWrite.undo')}
          >
            <Undo2 className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
            <span className="hidden sm:inline">{t('srs:blindWrite.undo')}</span>
          </button>

          <button
            type="button"
            onClick={handleResetActiveOrAll}
            className="px-3 py-1.5 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#131c2e] hover:bg-slate-50 dark:hover:bg-slate-800/70 text-slate-700 dark:text-slate-200 flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
            <span>{t('srs:blindWrite.redraw')}</span>
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onCompleteOrReveal();
            }}
            className="px-3 py-1.5 text-xs font-bold rounded-xl border border-teal-200 dark:border-teal-800/70 bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/50 text-teal-800 dark:text-teal-300 flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>{t('srs:blindWrite.showAnswer')}</span>
          </button>
        </div>
      </div>

      {/* Right Zone: Simultaneous Multi-Slot Blind Writing Grid */}
      <div
        className={`${
          isMultiChar ? 'lg:col-span-7 w-full' : 'lg:col-span-6 w-full'
        } flex flex-col items-center justify-center gap-2.5`}
      >
        <div
          className={`w-full grid gap-2.5 sm:gap-3 ${
            visibleSlots.length === 1
              ? 'grid-cols-1 max-w-[270px] sm:max-w-[300px] lg:max-w-[320px] mx-auto'
              : 'grid-cols-2 max-w-[540px] mx-auto'
          }`}
        >
          {visibleSlots.map(({ char, slotIdx }) => {
            const data = slotDataByIdx[slotIdx];
            const prog = progressByIdx[slotIdx] || createInitialSlotProgress();
            const isActive = slotIdx === activeSlotIdx && !allCompletedBanner;
            const slotAvg =
              prog.scores.length > 0
                ? Math.round(prog.scores.reduce((a, b) => a + b, 0) / prog.scores.length)
                : 0;
            const currentStroke = data?.strokes[prog.currentStrokeIdx];

            return (
              <div
                key={`${charsKey}-slot-${slotIdx}`}
                onClick={(e) => {
                  e.stopPropagation();
                  if (!prog.finished && slotIdx !== activeSlotIdx) {
                    focusSlot(slotIdx);
                  }
                }}
                className={`relative aspect-square w-full bg-white dark:bg-[#131c2e] rounded-2xl border-2 shadow-inner overflow-hidden select-none transition-all duration-150 ${
                  prog.wrongFlash
                    ? 'border-rose-400 bg-rose-50/15 dark:bg-rose-950/40'
                    : prog.finished
                      ? 'border-emerald-400/85 dark:border-emerald-600/80'
                      : isActive
                        ? 'border-teal-500/85 dark:border-teal-500/80 ring-2 ring-teal-500/15'
                        : 'border-slate-200 dark:border-slate-700/80 hover:border-teal-400/60 cursor-pointer'
                }`}
              >
                <KanjiGridOverlay />

                {/* Transient floating radical completion pop-up (~1.45s) */}
                {completedChunkToast?.slotIdx === slotIdx && (
                  <RadicalChunkToast
                    chunk={completedChunkToast.chunk}
                    isDark={isDark}
                    isEn={isEn}
                    compact={isMultiChar}
                    aboveCornerBadge={prog.finished}
                  />
                )}

                {data && !data.loading && !data.error && data.strokes.length > 0 && (
                  <svg
                    viewBox="0 0 109 109"
                    className="absolute inset-0 w-full h-full pointer-events-none select-none"
                    aria-hidden="true"
                  >
                    {/* Optional ghost outline (only when toggled for this slot) */}
                    {prog.showGhostAll && (
                      <g
                        fill="none"
                        stroke="#94a3b8"
                        strokeOpacity={0.22}
                        strokeWidth={4.2}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        {data.strokes.map((s) => (
                          <path key={`bg-${slotIdx}-${s.index}`} d={s.d} />
                        ))}
                      </g>
                    )}

                    {/* Completed strokes grouped by harmonious radical chunk color */}
                    <g fill="none" strokeWidth={4.6} strokeLinecap="round" strokeLinejoin="round">
                      {prog.completedIndices.map((sIdx) => {
                        const s = data.strokes[sIdx];
                        if (!s) return null;
                        return (
                          <path
                            key={`bd-${slotIdx}-${sIdx}`}
                            d={s.d}
                            stroke={getRadicalChunkColor(s.chunkIndex, isDark)}
                          />
                        );
                      })}
                    </g>

                    {/* Animated directional stroke hint (on-demand or auto after 2 misses) */}
                    {!prog.finished && prog.showNextHint && currentStroke && (
                      <StrokeHintGuide
                        key={`blind-hint-${slotIdx}-${prog.currentStrokeIdx}`}
                        d={currentStroke.d}
                        startPoint={currentStroke.startPoint}
                        strokeNumber={prog.currentStrokeIdx + 1}
                        isDark={isDark}
                      />
                    )}
                  </svg>
                )}

                {/* Interactive Drawing Canvas */}
                <canvas
                  ref={(el) => {
                    canvasRefs.current[slotIdx] = el;
                  }}
                  width={260}
                  height={260}
                  onPointerDown={(e) => startDrawing(slotIdx, e)}
                  onPointerMove={(e) => draw(slotIdx, e)}
                  onPointerUp={(e) => stopDrawing(slotIdx, e)}
                  onPointerCancel={(e) => stopDrawing(slotIdx, e)}
                  className={`absolute inset-0 w-full h-full touch-none z-10 ${
                    !prog.finished && data && !data.loading && !data.error
                      ? 'cursor-crosshair'
                      : 'pointer-events-none'
                  }`}
                />

                {/* Top-left slot badge: conceals Kanji until slot is finished */}
                {isMultiChar && (
                  <span
                    className={`absolute top-2 left-2 px-1.5 py-0.5 rounded-md text-[10px] font-bold pointer-events-none z-20 tabular-nums ${
                      prog.finished
                        ? 'bg-emerald-100/95 dark:bg-emerald-950/90 text-emerald-700 dark:text-emerald-300'
                        : isActive
                          ? 'bg-teal-100/95 dark:bg-teal-950/90 text-teal-800 dark:text-teal-300'
                          : 'bg-slate-200/80 dark:bg-slate-800/85 text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {prog.finished ? (
                      <span className="font-kanji">
                        {slotIdx + 1}. {char}
                      </span>
                    ) : (
                      `#${slotIdx + 1}`
                    )}
                  </span>
                )}

                {/* Subtle inactive prompt on uncompleted sibling slot */}
                {isMultiChar && !isActive && !prog.finished && !data?.loading && !data?.error && (
                  <span className="absolute bottom-2 right-2 px-1.5 py-0.5 rounded bg-slate-900/55 dark:bg-slate-800/85 text-white/90 text-[10px] font-semibold pointer-events-none z-20">
                    {t('srs:blindWrite.tapToWrite')}
                  </span>
                )}

                {/* Completed slot badge */}
                {prog.finished && (
                  <span className="absolute bottom-2 right-2 px-1.5 py-0.5 rounded-md bg-emerald-600 text-white text-[10px] font-bold inline-flex items-center gap-1 pointer-events-none z-20 tabular-nums shadow-2xs">
                    <Check className="w-2.5 h-2.5 stroke-[3]" />
                    {!isMultiChar && <span className="font-kanji">{char}</span>}
                    {slotAvg}%
                  </span>
                )}

                {/* Loading indicator */}
                {data?.loading && (
                  <div className="absolute inset-0 bg-white/75 dark:bg-[#131c2e]/80 flex items-center justify-center z-20">
                    <Loader2 className="w-5 h-5 animate-spin text-teal-700 dark:text-teal-400" />
                  </div>
                )}

                {/* Per-slot error state */}
                {data && !data.loading && data.error && (
                  <div className="absolute inset-0 bg-white/95 dark:bg-[#131c2e]/95 flex flex-col items-center justify-center p-3 text-center gap-2 z-20">
                    <p className="text-[11px] text-slate-600 dark:text-slate-300 font-medium">
                      {t('srs:blindWrite.loadError')}
                    </p>
                    {anyLoadableError && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onCompleteOrReveal();
                        }}
                        className="px-2.5 py-1 text-[11px] font-bold text-white bg-teal-700 rounded-lg cursor-pointer"
                      >
                        {t('srs:blindWrite.openAnswer')}
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* 3+ Kanji pagination footer */}
        {availableChars.length > 2 && (
          <div className="flex items-center justify-center gap-2">
            <button
              type="button"
              disabled={slotPage === 0}
              onClick={(e) => {
                e.stopPropagation();
                setSlotPage((p) => Math.max(0, p - 1));
              }}
              className="w-7 h-7 rounded-lg border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#131c2e] flex items-center justify-center text-slate-600 dark:text-slate-300 disabled:opacity-35 cursor-pointer"
              aria-label={t('srs:blindWrite.prevPage')}
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400 tabular-nums px-1">
              {slotPage + 1}/{totalPages}
            </span>
            <button
              type="button"
              disabled={slotPage + 1 >= totalPages}
              onClick={(e) => {
                e.stopPropagation();
                setSlotPage((p) => Math.min(totalPages - 1, p + 1));
              }}
              className="w-7 h-7 rounded-lg border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#131c2e] flex items-center justify-center text-slate-600 dark:text-slate-300 disabled:opacity-35 cursor-pointer"
              aria-label={t('srs:blindWrite.nextPage')}
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
