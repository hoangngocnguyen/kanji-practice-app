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
import { MAZII_STROKE_COLORS, StrokeAnimation } from './StrokeAnimation';
import { fetchKanjiSvg, saveKanjiSvgToCache } from '../utils/kanji';
import {
  evaluateUserStroke,
  Point,
  sampleSvgPathPoints,
  StrokeEvaluationResult,
  StrokeStrictness,
} from '../utils/strokeMatcher';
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
  const [activeTab, setActiveTab] = useState<'practice' | 'animation'>(defaultTab);
  const [showGrid, setShowGrid] = useState<boolean>(true);
  const [practiceSubMode, setPracticeSubMode] = useState<'guided' | 'blind' | 'free'>('guided');
  const [practiceStrictness, setPracticeStrictness] = useState<StrokeStrictness>('normal');
  const [showGhostGuide, setShowGhostGuide] = useState<boolean>(true);
  const [showHintStroke, setShowHintStroke] = useState<boolean>(false);
  const [showStartMarker, setShowStartMarker] = useState<boolean>(true);
  const [penColor, setPenColor] = useState<string>('#0f766e');

  const [practiceStrokes, setPracticeStrokes] = useState<
    Array<{ id: string; d: string; index: number }>
  >([]);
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
  const consecutiveWritingFailsRef = useRef<number>(0);
  const hadWritingFailOnCharRef = useRef<boolean>(false);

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
    setCurrentStrokeIdx(0);
    setCompletedStrokeIndices([]);
    setStrokeScores([]);
    setLastEvaluation(null);
    setIsPracticeFinished(false);
    setShowHintStroke(false);
    setIsWrongFlash(false);
    consecutiveWritingFailsRef.current = 0;
    hadWritingFailOnCharRef.current = false;
    userPointsRef.current = [];
    clearCanvas();
  }, [clearCanvas, clearFailTimer]);

  const switchPracticeMode = useCallback(
    (nextMode: 'guided' | 'blind' | 'free') => {
      clearFailTimer();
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
        userPointsRef.current = [];
        clearCanvas();
      }
    },
    [clearCanvas, clearFailTimer, resetPracticeTest]
  );

  useEffect(() => {
    let cancelled = false;
    resetPracticeTest();
    setPracticeStrokes([]);
    setStrokeStartPoints([]);

    async function loadStrokes() {
      try {
        const text = await fetchKanjiSvg(svgUrl, hex);
        if (cancelled) return;
        saveKanjiSvgToCache(svgUrl, text);

        const parser = new DOMParser();
        const doc = parser.parseFromString(text, 'image/svg+xml');
        const pathElements = Array.from(doc.querySelectorAll('path[d]'));
        const parsed = pathElements.map((el, i) => ({
          id: el.getAttribute('id') || `inline-stroke-${i}`,
          d: el.getAttribute('d') || '',
          index: i,
        }));

        setPracticeStrokes(parsed);
        const startPoints = parsed.map((s) => {
          const pts = sampleSvgPathPoints(s.d, 4);
          return pts[0] || { x: 50, y: 50 };
        });
        setStrokeStartPoints(startPoints);
      } catch {
        // Keep graceful SVG fallback when offline without cache
      }
    }

    loadStrokes();
    return () => {
      cancelled = true;
      clearFailTimer();
    };
  }, [kanji, hex, svgUrl, resetPracticeTest, clearFailTimer]);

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
    ctx.strokeStyle =
      practiceSubMode !== 'free'
        ? MAZII_STROKE_COLORS[currentStrokeIdx % MAZII_STROKE_COLORS.length] || penColor
        : penColor;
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
        canvas?.height || 280,
        { strictness: practiceStrictness }
      );
      setLastEvaluation(evalResult);

      if (evalResult.isPass) {
        consecutiveWritingFailsRef.current = 0;
        const nextScores = [...strokeScores, evalResult.score];
        setStrokeScores(nextScores);
        setCompletedStrokeIndices((prev) => [...prev, currentStrokeIdx]);
        setShowHintStroke(false);
        setIsWrongFlash(false);
        userPointsRef.current = [];
        clearCanvas();

        if (currentStrokeIdx + 1 >= practiceStrokes.length) {
          setIsPracticeFinished(true);
          if (!hadWritingFailOnCharRef.current) {
            recordKanjiSuccess(kanji);
          }
        } else {
          setCurrentStrokeIdx((prev) => prev + 1);
        }
      } else {
        consecutiveWritingFailsRef.current += 1;
        hadWritingFailOnCharRef.current = true;
        if (consecutiveWritingFailsRef.current === 2) {
          recordKanjiMistake(kanji, 'writing');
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
    clearCanvas();
    setIsWrongFlash(false);
    setCompletedStrokeIndices((prev) => prev.slice(0, -1));
    setStrokeScores((prev) => prev.slice(0, -1));
    setCurrentStrokeIdx((prev) => Math.max(0, prev - 1));
    setIsPracticeFinished(false);
    setLastEvaluation(null);
    setShowHintStroke(false);
    userPointsRef.current = [];
  };

  const skipCurrentStroke = () => {
    if (isPracticeFinished || currentStrokeIdx >= practiceStrokes.length) return;
    clearFailTimer();
    clearCanvas();
    setIsWrongFlash(false);
    setStrokeScores((prev) => [...prev, 60]);
    setCompletedStrokeIndices((prev) => [...prev, currentStrokeIdx]);
    setShowHintStroke(false);
    userPointsRef.current = [];
    if (currentStrokeIdx + 1 >= practiceStrokes.length) {
      setIsPracticeFinished(true);
    } else {
      setCurrentStrokeIdx((prev) => prev + 1);
    }
  };

  const avgScore = Math.round(
    strokeScores.reduce((a, b) => a + b, 0) / (strokeScores.length || 1)
  );

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-4 sm:p-5 space-y-3.5">
      {/* Top Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-100">
        <h2 className="text-sm sm:text-base font-extrabold text-slate-900">
          Luyện viết &amp; Thứ tự nét chữ {kanji}
        </h2>

        <div className="inline-flex p-1 bg-slate-100 rounded-xl border border-slate-200 text-xs">
          <button
            type="button"
            onClick={() => setActiveTab('practice')}
            className={`px-3 py-1.5 rounded-lg font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'practice'
                ? 'bg-teal-700 text-white shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <PenTool className="w-3.5 h-3.5 shrink-0" />
            <span>Tập viết trực tiếp</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('animation')}
            className={`px-3 py-1.5 rounded-lg font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'animation'
                ? 'bg-teal-700 text-white shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <PlayCircle className="w-3.5 h-3.5 shrink-0" />
            <span>Hoạt ảnh nét</span>
          </button>
        </div>
      </div>

      {activeTab === 'animation' ? (
        <div className="py-1">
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
        <div className="space-y-3.5">
          {/* 3 Submodes */}
          <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-xl border border-slate-200 text-xs">
            <button
              type="button"
              onClick={() => switchPracticeMode('guided')}
              className={`py-1.5 px-2 rounded-lg font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                practiceSubMode === 'guided'
                  ? 'bg-teal-700 text-white shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Target className="w-3.5 h-3.5 shrink-0" />
              <span>Có mẫu mờ</span>
            </button>
            <button
              type="button"
              onClick={() => switchPracticeMode('blind')}
              className={`py-1.5 px-2 rounded-lg font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                practiceSubMode === 'blind'
                  ? 'bg-teal-700 text-white shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <EyeOff className="w-3.5 h-3.5 shrink-0" />
              <span>Viết mù</span>
            </button>
            <button
              type="button"
              onClick={() => switchPracticeMode('free')}
              className={`py-1.5 px-2 rounded-lg font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                practiceSubMode === 'free'
                  ? 'bg-teal-700 text-white shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <PenTool className="w-3.5 h-3.5 shrink-0" />
              <span>Viết tự do</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-start">
            {/* Writing Stage */}
            <div className="sm:col-span-6 flex flex-col items-center">
              <div
                className={`relative w-full aspect-square max-w-[260px] bg-white rounded-2xl border-2 shadow-inner overflow-hidden select-none transition-colors duration-150 ${
                  isWrongFlash
                    ? 'border-rose-400 bg-rose-50/10'
                    : isPracticeFinished && practiceSubMode !== 'free'
                      ? 'border-emerald-300'
                      : 'border-slate-200'
                }`}
              >
                {showGrid && <KanjiGridOverlay />}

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

                    {practiceSubMode !== 'free' && (
                      <g
                        style={{
                          fill: 'none',
                          strokeWidth: 4.4,
                          strokeLinecap: 'round',
                          strokeLinejoin: 'round',
                        }}
                      >
                        {completedStrokeIndices.map((idx) => {
                          const s = practiceStrokes[idx];
                          if (!s) return null;
                          const color =
                            MAZII_STROKE_COLORS[idx % MAZII_STROKE_COLORS.length] || '#0f766e';
                          return <path key={`d-${s.id}-${idx}`} d={s.d} style={{ stroke: color }} />;
                        })}
                      </g>
                    )}

                    {practiceSubMode !== 'free' &&
                      showHintStroke &&
                      practiceStrokes[currentStrokeIdx] &&
                      !isPracticeFinished && (
                        <path
                          d={practiceStrokes[currentStrokeIdx].d}
                          style={{
                            fill: 'none',
                            stroke: '#d97706',
                            strokeOpacity: 0.65,
                            strokeWidth: 3.8,
                            strokeLinecap: 'round',
                            strokeLinejoin: 'round',
                            strokeDasharray: '3.2 2.8',
                          }}
                        />
                      )}

                    {practiceSubMode !== 'free' &&
                      !isPracticeFinished &&
                      strokeStartPoints[currentStrokeIdx] &&
                      (showHintStroke || (practiceSubMode === 'guided' && showStartMarker)) && (
                        <g>
                          <circle
                            cx={strokeStartPoints[currentStrokeIdx].x}
                            cy={strokeStartPoints[currentStrokeIdx].y}
                            r="3.2"
                            fill={showHintStroke ? '#d97706' : '#059669'}
                            stroke="#ffffff"
                            strokeWidth="0.9"
                          />
                          <text
                            x={Math.min(98, strokeStartPoints[currentStrokeIdx].x + 4.4)}
                            y={Math.max(8, strokeStartPoints[currentStrokeIdx].y - 3.2)}
                            fontSize="5.4"
                            fontWeight="700"
                            fill={showHintStroke ? '#b45309' : '#047857'}
                          >
                            #{currentStrokeIdx + 1}
                          </text>
                        </g>
                      )}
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
                  title="Dùng chuột, ngón tay hoặc bút cảm ứng để viết"
                />

                {practiceSubMode !== 'free' && isPracticeFinished && (
                  <div className="absolute inset-0 bg-white/95 backdrop-blur-xs flex flex-col items-center justify-center p-4 text-center z-20">
                    <div className="w-10 h-10 bg-teal-50 text-teal-700 border border-teal-200 rounded-xl flex items-center justify-center mb-1.5">
                      <Award className="w-5 h-5" />
                    </div>
                    <p className="text-sm font-black text-slate-900">Hoàn thành chữ {kanji}</p>
                    <div className="text-2xl font-black text-teal-700 font-mono tabular-nums my-1">
                      {avgScore}%
                    </div>
                    <p className="text-xs text-slate-600 mb-3">
                      {avgScore >= 80
                        ? 'Chuẩn xác thứ tự và hướng nét.'
                        : 'Đã hoàn tất đủ số nét của chữ.'}
                    </p>
                    <div className="flex flex-wrap items-center justify-center gap-2">
                      <button
                        type="button"
                        onClick={resetPracticeTest}
                        className="px-3 py-1.5 bg-teal-700 hover:bg-teal-800 text-white rounded-xl text-xs font-bold transition-colors flex items-center gap-1 cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Luyện lại</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          switchPracticeMode(practiceSubMode === 'guided' ? 'blind' : 'guided')
                        }
                        className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-semibold border border-slate-200 cursor-pointer"
                      >
                        {practiceSubMode === 'guided' ? 'Thử viết mù' : 'Về mẫu mờ'}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Right Controls */}
            <div className="sm:col-span-6 space-y-2.5">
              {practiceSubMode !== 'free' ? (
                <>
                  <div className="flex items-center justify-between border-b border-slate-200/80 pb-1.5 text-xs tabular-nums">
                    <div className="font-bold text-slate-800">
                      {isPracticeFinished ? (
                        <span className="text-emerald-700">
                          Hoàn thành {practiceStrokes.length}/{practiceStrokes.length} nét
                        </span>
                      ) : (
                        <span>
                          Nét{' '}
                          <strong className="text-teal-700 font-black">
                            {Math.min(currentStrokeIdx + 1, practiceStrokes.length || 1)}
                          </strong>{' '}
                          / {practiceStrokes.length || '?'}
                        </span>
                      )}
                    </div>
                    <div className="text-slate-500 font-medium">
                      {strokeScores.length > 0 ? (
                        <>
                          Điểm TB:{' '}
                          <strong className="text-slate-900 font-mono">{avgScore}%</strong>
                        </>
                      ) : (
                        <span>{practiceSubMode === 'blind' ? 'Viết mù' : 'Theo thứ tự nét'}</span>
                      )}
                    </div>
                  </div>

                  <div
                    className={`min-h-[48px] rounded-xl border px-3 py-2 flex items-center justify-between gap-2 text-xs ${
                      lastEvaluation && !isPracticeFinished
                        ? lastEvaluation.isPass
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                          : 'bg-rose-50 border-rose-200 text-rose-900'
                        : 'bg-slate-50 border-slate-200/80 text-slate-600'
                    }`}
                  >
                    {lastEvaluation && !isPracticeFinished ? (
                      <>
                        <div className="flex items-center gap-2 min-w-0">
                          {lastEvaluation.isPass ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                          ) : (
                            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                          )}
                          <span className="font-semibold leading-snug">
                            {lastEvaluation.feedback}
                          </span>
                        </div>
                        <span className="font-mono font-bold tabular-nums shrink-0 text-[11px]">
                          {lastEvaluation.score}%
                        </span>
                      </>
                    ) : (
                      <div className="leading-snug">
                        {practiceSubMode === 'blind'
                          ? 'Hình mẫu đang ẩn. Kéo nét trong ô ly hoặc bật gợi ý khi cần.'
                          : 'Đặt bút từ chấm #1 và kéo dọc theo bóng mờ để hệ thống chấm điểm từng nét.'}
                      </div>
                    )}
                  </div>

                  {/* Strictness */}
                  <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-xl border border-slate-200/80 text-xs">
                    {(
                      [
                        { id: 'easy', label: 'Dễ' },
                        { id: 'normal', label: 'Chuẩn' },
                        { id: 'strict', label: 'Khắt khe' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setPracticeStrictness(opt.id)}
                        className={`py-1 px-2 rounded-lg font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                          practiceStrictness === opt.id
                            ? 'bg-white text-teal-800 shadow-2xs ring-1 ring-slate-200 font-bold'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>

                  {/* Toggles */}
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => setShowGhostGuide((v) => !v)}
                      className={`px-2.5 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1 cursor-pointer ${
                        showGhostGuide
                          ? 'bg-teal-50 border-teal-300 text-teal-800'
                          : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-700'
                      }`}
                    >
                      <Ghost className="w-3.5 h-3.5" />
                      <span>Bóng mờ</span>
                    </button>
                    <button
                      type="button"
                      disabled={isPracticeFinished || practiceStrokes.length === 0}
                      onClick={() => setShowHintStroke((v) => !v)}
                      className={`px-2.5 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1 cursor-pointer disabled:opacity-45 ${
                        showHintStroke
                          ? 'bg-amber-50 border-amber-300 text-amber-800'
                          : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-700'
                      }`}
                    >
                      <Lightbulb className="w-3.5 h-3.5" />
                      <span>Gợi ý</span>
                    </button>
                    {practiceSubMode === 'guided' && (
                      <button
                        type="button"
                        disabled={isPracticeFinished}
                        onClick={() => setShowStartMarker((v) => !v)}
                        className={`px-2.5 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1 cursor-pointer disabled:opacity-45 ${
                          showStartMarker
                            ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                            : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-700'
                        }`}
                      >
                        <Target className="w-3.5 h-3.5" />
                        <span>Đầu nét</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setShowGrid((v) => !v)}
                      className={`px-2.5 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1 cursor-pointer ${
                        showGrid
                          ? 'bg-slate-100 border-slate-300 text-slate-900'
                          : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-700'
                      }`}
                    >
                      <Grid3X3 className="w-3.5 h-3.5" />
                      <span>Ô ly</span>
                    </button>
                  </div>

                  {/* Flow Buttons */}
                  <div className="flex items-center gap-1.5 pt-1 border-t border-slate-200/70">
                    <button
                      type="button"
                      onClick={undoLastStroke}
                      disabled={completedStrokeIndices.length === 0}
                      className="flex-1 py-1.5 px-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-xl text-xs font-semibold flex items-center justify-center gap-1 cursor-pointer disabled:opacity-40"
                    >
                      <Undo2 className="w-3.5 h-3.5" />
                      <span>Hoàn tác</span>
                    </button>
                    <button
                      type="button"
                      onClick={skipCurrentStroke}
                      disabled={isPracticeFinished || practiceStrokes.length === 0}
                      className="flex-1 py-1.5 px-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-xl text-xs font-semibold flex items-center justify-center gap-1 cursor-pointer disabled:opacity-40"
                    >
                      <SkipForward className="w-3.5 h-3.5" />
                      <span>Bỏ qua</span>
                    </button>
                    <button
                      type="button"
                      onClick={resetPracticeTest}
                      className="flex-1 py-1.5 px-2 bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 rounded-xl text-xs font-bold flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Viết lại</span>
                    </button>
                  </div>
                </>
              ) : (
                <div className="space-y-3">
                  <span className="text-xs font-semibold text-slate-700 block">
                    Màu mực viết tự do
                  </span>
                  <div className="flex items-center gap-2 flex-wrap">
                    {[
                      { color: '#0f766e', label: 'Xanh ngọc' },
                      { color: '#2563eb', label: 'Xanh dương' },
                      { color: '#dc2626', label: 'Đỏ chu sa' },
                      { color: '#16a34a', label: 'Xanh lá' },
                      { color: '#0f172a', label: 'Đen mực tàu' },
                    ].map(({ color, label }) => (
                      <button
                        key={color}
                        type="button"
                        onClick={() => setPenColor(color)}
                        style={{ backgroundColor: color }}
                        className={`w-7 h-7 rounded-full border-2 cursor-pointer transition-transform ${
                          penColor === color
                            ? 'scale-110 border-white ring-2 ring-teal-600'
                            : 'border-transparent hover:scale-105'
                        }`}
                        title={label}
                        aria-label={label}
                      />
                    ))}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setShowGhostGuide((v) => !v)}
                      className={`px-3 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
                        showGhostGuide
                          ? 'bg-teal-50 border-teal-300 text-teal-800'
                          : 'bg-white border-slate-200 text-slate-700'
                      }`}
                    >
                      <Ghost className="w-3.5 h-3.5" />
                      <span>Bóng mờ</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowGrid((v) => !v)}
                      className={`px-3 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
                        showGrid
                          ? 'bg-slate-100 border-slate-300 text-slate-900'
                          : 'bg-white border-slate-200 text-slate-700'
                      }`}
                    >
                      <Grid3X3 className="w-3.5 h-3.5" />
                      <span>Ô ly</span>
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={clearCanvas}
                    className="w-full py-2 px-3 rounded-xl border border-slate-200 bg-white hover:bg-rose-50 hover:border-rose-200 hover:text-rose-700 text-slate-700 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Xóa bảng viết</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
