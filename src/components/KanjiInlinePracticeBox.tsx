import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Award,
  CheckCircle2,
  EyeOff,
  Ghost,
  Grid3X3,
  Lightbulb,
  PenTool,
  PlayCircle,
  RefreshCw,
  RotateCcw,
  SkipForward,
  Target,
  Undo2,
} from 'lucide-react';
import { KanjiGridOverlay } from './KanjiGridOverlay';
import { KanjiSvgView } from './KanjiSvgView';
import { adaptStrokeColorForTheme, StrokeAnimation } from './StrokeAnimation';
import { StrokeHintGuide } from './StrokeHintGuide';
import { RadicalChunkBar, RadicalChunkToast } from './RadicalChunkBar';
import { useTheme } from '../context/ThemeContext';
import { useTranslation } from 'react-i18next';
import { useLocale } from '../context/LocaleContext';
import { fetchKanjiSvg, saveKanjiSvgToCache } from '../utils/kanji';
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
import { recordKanjiMistake, recordKanjiSuccess } from '../services/mistakeBankService';

interface KanjiInlinePracticeBoxProps {
  kanji: string;
  hex: string;
  svgUrl: string;
  defaultTab?: 'practice' | 'animation';
}

export const KanjiInlinePracticeBox: React.FC<KanjiInlinePracticeBoxProps> = ({
  kanji,
  hex,
  svgUrl,
  defaultTab = 'practice',
}) => {
  const { isDark } = useTheme();
  const { isEn } = useLocale();
  const { t } = useTranslation(['kanji', 'common']);
  const [activeTab, setActiveTab] = useState<'practice' | 'animation'>(defaultTab);
  const [showGrid, setShowGrid] = useState<boolean>(true);
  const [practiceSubMode, setPracticeSubMode] = useState<'guided' | 'blind' | 'free'>('guided');
  const [showGhostGuide, setShowGhostGuide] = useState<boolean>(true);
  const [showHintStroke, setShowHintStroke] = useState<boolean>(false);
  const [isAutoHintActive, setIsAutoHintActive] = useState<boolean>(false);
  const [showStartMarker, setShowStartMarker] = useState<boolean>(true);
  const [penColor, setPenColor] = useState<string>('#0f766e');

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
  const [isWrongFlash, setIsWrongFlash] = useState<boolean>(false);
  const [isDrawing, setIsDrawing] = useState<boolean>(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const userPointsRef = useRef<Point[]>([]);
  const failClearTimerRef = useRef<number | null>(null);
  const chunkNoticeTimerRef = useRef<number | null>(null);
  const consecutiveWritingFailsRef = useRef<number>(0);
  const hadWritingFailOnCharRef = useRef<boolean>(false);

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

  useEffect(() => {
    let cancelled = false;
    resetPracticeTest();
    setPracticeStrokes([]);
    setPracticeChunks([]);
    setStrokeStartPoints([]);

    async function loadStrokes() {
      try {
        const text = await fetchKanjiSvg(svgUrl, hex);
        if (cancelled) return;
        saveKanjiSvgToCache(svgUrl, text);

        const parsed = parsePracticeKanjiSvg(text, kanji, 'inline-stroke');
        setPracticeStrokes(parsed.strokes);
        setPracticeChunks(parsed.chunks);
        setStrokeStartPoints(parsed.strokes.map((s) => s.startPoint));
      } catch {
        // Keep graceful SVG fallback when offline without cache
      }
    }

    loadStrokes();
    return () => {
      cancelled = true;
      clearFailTimer();
      clearChunkNotice();
    };
  }, [kanji, hex, svgUrl, resetPracticeTest, clearFailTimer, clearChunkNotice]);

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

    ctx.lineWidth = e.pointerType === 'pen' ? 6.5 : 7;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const activeChunkIdx = practiceStrokes[currentStrokeIdx]?.chunkIndex ?? currentStrokeIdx;
    ctx.strokeStyle =
      practiceSubMode !== 'free'
        ? getRadicalChunkColor(activeChunkIdx, isDark)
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
            recordKanjiSuccess(kanji);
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
          recordKanjiMistake(kanji, 'writing');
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

  const avgScore = Math.round(
    strokeScores.reduce((a, b) => a + b, 0) / (strokeScores.length || 1)
  );

  return (
    <div className="w-full h-full bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200/90 dark:border-slate-700/80 shadow-xs p-5 flex flex-col justify-between gap-4">
      {/* Top Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 pb-3 border-b border-slate-100 dark:border-slate-800">
        <h2 className="text-base font-extrabold text-slate-900 dark:text-slate-100 whitespace-nowrap">
          {t('practiceTitle', { char: kanji })}
        </h2>

        <div className="inline-flex p-1 bg-slate-100 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700/80 text-xs">
          <button
            type="button"
            onClick={() => setActiveTab('practice')}
            className={`px-3 py-1.5 rounded-lg font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'practice'
                ? 'bg-teal-700 text-white shadow-2xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <PenTool className="w-3.5 h-3.5 shrink-0" />
            <span>{t('tabPractice')}</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('animation')}
            className={`px-3 py-1.5 rounded-lg font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'animation'
                ? 'bg-teal-700 text-white shadow-2xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <PlayCircle className="w-3.5 h-3.5 shrink-0" />
            <span>{t('tabAnimation')}</span>
          </button>
        </div>
      </div>

      {activeTab === 'animation' ? (
        <div className="flex-1 flex items-center justify-center py-2">
          <StrokeAnimation
            svgUrl={svgUrl}
            kanji={kanji}
            hex={hex}
            size={280}
            showGrid={showGrid}
            onToggleGrid={setShowGrid}
            isTabActive={activeTab === 'animation'}
          />
        </div>
      ) : (
        <div className="flex-1 flex flex-col justify-between gap-4">
          {/* 3 Submodes */}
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
              <span>{t('modeGuided')}</span>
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
              <span>{t('modeBlind')}</span>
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
              <span>{t('modeFree')}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-center flex-1">
            {/* Writing Stage */}
            <div className="sm:col-span-6 flex flex-col items-center justify-center">
              <div
                className={`relative w-full aspect-square max-w-[260px] bg-white dark:bg-[#131c2e] rounded-2xl border-2 shadow-inner overflow-hidden select-none transition-colors duration-150 ${
                  isWrongFlash
                    ? 'border-rose-400 bg-rose-50/10 dark:bg-rose-950/45'
                    : isPracticeFinished && practiceSubMode !== 'free'
                      ? 'border-emerald-300 dark:border-emerald-700/80'
                      : 'border-slate-200 dark:border-slate-700/80'
                }`}
              >
                {showGrid && <KanjiGridOverlay />}

                <RadicalChunkToast
                  chunk={practiceSubMode !== 'free' && !isPracticeFinished ? completedChunkNotice : null}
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
                          <path key={`g-${s.id}-${idx}`} d={s.d} />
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
                                key={`ihl-${s.id}-${s.index}`}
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
                              key={`d-${s.id}-${idx}`}
                              d={s.d}
                              style={{
                                stroke: color,
                                strokeWidth: highlightedChunkIdx === s.chunkIndex ? 5.2 : 4.4,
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
                          key={`inline-hint-${kanji}-${currentStrokeIdx}`}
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
                      svgUrl={svgUrl}
                      kanji={kanji}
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
                  title={t('practice.canvasTitle')}
                />

                {practiceSubMode !== 'free' && isPracticeFinished && (
                  <div className="absolute inset-0 bg-white/95 dark:bg-[#131c2e] backdrop-blur-xs flex flex-col items-center justify-center p-4 text-center z-20">
                    <div className="w-10 h-10 bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-400 border border-teal-200 dark:border-teal-800/70 rounded-xl flex items-center justify-center mb-1.5">
                      <Award className="w-5 h-5" />
                    </div>
                    <p className="text-sm font-black text-slate-900 dark:text-slate-100">
                      {t('practice.completedChar', { char: kanji })}
                    </p>
                    <div className="text-2xl font-black text-teal-700 dark:text-teal-400 font-mono tabular-nums my-1">
                      {avgScore}%
                    </div>
                    {practiceChunks.length >= 2 && (
                      <p className="text-xs font-bold text-slate-700 dark:text-slate-200 font-kanji mb-1">
                        {formatChunkFormula(practiceChunks, kanji, isEn)}
                      </p>
                    )}
                    <p className="text-xs text-slate-600 dark:text-slate-300 mb-3">
                      {avgScore >= 80 ? t('practice.greatResult') : t('practice.allStrokesDone')}
                    </p>
                    <div className="flex flex-wrap items-center justify-center gap-2">
                      <button
                        type="button"
                        onClick={resetPracticeTest}
                        className="px-3 py-1.5 bg-teal-700 hover:bg-teal-800 text-white rounded-xl text-xs font-bold transition-colors flex items-center gap-1 cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>{t('reset')}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          switchPracticeMode(practiceSubMode === 'guided' ? 'blind' : 'guided')
                        }
                        className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700/80 cursor-pointer"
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

            {/* Right Live Status & Mode Calibration */}
            <div className="sm:col-span-6 flex flex-col justify-center space-y-3">
              {practiceSubMode !== 'free' ? (
                <>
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
                            <strong className="text-slate-900 dark:text-slate-100 font-mono">{avgScore}%</strong>
                          </>
                        ) : (
                          <span>
                            {practiceSubMode === 'blind'
                              ? t('modeBlind')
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
                                    (completedStrokeIndices.length / practiceStrokes.length) * 100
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
                    className={`min-h-[68px] rounded-xl border px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs ${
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
                      <div className="leading-relaxed">
                        {practiceSubMode === 'blind'
                          ? t('practice.blindHint')
                          : t('practice.guidedHintModal')}
                      </div>
                    )}
                  </div>
                </>
              ) : (
                <div className="space-y-3.5">
                  <div className="min-h-[68px] rounded-xl border border-slate-200/80 dark:border-slate-700/80 bg-slate-50/80 dark:bg-slate-900 px-3.5 py-2.5 flex items-center text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {t('practice.freeHint')}
                  </div>

                  <div className="space-y-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                      {t('practice.inkColor')}
                    </span>
                    <div className="flex items-center gap-2.5 flex-wrap">
                      {[
                        { color: '#0f766e', bgClass: 'bg-[#0f766e]', label: t('colors.teal') },
                        { color: '#2563eb', bgClass: 'bg-[#2563eb]', label: t('colors.blue') },
                        { color: '#dc2626', bgClass: 'bg-[#dc2626]', label: t('colors.red') },
                        { color: '#16a34a', bgClass: 'bg-[#16a34a]', label: t('colors.green') },
                        { color: '#0f172a', bgClass: 'bg-[#0f172a]', label: t('colors.inkBlack') },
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

          {/* Unified Full-Width Bottom Control Bar */}
          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2.5">
            {/* Display Toggles */}
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setShowGhostGuide((v) => !v)}
                className={`px-2.5 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
                  showGhostGuide
                    ? 'bg-teal-50 dark:bg-teal-950/60 border-teal-300 dark:border-teal-700/80 text-teal-800 dark:text-teal-300'
                    : 'bg-white dark:bg-[#131c2e] hover:bg-slate-50 dark:hover:bg-slate-800/70 border-slate-200 dark:border-slate-700/80 text-slate-700 dark:text-slate-200'
                }`}
              >
                <Ghost className="w-3.5 h-3.5 shrink-0" />
                <span>{t('ghostGuide')}</span>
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
                  className={`px-2.5 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors disabled:opacity-45 ${
                    showHintStroke
                      ? 'bg-teal-600 dark:bg-teal-500 border-teal-700 dark:border-teal-400 text-white dark:text-slate-950 font-bold'
                      : 'bg-white dark:bg-[#131c2e] hover:bg-slate-50 dark:hover:bg-slate-800/70 border-slate-200 dark:border-slate-700/80 text-slate-700 dark:text-slate-200'
                  }`}
                >
                  <Lightbulb className="w-3.5 h-3.5 shrink-0" />
                  <span>{t('hintStroke')}</span>
                </button>
              )}

              {practiceSubMode === 'guided' && (
                <button
                  type="button"
                  disabled={isPracticeFinished}
                  onClick={() => setShowStartMarker((v) => !v)}
                  className={`px-2.5 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors disabled:opacity-45 ${
                    showStartMarker
                      ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-300 text-emerald-800 dark:text-emerald-300'
                      : 'bg-white dark:bg-[#131c2e] hover:bg-slate-50 dark:hover:bg-slate-800/70 border-slate-200 dark:border-slate-700/80 text-slate-700 dark:text-slate-200'
                  }`}
                >
                  <Target className="w-3.5 h-3.5 shrink-0" />
                  <span>{t('practice.startDot')}</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setShowGrid((v) => !v)}
                className={`px-2.5 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
                  showGrid
                    ? 'bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-slate-600 text-slate-900 dark:text-slate-100'
                    : 'bg-white dark:bg-[#131c2e] hover:bg-slate-50 dark:hover:bg-slate-800/70 border-slate-200 dark:border-slate-700/80 text-slate-700 dark:text-slate-200'
                }`}
              >
                <Grid3X3 className="w-3.5 h-3.5 shrink-0" />
                <span>{t('gridToggle')}</span>
              </button>
            </div>

            {/* Flow Actions */}
            {practiceSubMode !== 'free' ? (
              <div className="w-full sm:w-auto grid grid-cols-3 sm:flex items-center gap-1.5 sm:ml-auto">
                <button
                  type="button"
                  onClick={undoLastStroke}
                  disabled={completedStrokeIndices.length === 0}
                  className="py-1.5 px-3 bg-white dark:bg-[#131c2e] hover:bg-slate-50 dark:hover:bg-slate-800/70 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700/80 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors disabled:opacity-40"
                >
                  <Undo2 className="w-3.5 h-3.5 shrink-0" />
                  <span>{t('undo')}</span>
                </button>
                <button
                  type="button"
                  onClick={skipCurrentStroke}
                  disabled={isPracticeFinished || practiceStrokes.length === 0}
                  className="py-1.5 px-3 bg-white dark:bg-[#131c2e] hover:bg-slate-50 dark:hover:bg-slate-800/70 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700/80 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors disabled:opacity-40"
                >
                  <SkipForward className="w-3.5 h-3.5 shrink-0" />
                  <span>{t('skip')}</span>
                </button>
                <button
                  type="button"
                  onClick={resetPracticeTest}
                  className="py-1.5 px-3 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-700/80 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                  <span>{t('reset')}</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={clearCanvas}
                className="w-full sm:w-auto sm:ml-auto py-1.5 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#131c2e] hover:bg-rose-50 dark:hover:bg-rose-950/50 hover:border-rose-200 hover:text-rose-700 text-slate-700 dark:text-slate-200 text-xs font-semibold flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
              >
                <RefreshCw className="w-3.5 h-3.5 shrink-0" />
                <span>{t('common:clear')}</span>
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
