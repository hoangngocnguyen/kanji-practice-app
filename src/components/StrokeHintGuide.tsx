import React, { useEffect, useRef, useState } from 'react';
import { Point } from '../utils/strokeMatcher';

interface StrokeHintGuideProps {
  /** KanjiVG SVG path data string in 0..109 viewBox coordinates. */
  d: string;
  /** Stroke start point in 0..109 coordinates (falls back to path start if omitted). */
  startPoint?: Point;
  /** 1-based stroke number label (optional). */
  strokeNumber?: number;
  /** Dark theme flag for accessible contrast. */
  isDark?: boolean;
  /** Whether to show the #N label next to the start dot (default true). */
  showLabel?: boolean;
  /** Duration of one directional sweep in milliseconds. */
  sweepDurationMs?: number;
}

/**
 * Animated SVG directional hint for the active Kanji stroke inside a 0..109 viewBox.
 * Renders:
 *  - Faint full stroke silhouette (visible even in Blind mode)
 *  - Continuously flowing dashed line moving from start → end
 *  - Moving comet tracer + directional arrowhead along the true path tangent
 *  - Pulsing start-point ring showing exactly where to place the pen
 * Respects prefers-reduced-motion cleanly.
 */
export const StrokeHintGuide: React.FC<StrokeHintGuideProps> = ({
  d,
  startPoint,
  strokeNumber,
  isDark = false,
  showLabel = true,
  sweepDurationMs = 1150,
}) => {
  const pathRef = useRef<SVGPathElement | null>(null);
  const arrowGroupRef = useRef<SVGGElement | null>(null);
  const trailRef = useRef<SVGPathElement | null>(null);
  const [resolvedStart, setResolvedStart] = useState<Point>(startPoint || { x: 54.5, y: 54.5 });
  const [staticArrow, setStaticArrow] = useState<{ x: number; y: number; angle: number } | null>(
    null
  );

  useEffect(() => {
    if (startPoint) {
      setResolvedStart(startPoint);
    }
  }, [startPoint]);

  useEffect(() => {
    const pathEl = pathRef.current;
    if (!pathEl || !d) return;

    let totalLen = 0;
    try {
      totalLen = pathEl.getTotalLength();
    } catch {
      return;
    }
    if (totalLen <= 0.5) return;

    const ptAt = (dist: number) => pathEl.getPointAtLength(Math.max(0, Math.min(totalLen, dist)));

    const first = ptAt(0);
    setResolvedStart((prev) =>
      startPoint ? startPoint : Math.abs(prev.x - first.x) + Math.abs(prev.y - first.y) > 0.1 ? { x: first.x, y: first.y } : prev
    );

    const computePose = (dist: number) => {
      const lookDelta = Math.max(0.8, Math.min(3.5, totalLen * 0.08));
      const p0 = ptAt(Math.max(0, dist - lookDelta * 0.5));
      const p1 = ptAt(Math.min(totalLen, dist + lookDelta * 0.5));
      const p = ptAt(dist);
      const angle = (Math.atan2(p1.y - p0.y, p1.x - p0.x) * 180) / Math.PI;
      return { x: p.x, y: p.y, angle };
    };

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (reducedMotion) {
      setStaticArrow(computePose(totalLen * 0.65));
      if (trailRef.current) {
        trailRef.current.style.strokeDasharray = `${totalLen} ${totalLen}`;
        trailRef.current.style.strokeDashoffset = '0';
        trailRef.current.style.opacity = '0.8';
      }
      return;
    }

    setStaticArrow(null);

    if (trailRef.current) {
      trailRef.current.style.strokeDasharray = `${totalLen} ${totalLen}`;
      trailRef.current.style.strokeDashoffset = `${totalLen}`;
    }

    // Brief hold at end of stroke before looping so the direction sinks in effortlessly
    const holdEndMs = 360;
    const cycleMs = sweepDurationMs + holdEndMs;
    const startTs = performance.now();
    let rafId = 0;

    const tick = (ts: number) => {
      const elapsed = (ts - startTs) % cycleMs;
      const rawT = Math.min(1, elapsed / sweepDurationMs);
      // Smooth cubic ease-in-out for natural brush cadence
      const eased =
        rawT < 0.5
          ? 2 * rawT * rawT
          : 1 - Math.pow(-2 * rawT + 2, 2) / 2;

      const fade =
        elapsed <= sweepDurationMs
          ? Math.min(1, rawT / 0.1)
          : Math.max(0, 1 - (elapsed - sweepDurationMs) / holdEndMs);

      const dist = eased * totalLen;
      const pose = computePose(dist);

      if (trailRef.current) {
        trailRef.current.style.strokeDashoffset = String(totalLen * (1 - eased));
        trailRef.current.style.opacity = String((0.88 * fade).toFixed(2));
      }

      if (arrowGroupRef.current) {
        arrowGroupRef.current.setAttribute(
          'transform',
          `translate(${pose.x.toFixed(2)}, ${pose.y.toFixed(2)}) rotate(${pose.angle.toFixed(1)})`
        );
        arrowGroupRef.current.style.opacity = String(fade.toFixed(2));
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
    };
  }, [d, startPoint, sweepDurationMs]);

  const accentStroke = isDark ? '#2dd4bf' : '#0d9488';
  const accentTip = isDark ? '#5eead4' : '#0f766e';
  const accentBg = isDark ? '#0f172a' : '#ffffff';
  const labelFill = isDark ? '#5eead4' : '#0f766e';

  const labelX = resolvedStart.x > 82 ? resolvedStart.x - 10 : resolvedStart.x + 5.2;
  const labelY = resolvedStart.y < 14 ? resolvedStart.y + 8.5 : resolvedStart.y - 3.6;

  return (
    <g pointerEvents="none" className="select-none">
      {/* Measurement & subtle base silhouette so the stroke shape reads clearly in Blind mode */}
      <path
        ref={pathRef}
        d={d}
        fill="none"
        stroke={accentStroke}
        strokeOpacity={isDark ? 0.2 : 0.18}
        strokeWidth={5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Flowing dashed directional line moving start → end */}
      <path
        d={d}
        fill="none"
        stroke={accentStroke}
        strokeOpacity={isDark ? 0.65 : 0.6}
        strokeWidth={3.2}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray="3.8 3.2"
        className="lk-hint-dash-flow"
      />

      {/* Progressive ink sweep tracing along the true stroke direction */}
      <path
        ref={trailRef}
        d={d}
        fill="none"
        stroke={accentTip}
        strokeWidth={2.6}
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Pulsing start ring + crisp pen-down dot */}
      <circle
        cx={resolvedStart.x}
        cy={resolvedStart.y}
        r={3.2}
        fill="none"
        stroke={accentStroke}
        strokeWidth={1.3}
        className="lk-hint-start-pulse"
        style={{ transformOrigin: `${resolvedStart.x}px ${resolvedStart.y}px` }}
      />
      <circle
        cx={resolvedStart.x}
        cy={resolvedStart.y}
        r={3}
        fill={accentTip}
        stroke={accentBg}
        strokeWidth={0.9}
      />

      {/* Animated directional arrowhead riding along the stroke tangent */}
      <g
        ref={arrowGroupRef}
        transform={
          staticArrow
            ? `translate(${staticArrow.x.toFixed(2)}, ${staticArrow.y.toFixed(2)}) rotate(${staticArrow.angle.toFixed(1)})`
            : `translate(${resolvedStart.x.toFixed(2)}, ${resolvedStart.y.toFixed(2)})`
        }
        style={{ opacity: staticArrow ? 1 : 0 }}
      >
        <circle r={4.2} fill={accentBg} fillOpacity={0.92} stroke={accentTip} strokeWidth={0.85} />
        <path
          d="M -2.1 -2.3 L 2.2 0 L -2.1 2.3 L -1 0 Z"
          fill={accentTip}
        />
      </g>

      {/* Stroke number badge */}
      {showLabel && typeof strokeNumber === 'number' && (
        <text
          x={Math.max(4, Math.min(96, labelX))}
          y={Math.max(8, Math.min(104, labelY))}
          fontSize="5.4"
          fontWeight="800"
          fill={labelFill}
        >
          #{strokeNumber}
        </text>
      )}
    </g>
  );
};
