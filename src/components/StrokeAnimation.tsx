import React, { useState, useEffect, useRef } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  SkipBack,
  SkipForward,
  Grid,
  Hash,
  Volume2,
  Repeat,
  Palette,
  Check,
  X,
  RefreshCw,
} from 'lucide-react';
import { speakJapanese } from '../utils/speech';
import { KanjiGridOverlay } from './KanjiGridOverlay';
import { fetchKanjiSvg, saveKanjiSvgToCache } from '../utils/kanji';
import { useTheme } from '../context/ThemeContext';
import { useLocale } from '../context/LocaleContext';

export const DEFAULT_STROKE_SPEED_KEY = 'kanji_setting_default_stroke_speed';
export const STROKE_SPEED_OPTIONS = [0.5, 0.75, 1.0, 1.5, 2.0] as const;

export function getSavedDefaultStrokeSpeed(): number {
  try {
    const raw = localStorage.getItem(DEFAULT_STROKE_SPEED_KEY);
    if (raw !== null) {
      const parsed = parseFloat(raw);
      if (STROKE_SPEED_OPTIONS.includes(parsed as (typeof STROKE_SPEED_OPTIONS)[number])) {
        return parsed;
      }
    }
  } catch {}
  return 1.0;
}

// Mazii-style multi-color palette for stroke order visualization
export const MAZII_STROKE_COLORS = [
  '#2563eb', // Stroke 1: Royal Blue
  '#ef4444', // Stroke 2: Vivid Red
  '#0f172a', // Stroke 3: Deep Slate / Black
  '#16a34a', // Stroke 4: Emerald Green
  '#d97706', // Stroke 5: Warm Amber / Orange
  '#9333ea', // Stroke 6: Rich Purple
  '#0891b2', // Stroke 7: Cyan / Teal
  '#db2777', // Stroke 8: Magenta / Pink
  '#4f46e5', // Stroke 9: Indigo
  '#ca8a04', // Stroke 10: Golden Yellow
];

const DARK_INK_COLORS = new Set([
  '#0f172a',
  '#1e293b',
  '#111827',
  '#171717',
  '#000000',
  '#000',
]);

/**
 * Automatically lifts dark ink strokes (#0f172a / #1e293b / black) to crisp
 * light ink on dark surfaces without modifying saved user preferences.
 */
export function adaptStrokeColorForTheme(color: string, isDark: boolean): string {
  if (!isDark) return color;
  const normalized = (color || '').trim().toLowerCase();
  if (DARK_INK_COLORS.has(normalized)) {
    return '#e2e8f0';
  }
  return color;
}

interface StrokeItem {
  id: string;
  d: string;
  index: number;
}

interface StrokeNumber {
  text: string;
  transform: string;
}

interface StrokeAnimationProps {
  svgUrl: string;
  kanji: string;
  hex?: string;
  size?: number;
  showGrid?: boolean;
  onToggleGrid?: (show: boolean) => void;
  isTabActive?: boolean;
}

