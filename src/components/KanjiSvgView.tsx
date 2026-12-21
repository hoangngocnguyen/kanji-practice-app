import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { MAZII_STROKE_COLORS, adaptStrokeColorForTheme } from './StrokeAnimation';
import { fetchKanjiSvg, sanitizeSvgDocument } from '../utils/kanji';
import { useTheme } from '../context/ThemeContext';

interface KanjiSvgViewProps {
  svgUrl: string;
  kanji?: string;
  className?: string;
  style?: React.CSSProperties;
  onClick?: () => void;
  title?: string;
  monochrome?: boolean;
  animate?: boolean;
  loopMode?: 'off' | 'once' | 'infinite';
  animKey?: number;
}

function getPathLength(d: string): number {
  if (!d) return 250;
  try {
    const svgNS = 'http://www.w3.org/2000/svg';
    const path = document.createElementNS(svgNS, 'path');
    path.setAttribute('d', d);
    return Math.ceil(path.getTotalLength() || 250);
  } catch {
    return 250;
  }
}

export const KanjiSvgView: React.FC<KanjiSvgViewProps> = ({
  svgUrl,
  kanji,
  className = 'w-full h-full object-contain',
  style,
  onClick,
  title,
  monochrome = false,
  animate = false,
  loopMode,
  animKey = 0,
}) => {
  const { t } = useTranslation('tools');
  const { isDark } = useTheme();
  const [coloredSvgText, setColoredSvgText] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(true);
  const [hasError, setHasError] = useState<boolean>(false);

  const hex = kanji ? kanji.codePointAt(0)?.toString(16).toLowerCase().padStart(5, '0') : undefined;

  const activeMode: 'off' | 'once' | 'infinite' = loopMode ?? (animate ? 'once' : 'off');

  const [colorMode, setColorMode] = useState<'multi' | 'single'>(() => {
    try {
      return (localStorage.getItem('kanji_stroke_color_mode') as 'multi' | 'single') || 'multi';
    } catch {
      return 'multi';
    }
  });

  const [singleColor, setSingleColor] = useState<string>(() => {
    try {
      return localStorage.getItem('kanji_stroke_single_color') || '#0f172a';
    } catch {
      return '#0f172a';
    }
  });

  // Listen for global storage changes when settings update
  useEffect(() => {
    const handleStorageChange = () => {
      try {
        const mode = (localStorage.getItem('kanji_stroke_color_mode') as 'multi' | 'single') || 'multi';
        const color = localStorage.getItem('kanji_stroke_single_color') || '#0f172a';
        setColorMode(mode);
        setSingleColor(color);
      } catch {}
    };

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  const colorizeRawSvg = (rawSvg: string): string => {
    try {
      const parser = new DOMParser();
      const doc = parser.parseFromString(rawSvg, 'image/svg+xml');
      const sanitizedSvgRoot = sanitizeSvgDocument(doc);
      if (!sanitizedSvgRoot) return '';
      const paths = Array.from(doc.querySelectorAll('path[d]'));
      const numPaths = paths.length;

      const uniqueId = `ksvg_${Math.random().toString(36).substring(2, 8)}_${animKey}`;

      const strokeDuration = 0.45; // seconds per stroke
      const totalDrawDuration = Math.max(1.2, numPaths * strokeDuration);
      const isInfinite = activeMode === 'infinite';
      const isOnce = activeMode === 'once';
      const isAnimating = (isOnce || isInfinite) && !monochrome;

      // Pause 1.2s at end before restarting in infinite mode
      const cycleDuration = isInfinite ? totalDrawDuration + 1.2 : totalDrawDuration;

      let keyframesCss = '';

      paths.forEach((path, idx) => {
        const baseColor = monochrome
          ? isDark
            ? '#64748b'
            : '#94a3b8'
          : colorMode === 'multi'
            ? MAZII_STROKE_COLORS[idx % MAZII_STROKE_COLORS.length]
            : singleColor;
        const strokeColor = monochrome ? baseColor : adaptStrokeColorForTheme(baseColor, isDark);

        path.setAttribute('stroke', strokeColor);

        if (isAnimating) {
          const dAttr = path.getAttribute('d') || '';
          const len = getPathLength(dAttr);

          const tStart = idx * strokeDuration;
          const tEnd = (idx + 1) * strokeDuration;

          const pStart = ((tStart / cycleDuration) * 100).toFixed(1);
          const pEnd = Math.min(100, (tEnd / cycleDuration) * 100).toFixed(1);

          const animName = `${uniqueId}_s${idx}`;
          const fillOption = isInfinite ? 'infinite' : 'forwards';

          keyframesCss += `
@keyframes ${animName} {
  0%, ${pStart}% { stroke-dashoffset: ${len}; }
  ${pEnd}%, 100% { stroke-dashoffset: 0; }
}
`;

          path.setAttribute(
            'style',
            `stroke: ${strokeColor} !important; stroke-width: 3.2px !important; stroke-linecap: round; stroke-linejoin: round; fill: none; stroke-dasharray: ${len}; stroke-dashoffset: ${len}; animation: ${animName} ${cycleDuration}s cubic-bezier(0.4, 0, 0.2, 1) ${fillOption};`
          );
        } else {
          path.setAttribute(
            'style',
            `stroke: ${strokeColor} !important; stroke-width: 3.2px !important; stroke-linecap: round; stroke-linejoin: round; fill: none;`
          );
        }
      });

      const numberGroup = doc.querySelector('g[id*="StrokeNumbers"]');
      if (numberGroup) {
        if (monochrome) {
          numberGroup.setAttribute('style', 'display: none;');
        } else {
          numberGroup.setAttribute('style', 'display: block;');
          const textElements = Array.from(numberGroup.querySelectorAll('text'));
          textElements.forEach((textEl, idx) => {
            const numColor =
              colorMode === 'multi'
                ? adaptStrokeColorForTheme(
                    MAZII_STROKE_COLORS[idx % MAZII_STROKE_COLORS.length],
                    isDark
                  )
                : isDark
                  ? '#94a3b8'
                  : '#475569';

            textEl.setAttribute('fill', numColor);

            if (isAnimating) {
              const tStart = idx * strokeDuration;

              const pStart = ((tStart / cycleDuration) * 100).toFixed(1);
              const pShow = Math.min(100, (tStart / cycleDuration) * 100 + 1.5).toFixed(1);

              const numAnimName = `${uniqueId}_n${idx}`;
              const fillOption = isInfinite ? 'infinite' : 'forwards';

              keyframesCss += `
@keyframes ${numAnimName} {
  0%, ${pStart}% { opacity: 0; }
  ${pShow}%, 100% { opacity: 1; }
}
`;

              textEl.setAttribute(
                'style',
                `fill: ${numColor} !important; font-size: 6.5px !important; font-weight: 500 !important; font-family: system-ui, -apple-system, sans-serif !important; fill-opacity: 0.82 !important; animation: ${numAnimName} ${cycleDuration}s ease-in-out ${fillOption};`
              );
            } else {
              textEl.setAttribute(
                'style',
                `fill: ${numColor} !important; font-size: 6.5px !important; font-weight: 500 !important; font-family: system-ui, -apple-system, sans-serif !important; fill-opacity: 0.82 !important;`
              );
            }
          });
        }
      }

      const svgEl = doc.querySelector('svg');
      if (svgEl) {
        svgEl.setAttribute('width', '100%');
        svgEl.setAttribute('height', '100%');
        svgEl.setAttribute('style', 'width: 100%; height: 100%; display: block;');

        if (keyframesCss) {
          const styleEl = doc.createElementNS('http://www.w3.org/2000/svg', 'style');
          styleEl.textContent = keyframesCss;
          svgEl.prepend(styleEl);
        }
      }

      const serializer = new XMLSerializer();
      return serializer.serializeToString(doc);
    } catch {
      return '';
    }
  };

  useEffect(() => {
    let isCancelled = false;

    async function loadAndColorizeSvg() {
      if (!svgUrl) return;

      try {
        setHasError(false);
        const rawSvg = await fetchKanjiSvg(svgUrl, hex);

        if (isCancelled) return;

        const output = colorizeRawSvg(rawSvg);
        if (output) {
          setColoredSvgText(output);
          setLoading(false);
        } else {
          setHasError(true);
          setLoading(false);
        }
      } catch {
        if (!isCancelled) {
          setHasError(true);
          setLoading(false);
        }
      }
    }

    loadAndColorizeSvg();

    // Listen for cache updates (e.g. when user clicks 'Chi tiết' or modal preloads)
    const handleSvgCached = (e: Event) => {
      const customEvent = e as CustomEvent<{ key: string; rawSvg: string }>;
      if (
        customEvent.detail &&
        (customEvent.detail.key === svgUrl ||
          (hex && customEvent.detail.key.includes(hex)) ||
          (kanji && customEvent.detail.key.includes(kanji)))
      ) {
        const output = colorizeRawSvg(customEvent.detail.rawSvg);
        if (output && !isCancelled) {
          setColoredSvgText(output);
          setLoading(false);
          setHasError(false);
        }
      }
    };

    window.addEventListener('kanji-svg-cached', handleSvgCached);

    return () => {
      isCancelled = true;
      window.removeEventListener('kanji-svg-cached', handleSvgCached);
    };
  }, [svgUrl, colorMode, singleColor, hex, monochrome, animate, activeMode, animKey, isDark]);

  if (loading) {
    return (
      <div className={`flex items-center justify-center bg-slate-50/50 dark:bg-slate-900 rounded-xl ${className}`}>
        <div className="w-5 h-5 border-2 border-teal-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (hasError || !coloredSvgText) {
    return (
      <div
        className={`flex flex-col items-center justify-center text-center p-2 rounded-xl border border-dashed border-slate-200 dark:border-slate-700/80 bg-slate-50/60 dark:bg-slate-900 hover:bg-teal-50/50 dark:hover:bg-teal-950/60 transition-colors cursor-pointer ${className}`}
        style={style}
        onClick={onClick}
        title={title || t('gridTable.svgFallbackTitle', { kanji: kanji || '' })}
      >
        <span className="font-kanji font-bold text-3xl sm:text-4xl text-slate-800 dark:text-slate-100 leading-none">
          {kanji || '字'}
        </span>
        <span className="text-[10px] text-teal-700 dark:text-teal-400 font-semibold mt-1 flex items-center gap-0.5">
          {t('gridTable.detailLabel')}
        </span>
      </div>
    );
  }

  return (
    <div
      className={`inline-flex items-center justify-center select-none [&>svg]:w-full [&>svg]:h-full [&>svg]:max-w-full [&>svg]:max-h-full [&>svg]:object-contain ${className}`}
      style={style}
      onClick={onClick}
      title={title}
      dangerouslySetInnerHTML={{ __html: coloredSvgText }}
    />
  );
};