export const StrokeAnimation: React.FC<StrokeAnimationProps> = ({
  svgUrl,
  kanji,
  hex,
  size = 320,
  showGrid: showGridProp,
  onToggleGrid,
  isTabActive = true,
}) => {
  const { isDark } = useTheme();
  const { isEn } = useLocale();
  const [strokes, setStrokes] = useState<StrokeItem[]>([]);
  const [strokeNumbers, setStrokeNumbers] = useState<StrokeNumber[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [retryNonce, setRetryNonce] = useState<number>(0);

  // Stroke color configuration (Mazii multi-color vs Single color mode, saved to localStorage)
  const [colorMode, setColorMode] = useState<'multi' | 'single'>(() => {
    try {
      return (localStorage.getItem('kanji_stroke_color_mode') as 'multi' | 'single') || 'multi';
    } catch {
      return 'multi';
    }
  });

  const [singleColor, setSingleColor] = useState<string>(() => {
    try {
      return localStorage.getItem('kanji_stroke_single_color') || '#dc2626';
    } catch {
      return '#dc2626';
    }
  });

  const [showColorConfig, setShowColorConfig] = useState<boolean>(false);

  // Playback state
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [isLooping, setIsLooping] = useState<boolean>(false); // Mặc định TẮT chế độ tự động vẽ lặp lại liên tục (Vẽ 1 lần)
  const [currentStrokeIdx, setCurrentStrokeIdx] = useState<number>(0);
  const [currentProgress, setCurrentProgress] = useState<number>(0); // 0 to 1 for current stroke
  const [speed, setSpeed] = useState<number>(() => getSavedDefaultStrokeSpeed());
  const [showNumbers, setShowNumbers] = useState<boolean>(true);
  const [internalShowGrid, setInternalShowGrid] = useState<boolean>(true);
  const strokeIdxRef = useRef<number>(0);
  const progressRef = useRef<number>(0);
  const isHoldingRef = useRef<boolean>(false);
  const loopTimerRef = useRef<NodeJS.Timeout | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number | null>(null);

  const clearLoopTimer = () => {
    if (loopTimerRef.current) {
      clearTimeout(loopTimerRef.current);
      loopTimerRef.current = null;
    }
  };

  const showGrid = showGridProp !== undefined ? showGridProp : internalShowGrid;
  const handleToggleGrid = () => {
    if (onToggleGrid) {
      onToggleGrid(!showGrid);
    } else {
      setInternalShowGrid(!internalShowGrid);
    }
  };

  const pathRefs = useRef<(SVGPathElement | null)[]>([]);
  const [pathLengths, setPathLengths] = useState<number[]>([]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      clearLoopTimer();
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, []);

  // Sync speed immediately when updated from SettingsModal (even while modal is open)
  useEffect(() => {
    const handleSpeedSync = (event: Event) => {
      const custom = event as CustomEvent<{ speed?: number }>;
      if (custom.detail && typeof custom.detail.speed === 'number') {
        setSpeed(custom.detail.speed);
        return;
      }
      setSpeed(getSavedDefaultStrokeSpeed());
    };
    window.addEventListener('kanji-stroke-speed-change', handleSpeedSync);
    window.addEventListener('storage', handleSpeedSync);
    return () => {
      window.removeEventListener('kanji-stroke-speed-change', handleSpeedSync);
      window.removeEventListener('storage', handleSpeedSync);
    };
  }, []);

  // Parse SVG (runs only when svgUrl changes or user clicks Retry)
  useEffect(() => {
    let isCancelled = false;
    clearLoopTimer();
    isHoldingRef.current = false;
    strokeIdxRef.current = 0;
    progressRef.current = 0;
    lastTimeRef.current = null;
    setSpeed(getSavedDefaultStrokeSpeed());
    setLoading(true);
    setError(null);
    setCurrentStrokeIdx(0);
    setCurrentProgress(0);
    setIsPlaying(true);

    const resolvedHex =
      hex ||
      (kanji ? (kanji.codePointAt(0) ?? kanji.charCodeAt(0)).toString(16).toLowerCase().padStart(5, '0') : undefined);

    async function fetchSvg() {
      try {
        const text = await fetchKanjiSvg(svgUrl, resolvedHex);
        if (isCancelled) return;
        saveKanjiSvgToCache(svgUrl, text);

        const parser = new DOMParser();
        const doc = parser.parseFromString(text, 'image/svg+xml');

        // Lấy tất cả các nét vẽ path trong cụm StrokePaths
        const pathElements = Array.from(doc.querySelectorAll('path[d]'));
        if (pathElements.length === 0) {
          throw new Error('Không tìm thấy dữ liệu đường nét trong file SVG.');
        }

        const parsedStrokes: StrokeItem[] = pathElements.map((el, i) => ({
          id: el.getAttribute('id') || `stroke-${i}`,
          d: el.getAttribute('d') || '',
          index: i,
        }));

        // Lấy các số thứ tự nét
        const textElements = Array.from(doc.querySelectorAll('g[id*="StrokeNumbers"] text'));
        const parsedNumbers: StrokeNumber[] = textElements.map((el) => ({
          text: el.textContent || '',
          transform: el.getAttribute('transform') || '',
        }));

        setStrokes(parsedStrokes);
        setStrokeNumbers(parsedNumbers);
        setPathLengths(new Array(parsedStrokes.length).fill(150)); // default fallback
        setLoading(false);
      } catch (err: any) {
        if (!isCancelled) {
          setError(err?.message || 'Không thể tải nét vẽ');
          setLoading(false);
        }
      }
    }

    fetchSvg();

    return () => {
      isCancelled = true;
      clearLoopTimer();
    };
  }, [svgUrl, hex, kanji, retryNonce]);

  // Đo chiều dài thực tế của từng nét sau khi render
  useEffect(() => {
    if (strokes.length > 0 && pathRefs.current.length === strokes.length) {
      const lengths = pathRefs.current.map((path) => {
        if (path) {
          try {
            return path.getTotalLength();
          } catch {
            return 150;
          }
        }
        return 150;
      });
      setPathLengths(lengths);
    }
  }, [strokes]);

  // RequestAnimationFrame animation loop with continuous auto-repeat and tab-switch preservation
  useEffect(() => {
    if (!isPlaying || !isTabActive || strokes.length === 0) {
      if (animFrameRef.current) {
        cancelAnimationFrame(animFrameRef.current);
        animFrameRef.current = null;
      }
      if (!isTabActive) {
        clearLoopTimer();
      }
      lastTimeRef.current = null;
      return;
    }

    const durationPerStroke = 550 / speed; // ms cho mỗi nét tùy speed

    const animate = (timestamp: number) => {
      if (!lastTimeRef.current) {
        lastTimeRef.current = timestamp;
      }
      const deltaTime = timestamp - lastTimeRef.current;
      lastTimeRef.current = timestamp;

      // Nếu đang trong thời gian giữ chữ hoàn chỉnh trước khi tự động lặp lại từ đầu
      if (isHoldingRef.current) {
        animFrameRef.current = requestAnimationFrame(animate);
        return;
      }

      const totalStrokes = strokes.length;
      if (totalStrokes === 0) return;

      const currentP = progressRef.current;
      const nextProgress = currentP + deltaTime / durationPerStroke;

      if (nextProgress >= 1) {
        const currentIdx = strokeIdxRef.current;
        if (currentIdx + 1 >= totalStrokes) {
          // Hoàn thành toàn bộ nét của chữ Kanji!
          // Giữ nét cuối cùng ở trạng thái hoàn chỉnh 100% để hiển thị trọn vẹn cả chữ
          progressRef.current = 1;
          setCurrentProgress(1);
          isHoldingRef.current = true;

          if (isLooping) {
            clearLoopTimer();
            // Dừng 900ms cho người dùng quan sát toàn bộ chữ Kanji hoàn chỉnh, sau đó tự động bắt đầu lại từ nét đầu tiên (nét 0)
            loopTimerRef.current = setTimeout(() => {
              clearLoopTimer();
              isHoldingRef.current = false;
              strokeIdxRef.current = 0;
              progressRef.current = 0;
              lastTimeRef.current = null;
              setCurrentStrokeIdx(0);
              setCurrentProgress(0);
            }, 900 / speed);
          } else {
            setIsPlaying(false);
            isHoldingRef.current = false;
          }
        } else {
          // Chuyển sang nét kế tiếp
          const nextIdx = currentIdx + 1;
          strokeIdxRef.current = nextIdx;
          progressRef.current = 0;
          setCurrentStrokeIdx(nextIdx);
          setCurrentProgress(0);
        }
      } else {
        progressRef.current = nextProgress;
        setCurrentProgress(nextProgress);
      }

      animFrameRef.current = requestAnimationFrame(animate);
    };

    animFrameRef.current = requestAnimationFrame(animate);

    return () => {
      if (animFrameRef.current) {
        cancelAnimationFrame(animFrameRef.current);
        animFrameRef.current = null;
      }
    };
  }, [isPlaying, isTabActive, strokes.length, speed, isLooping]);

  const handlePlayPause = () => {
    if (!isPlaying && strokeIdxRef.current >= strokes.length - 1 && progressRef.current >= 1) {
      // Replay từ đầu nếu đã kết thúc toàn bộ chữ
      clearLoopTimer();
      isHoldingRef.current = false;
      strokeIdxRef.current = 0;
      progressRef.current = 0;
      lastTimeRef.current = null;
      setCurrentStrokeIdx(0);
      setCurrentProgress(0);
      setIsPlaying(true);
      return;
    }

    if (isPlaying) {
      clearLoopTimer();
      setIsPlaying(false);
    } else {
      lastTimeRef.current = null;
      setIsPlaying(true);
    }
  };

  const handleReplay = () => {
    clearLoopTimer();
    isHoldingRef.current = false;
    strokeIdxRef.current = 0;
    progressRef.current = 0;
    lastTimeRef.current = null;
    setCurrentStrokeIdx(0);
    setCurrentProgress(0);
    setIsPlaying(true);
  };

  const handlePrevStroke = () => {
    clearLoopTimer();
    isHoldingRef.current = false;
    setIsPlaying(false);
    const prev = Math.max(0, strokeIdxRef.current - 1);
    strokeIdxRef.current = prev;
    progressRef.current = 0;
    lastTimeRef.current = null;
    setCurrentStrokeIdx(prev);
    setCurrentProgress(0);
  };

  const handleNextStroke = () => {
    clearLoopTimer();
    isHoldingRef.current = false;
    setIsPlaying(false);
    const next = Math.min(strokes.length - 1, strokeIdxRef.current + 1);
    strokeIdxRef.current = next;
    progressRef.current = 0;
    lastTimeRef.current = null;
    setCurrentStrokeIdx(next);
    setCurrentProgress(0);
  };

  const handleToggleLoop = () => {
    setIsLooping((prev) => {
      const next = !prev;
      if (!next && isHoldingRef.current) {
        clearLoopTimer();
        isHoldingRef.current = false;
        setIsPlaying(false);
      }
      return next;
    });
  };

  const handleSpeedChange = () => {
    const speeds = [...STROKE_SPEED_OPTIONS];
    const currentIdx = speeds.indexOf(speed as (typeof STROKE_SPEED_OPTIONS)[number]);
    const nextIdx = currentIdx === -1 ? 0 : (currentIdx + 1) % speeds.length;
    setSpeed(speeds[nextIdx]);
  };

  const handleRetryLoad = () => {
    setError(null);
    setLoading(true);
    setRetryNonce((prev) => prev + 1);
  };

  // Helper to get stroke color based on mode (Mazii multi-color vs single color, theme-adapted)
  const getStrokeColor = (index: number, isCurrent = false) => {
    if (colorMode === 'multi') {
      return adaptStrokeColorForTheme(
        MAZII_STROKE_COLORS[index % MAZII_STROKE_COLORS.length],
        isDark
      );
    }
    const base = isCurrent ? singleColor : '#1e293b';
    return adaptStrokeColorForTheme(base, isDark);
  };

  if (loading) {
    return (
      <div
        style={{ maxWidth: size, maxHeight: size }}
        className="w-full aspect-square flex flex-col items-center justify-center bg-slate-50 dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700/80 mx-auto"
      >
        <div className="w-8 h-8 border-3 border-teal-700 border-t-transparent rounded-full animate-spin"></div>
        <span className="text-xs text-slate-500 dark:text-slate-400 mt-3 font-medium">
          {isEn ? 'Loading stroke animation...' : 'Đang tải hoạt ảnh nét...'}
        </span>
      </div>
    );
  }

  if (error || strokes.length === 0) {
    return (
      <div
        style={{ maxWidth: size, maxHeight: size }}
        className="w-full aspect-square flex flex-col items-center justify-center gap-3 bg-rose-50/50 dark:bg-rose-950/45 rounded-2xl border border-rose-200 dark:border-rose-800/70 text-rose-700 dark:text-rose-400 p-5 text-center mx-auto"
      >
        <div className="space-y-1">
          <p className="text-xs font-bold">
            {isEn ? `Could not load strokes for "${kanji}"` : `Chưa tải được hoạt ảnh nét cho chữ “${kanji}”`}
          </p>
          <p className="text-[11px] text-rose-600/85 dark:text-rose-400 leading-relaxed">
            {error || (isEn ? 'Stroke data did not respond. Please retry.' : 'Dữ liệu nét vẽ tạm thời chưa phản hồi. Hãy bấm tải lại.')}
          </p>
        </div>
        <button
          type="button"
          onClick={handleRetryLoad}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white dark:bg-[#131c2e] hover:bg-rose-50 dark:hover:bg-rose-950/50 text-rose-700 dark:text-rose-400 border border-rose-300 dark:border-rose-700/80 shadow-2xs text-xs font-bold transition-all cursor-pointer active:scale-95 min-h-[36px]"
          title={isEn ? 'Reload stroke animation' : 'Tải lại hoạt ảnh nét vẽ'}
          aria-label={isEn ? 'Reload stroke animation' : 'Tải lại hoạt ảnh nét vẽ'}
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>{isEn ? 'Reload animation' : 'Tải lại hoạt ảnh'}</span>
        </button>
      </div>
    );
  }

  const total = strokes.length;
  const currentNum = Math.min(currentStrokeIdx + 1, total);

  return (
    <div className="flex flex-col items-center select-none w-full max-w-sm mx-auto">
      {/* Top Banner Status */}
      <div className="w-full flex items-center justify-between text-xs px-2.5 py-1.5 mb-2 bg-slate-100/80 dark:bg-slate-800 rounded-xl font-medium text-slate-600 dark:text-slate-300">
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full animate-ping" style={{ backgroundColor: getStrokeColor(currentStrokeIdx, true) }} />
          <span>
            {isEn ? 'Stroke ' : 'Nét thứ '}
            <strong className="font-bold" style={{ color: getStrokeColor(currentStrokeIdx, true) }}>{currentNum}</strong> / {total}
          </span>
        </div>
        <button
          onClick={() => speakJapanese(kanji)}
          className="inline-flex items-center gap-1 text-slate-600 dark:text-slate-300 hover:text-teal-800 dark:hover:text-teal-300 font-semibold cursor-pointer px-1.5 py-0.5 rounded hover:bg-white dark:hover:bg-[#131c2e]"
          title={isEn ? 'Listen to Japanese pronunciation' : 'Nghe phát âm chuẩn tiếng Nhật'}
        >
          <Volume2 className="w-3.5 h-3.5 text-teal-600" />
          <span>{isEn ? 'Listen' : 'Phát âm'}</span>
        </button>
      </div>

      {/* SVG Canvas Box */}
      <div
        className="relative w-full aspect-square bg-white dark:bg-[#131c2e] rounded-2xl border-2 border-slate-200 dark:border-slate-700/80 shadow-sm flex items-center justify-center overflow-hidden mx-auto"
        style={{ maxWidth: size, maxHeight: size }}
      >
        {/* Practice Grid */}
        {showGrid && <KanjiGridOverlay />}

        {/* SVG Drawing Canvas */}
        <svg
          viewBox="0 0 109 109"
          className="w-full h-full p-3 sm:p-4 transform"
        >
          {/* 1. Nét phác thảo mờ (Guide outlines) */}
          <g style={{ fill: 'none', stroke: '#f1f5f9', strokeWidth: 3.2, strokeLinecap: 'round', strokeLinejoin: 'round' }}>
            {strokes.map((s, idx) => (
              <path key={`guide-${idx}`} d={s.d} />
            ))}
          </g>

          {/* 2. Các nét đã vẽ xong hoàn toàn (Đa màu Mazii hoặc Đơn màu) */}
          <g style={{ fill: 'none', strokeWidth: 3.2, strokeLinecap: 'round', strokeLinejoin: 'round' }}>
            {strokes.map((s, idx) => {
              if (idx < currentStrokeIdx) {
                return (
                  <path
                    key={`done-${idx}`}
                    d={s.d}
                    style={{ stroke: getStrokeColor(idx, false) }}
                  />
                );
              }
              return null;
            })}
          </g>

          {/* 3. Nét đang vẽ (Animated Stroke) */}
          {strokes[currentStrokeIdx] && (
            <path
              ref={(el) => {
                pathRefs.current[currentStrokeIdx] = el;
              }}
              d={strokes[currentStrokeIdx].d}
              style={{
                fill: 'none',
                stroke: getStrokeColor(currentStrokeIdx, true),
                strokeWidth: 3.8,
                strokeLinecap: 'round',
                strokeLinejoin: 'round',
                strokeDasharray: pathLengths[currentStrokeIdx] || 150,
                strokeDashoffset: (pathLengths[currentStrokeIdx] || 150) * (1 - currentProgress),
                filter: `drop-shadow(0 1px 4px ${getStrokeColor(currentStrokeIdx, true)}80)`,
              }}
            />
          )}

          {/* 4. Số thứ tự các nét (Stroke numbers matching stroke color) */}
          {showNumbers && (
            <g style={{ fontSize: '6.5px', fontWeight: 500 }}>
              {strokeNumbers.map((num, i) => {
                // Chỉ hiện số nét cho các nét đã hoặc đang vẽ
                if (i <= currentStrokeIdx) {
                  const numColor =
                    colorMode === 'multi'
                      ? adaptStrokeColorForTheme(
                          MAZII_STROKE_COLORS[i % MAZII_STROKE_COLORS.length],
                          isDark
                        )
                      : i === currentStrokeIdx
                        ? adaptStrokeColorForTheme(singleColor, isDark)
                        : isDark
                          ? '#94a3b8'
                          : '#94a3b8';

                  return (
                    <text
                      key={`num-${i}`}
                      transform={num.transform}
                      style={{
                        fill: numColor,
                        fontWeight: i === currentStrokeIdx ? 600 : 500,
                        fillOpacity: 0.85,
                        fontSize: '6.5px',
                      }}
                    >
                      {num.text}
                    </text>
                  );
                }
                return null;
              })}
            </g>
          )}
        </svg>

        {/* Step Indicator Pill Bottom Corner */}
        <div className="absolute bottom-3 right-3 bg-white/90 dark:bg-[#131c2e] backdrop-blur-xs px-2.5 py-1 rounded-full border border-slate-200 dark:border-slate-700/80 text-[11px] font-mono font-bold text-slate-700 dark:text-slate-200 shadow-2xs">
          {Math.round(((currentStrokeIdx + currentProgress) / total) * 100)}%
        </div>
      </div>

      {/* Animation Player Controls */}
      <div className="w-full mt-3 bg-slate-100/90 dark:bg-slate-800 rounded-xl p-2.5 border border-slate-200/80 dark:border-slate-700/80 shadow-2xs space-y-2">
        {/* Main playback buttons */}
        <div className="flex items-center justify-center gap-2">
          {/* Replay */}
          <button
            onClick={handleReplay}
            className="p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:text-teal-800 dark:hover:text-teal-300 hover:bg-white dark:hover:bg-[#131c2e] transition-all cursor-pointer"
            title={isEn ? 'Replay from start' : 'Vẽ lại từ đầu'}
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          {/* Prev stroke */}
          <button
            onClick={handlePrevStroke}
            disabled={currentStrokeIdx === 0}
            className="p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:text-teal-800 dark:hover:text-teal-300 hover:bg-white dark:hover:bg-[#131c2e] transition-all disabled:opacity-30 cursor-pointer"
            title={isEn ? 'Previous stroke' : 'Lùi về nét trước'}
          >
            <SkipBack className="w-4 h-4" />
          </button>

          {/* Play/Pause Button */}
          <button
            onClick={handlePlayPause}
            className="p-2.5 px-4 rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-bold transition-all shadow-md shadow-teal-900/20 active:scale-95 cursor-pointer flex items-center gap-1.5"
            title={isPlaying ? (isEn ? 'Pause' : 'Tạm dừng') : (isEn ? 'Play' : 'Chạy tiếp')}
          >
            {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-current" />}
            <span className="text-xs">{isPlaying ? (isEn ? 'Pause' : 'Tạm dừng') : (isEn ? 'Play' : 'Phát nét')}</span>
          </button>

          {/* Next stroke */}
          <button
            onClick={handleNextStroke}
            disabled={currentStrokeIdx >= total - 1}
            className="p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:text-teal-800 dark:hover:text-teal-300 hover:bg-white dark:hover:bg-[#131c2e] transition-all disabled:opacity-30 cursor-pointer"
            title={isEn ? 'Next stroke' : 'Tiến sang nét sau'}
          >
            <SkipForward className="w-4 h-4" />
          </button>

          {/* Speed Toggle */}
          <button
            onClick={handleSpeedChange}
            className="px-2.5 py-1.5 rounded-xl bg-white dark:bg-[#131c2e] text-slate-700 dark:text-slate-200 font-mono text-xs font-bold border border-slate-200 dark:border-slate-700/80 hover:border-teal-300 dark:hover:border-teal-700 hover:text-teal-800 dark:hover:text-teal-300 transition-all cursor-pointer shadow-2xs"
            title={isEn ? 'Change playback speed' : 'Thay đổi tốc độ phát'}
          >
            {speed}x
          </button>
        </div>

        {/* Sub toggles: Grid, Numbers, Continuous Loop & Color Mode Config */}
        <div className="flex items-center justify-between border-t border-slate-200/60 dark:border-slate-700/80 pt-2 px-1 text-xs text-slate-600 dark:text-slate-300 gap-1.5 flex-wrap">
          {/* Loop toggle */}
          <button
            onClick={handleToggleLoop}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer shadow-2xs active:scale-95 ${
              isLooping
                ? 'bg-teal-50 dark:bg-teal-950/60 text-teal-950 dark:text-teal-100 border-2 border-teal-600 ring-2 ring-teal-500/20 shadow-xs'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-300 dark:border-slate-600 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
            title={isEn ? 'Toggle continuous loop' : 'Nhấp để Bật/Tắt chế độ tự động vẽ lặp lại liên tục'}
          >
            <Repeat className={`w-3.5 h-3.5 ${isLooping ? 'text-teal-700 dark:text-teal-400 animate-spin-slow' : 'text-slate-400'}`} />
            <span>{isEn ? 'Loop' : 'Vẽ liên tục'}</span>
            <span
              className={`px-1.5 py-0.2 rounded-full text-[10px] font-black ${
                isLooping ? 'bg-teal-700 text-white shadow-2xs' : 'bg-slate-200 dark:bg-slate-700 text-slate-500 dark:text-slate-400'
              }`}
            >
              {isLooping ? (isEn ? '✓ ON' : '✓ BẬT') : (isEn ? '○ OFF' : '○ TẮT')}
            </span>
          </button>

          {/* Color Mode Configuration Toggle Button */}
          <button
            onClick={() => setShowColorConfig(!showColorConfig)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer shadow-2xs active:scale-95 ${
              showColorConfig || colorMode === 'multi'
                ? 'bg-teal-50 dark:bg-teal-950/60 text-teal-950 dark:text-teal-100 border-2 border-teal-600 ring-2 ring-teal-500/20 shadow-xs'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-300 dark:border-slate-600 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
            title={isEn ? 'Configure stroke color mode' : 'Nhấp để cấu hình chế độ màu nét vẽ (Đa màu kiểu Mazii hoặc Đơn màu)'}
          >
            <Palette className={`w-3.5 h-3.5 ${showColorConfig || colorMode === 'multi' ? 'text-teal-700 dark:text-teal-400' : 'text-slate-400'}`} />
            <span>{isEn ? 'Colors' : 'Màu nét'}</span>
            <span
              className={`px-1.5 py-0.2 rounded-full text-[10px] font-black ${
                showColorConfig || colorMode === 'multi'
                  ? 'bg-teal-700 text-white shadow-2xs'
                  : 'bg-slate-200 dark:bg-slate-700 text-slate-500 dark:text-slate-400'
              }`}
            >
              {colorMode === 'multi' ? (isEn ? 'Multi' : 'Đa màu') : (isEn ? 'Single' : 'Đơn màu')}
            </span>
          </button>

          <div className="flex items-center gap-1.5">
            {/* Grid toggle */}
            <button
              onClick={handleToggleGrid}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer shadow-2xs active:scale-95 ${
                showGrid
                  ? 'bg-teal-50 dark:bg-teal-950/60 text-teal-950 dark:text-teal-100 border-2 border-teal-600 ring-2 ring-teal-500/20'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-300 dark:border-slate-600 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
              title={isEn ? 'Toggle grid overlay' : 'Nhấp để Bật/Tắt đường lưới ô nét đứt'}
            >
              <Grid className={`w-3.5 h-3.5 ${showGrid ? 'text-teal-700 dark:text-teal-400' : 'text-slate-400'}`} />
              <span>{isEn ? 'Grid' : 'Lưới ô'}</span>
              <span
                className={`px-1 py-0.2 rounded text-[9px] font-black ${
                  showGrid ? 'bg-teal-700 text-white' : 'bg-slate-200 dark:bg-slate-700 text-slate-500 dark:text-slate-400'
                }`}
              >
                {showGrid ? '✓' : '○'}
              </span>
            </button>

            {/* Numbers toggle */}
            <button
              onClick={() => setShowNumbers(!showNumbers)}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer shadow-2xs active:scale-95 ${
                showNumbers
                  ? 'bg-teal-50 dark:bg-teal-950/60 text-teal-950 dark:text-teal-100 border-2 border-teal-600 ring-2 ring-teal-500/20'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-300 dark:border-slate-600 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
              title={isEn ? 'Toggle stroke numbers' : 'Nhấp để Bật/Tắt số thứ tự nét 1, 2, 3'}
            >
              <Hash className={`w-3.5 h-3.5 ${showNumbers ? 'text-teal-700 dark:text-teal-400' : 'text-slate-400'}`} />
              <span>{isEn ? 'Numbers' : 'Số nét'}</span>
              <span
                className={`px-1 py-0.2 rounded text-[9px] font-black ${
                  showNumbers ? 'bg-teal-700 text-white' : 'bg-slate-200 dark:bg-slate-700 text-slate-500 dark:text-slate-400'
                }`}
              >
                {showNumbers ? '✓' : '○'}
              </span>
            </button>
          </div>
        </div>

        {/* Color configuration panel dropdown */}
        {showColorConfig && (
          <div className="w-full bg-white dark:bg-[#131c2e] rounded-2xl p-3 border border-slate-200 dark:border-slate-700/80 shadow-sm space-y-2.5 text-xs animate-in fade-in duration-150">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
              <span className="font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                <Palette className="w-3.5 h-3.5 text-teal-600" />
                <span>{isEn ? 'Stroke color mode:' : 'Cấu hình màu sắc nét vẽ Kanji:'}</span>
              </span>
              <button
                onClick={() => setShowColorConfig(false)}
                className="text-slate-400 hover:text-slate-600 p-0.5"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Mode Selector */}
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => {
                  setColorMode('multi');
                  localStorage.setItem('kanji_stroke_color_mode', 'multi');
                  window.dispatchEvent(new Event('storage'));
                }}
                className={`p-2 rounded-xl border text-left flex flex-col gap-1.5 transition-all cursor-pointer ${
                  colorMode === 'multi'
                    ? 'bg-teal-50/80 dark:bg-teal-950/60 border-teal-500 ring-2 ring-teal-500/20 font-bold text-teal-950 dark:text-teal-100'
                    : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700/80 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold">{isEn ? 'Multicolor' : 'Đa màu (Kiểu Mazii)'}</span>
                  {colorMode === 'multi' && <Check className="w-3.5 h-3.5 text-teal-600" />}
                </div>
                <div className="flex items-center gap-1 mt-0.5">
                  {MAZII_STROKE_COLORS.slice(0, 6).map((c) => (
                    <span key={c} className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: c }} />
                  ))}
                </div>
              </button>

              <button
                onClick={() => {
                  setColorMode('single');
                  localStorage.setItem('kanji_stroke_color_mode', 'single');
                  window.dispatchEvent(new Event('storage'));
                }}
                className={`p-2 rounded-xl border text-left flex flex-col gap-1.5 transition-all cursor-pointer ${
                  colorMode === 'single'
                    ? 'bg-teal-50/80 dark:bg-teal-950/60 border-teal-500 ring-2 ring-teal-500/20 font-bold text-teal-950 dark:text-teal-100'
                    : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700/80 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold">{isEn ? 'Monochrome' : 'Đơn màu đồng nhất'}</span>
                  {colorMode === 'single' && <Check className="w-3.5 h-3.5 text-teal-600" />}
                </div>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className="w-3 h-3 rounded-full border border-slate-300 dark:border-slate-600" style={{ backgroundColor: singleColor }} />
                  <span className="text-[10px] text-slate-500 dark:text-slate-400 font-mono">
                    {isEn ? 'Single color' : '1 màu cố định'}
                  </span>
                </div>
              </button>
            </div>

            {/* Single color swatches palette if single color mode is active */}
            {colorMode === 'single' && (
              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-1.5">
                <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  {isEn ? 'Pick a stroke color:' : 'Chọn màu đơn cho nét vẽ:'}
                </span>
                <div className="flex items-center gap-2 flex-wrap">
                  {[
                    { color: '#dc2626', label: isEn ? 'Red' : 'Đỏ chu sa' },
                    { color: '#0f766e', label: isEn ? 'Teal' : 'Xanh ngọc' },
                    { color: '#2563eb', label: isEn ? 'Blue' : 'Xanh dương' },
                    { color: '#16a34a', label: isEn ? 'Green' : 'Xanh lá' },
                    { color: '#9333ea', label: isEn ? 'Purple' : 'Tím' },
                    { color: '#0f172a', label: isEn ? 'Ink Black' : 'Đen truyền thống' },
                  ].map(({ color, label }) => (
                    <button
                      key={color}
                      onClick={() => {
                        setSingleColor(color);
                        localStorage.setItem('kanji_stroke_single_color', color);
                        window.dispatchEvent(new Event('storage'));
                      }}
                      style={{ backgroundColor: color }}
                      className={`w-6 h-6 rounded-full border-2 transition-transform cursor-pointer ${
                        singleColor === color ? 'scale-115 border-white ring-2 ring-teal-600' : 'border-transparent'
                      }`}
                      title={label}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
