import React from 'react';
import { Check, ChevronRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import {
  PracticeStrokeMeta,
  RadicalChunk,
  getChunkPositionLabel,
} from '../utils/kanjiStrokeMeta';

interface RadicalChunkBarProps {
  chunks: RadicalChunk[];
  strokes: PracticeStrokeMeta[];
  currentStrokeIdx: number;
  completedIndices: number[];
  isFinished: boolean;
  /** In Blind Recall mode, uncompleted chunk names stay hidden unless Hint is on. */
  isBlindMode?: boolean;
  showHintStroke?: boolean;
  isDark?: boolean;
  isEn?: boolean;
  /** Compact mode for narrow multi-column slots (e.g. WordKanjiWritingBox). */
  compact?: boolean;
  /** Active hovered/selected chunk index to highlight its strokes on the canvas. */
  highlightedChunkIdx: number | null;
  onHighlightChunk?: (chunkIdx: number | null) => void;
}

interface RadicalChunkToastProps {
  chunk: RadicalChunk | null;
  isDark?: boolean;
  isEn?: boolean;
  compact?: boolean;
  /** Shifts compact toast slightly upward when a finished-score badge sits at bottom-right. */
  aboveCornerBadge?: boolean;
}

/**
 * Floating non-blocking pop-up shown right at the top of the writing square when a radical finishes.
 * Pops in (~160ms), holds (~980ms for instant reading), then softly fades out (~310ms).
 */
export const RadicalChunkToast: React.FC<RadicalChunkToastProps> = ({
  chunk,
  isDark = false,
  isEn = false,
  compact = false,
  aboveCornerBadge = false,
}) => {
  if (!chunk) return null;
  const dotColor = isDark ? chunk.palette.dark : chunk.palette.light;
  const showShortMeaning = !compact && chunk.meaning && chunk.meaning.length <= 16;

  return (
    <div
      className={`absolute inset-x-0 flex justify-center pointer-events-none z-30 ${
        compact ? (aboveCornerBadge ? 'bottom-8 px-1.5' : 'bottom-1.5 px-1.5') : 'top-2.5 px-3'
      }`}
      role="status"
      aria-live="polite"
    >
      <div
        key={`${chunk.canonical}-${chunk.index}`}
        className={`lk-chunk-pop-toast inline-flex items-center gap-1.5 rounded-full border bg-white/95 dark:bg-[#131c2e]/95 backdrop-blur-xs shadow-sm max-w-full ${
          compact ? 'px-2 py-0.5 text-xs' : 'px-3 py-1 text-xs sm:text-sm'
        } ${chunk.palette.borderLight} ${chunk.palette.borderDark} ${chunk.palette.textLight} ${chunk.palette.textDark}`}
      >
        <span
          className="w-3.5 h-3.5 rounded-full flex items-center justify-center shrink-0 text-white dark:text-slate-950"
          style={{ backgroundColor: dotColor }}
        >
          <Check className="w-2.5 h-2.5 stroke-[3]" />
        </span>
        <span className="font-kanji font-bold leading-none shrink-0">{chunk.char}</span>
        {!isEn && chunk.hanViet && (
          <span className="font-bold truncate">{chunk.hanViet}</span>
        )}
        {showShortMeaning && (
          <span className="opacity-80 truncate">· {chunk.meaning}</span>
        )}
      </div>
    </div>
  );
};

/**
 * Displays:
 *  1. Interactive Radical Progress Strip grouped by writing order (with color swatches & tabular counts).
 *  2. Current active stroke type label (e.g., "Nét #9: Sổ cong móc (乚) · Bộ 己 (Kỷ)").
 *  3. Brief non-blocking completion notice when finishing a radical chunk.
 */
export const RadicalChunkBar: React.FC<RadicalChunkBarProps> = ({
  chunks,
  strokes,
  currentStrokeIdx,
  completedIndices,
  isFinished,
  isBlindMode = false,
  showHintStroke = false,
  isDark = false,
  isEn = false,
  compact = false,
  highlightedChunkIdx,
  onHighlightChunk,
}) => {
  const { t } = useTranslation('kanji');

  if (chunks.length === 0 || strokes.length === 0) return null;

  const completedSet = new Set(completedIndices);
  const currentStroke = !isFinished ? strokes[currentStrokeIdx] : undefined;
  const activeChunkIdx = currentStroke ? currentStroke.chunkIndex : -1;

  // Determine whether a specific chunk's identity should be revealed
  const shouldRevealChunk = (chunk: RadicalChunk, isDone: boolean) => {
    if (!isBlindMode) return true;
    if (isDone) return true;
    if (showHintStroke && chunk.index === activeChunkIdx) return true;
    return false;
  };

  // Current stroke line metadata
  const currentChunk = activeChunkIdx >= 0 ? chunks[activeChunkIdx] : undefined;
  const revealCurrentChunk = currentChunk
    ? shouldRevealChunk(
        currentChunk,
        currentChunk.strokeIndices.every((idx) => completedSet.has(idx))
      )
    : false;
  const currentStrokeInfo = currentStroke?.strokeInfo;
  const showStrokeLine = !isFinished && currentStroke && (currentStrokeInfo || (currentChunk && revealCurrentChunk));

  return (
    <div className={compact ? 'space-y-1.5' : 'space-y-2'}>
      {/* 1. Radical Progress Strip (only when character has >= 2 chunks, or single meaningful radical) */}
      {chunks.length >= 2 && (
        <div
          className={`flex items-center flex-wrap ${compact ? 'gap-1' : 'gap-1.5'}`}
          role="group"
          aria-label={t('chunks.stripLabel')}
        >
          {chunks.map((chunk, i) => {
            const doneCount = chunk.strokeIndices.filter((sIdx) => completedSet.has(sIdx)).length;
            const totalInChunk = chunk.strokeIndices.length;
            const isDone = totalInChunk > 0 && doneCount >= totalInChunk;
            const isActive = !isFinished && !isDone && chunk.index === activeChunkIdx;
            const isHighlighted = highlightedChunkIdx === chunk.index;
            const reveal = shouldRevealChunk(chunk, isDone);
            const dotColor = isDark ? chunk.palette.dark : chunk.palette.light;
            const posLabel = getChunkPositionLabel(chunk, isEn);

            const tooltipParts = [
              reveal ? `${chunk.char}${!isEn && chunk.hanViet ? ` (${chunk.hanViet})` : ''}` : t('chunks.hiddenLabel'),
              reveal && chunk.meaning ? chunk.meaning : '',
              reveal && posLabel ? posLabel : '',
              `${doneCount}/${totalInChunk}`,
            ].filter(Boolean);

            return (
              <React.Fragment key={`${chunk.canonical}-${chunk.index}`}>
                {i > 0 && (
                  <ChevronRight
                    className="w-3 h-3 text-slate-300 dark:text-slate-600 shrink-0"
                    aria-hidden="true"
                  />
                )}
                <button
                  type="button"
                  onMouseEnter={() => onHighlightChunk?.(chunk.index)}
                  onMouseLeave={() => onHighlightChunk?.(null)}
                  onClick={() =>
                    onHighlightChunk?.(isHighlighted ? null : chunk.index)
                  }
                  title={tooltipParts.join(' · ')}
                  className={`inline-flex items-center gap-1.5 rounded-lg border transition-all duration-150 cursor-pointer whitespace-nowrap tabular-nums ${
                    compact ? 'px-2 py-0.5 text-xs' : 'px-2.5 py-1 text-xs sm:text-sm'
                  } ${
                    isActive || isHighlighted
                      ? `${chunk.palette.bgLight} ${chunk.palette.bgDark} ${chunk.palette.borderLight} ${chunk.palette.borderDark} ${chunk.palette.textLight} ${chunk.palette.textDark} font-bold`
                      : isDone
                        ? 'bg-slate-50 dark:bg-slate-800/70 border-slate-200 dark:border-slate-700/80 text-slate-700 dark:text-slate-200 font-semibold'
                        : 'bg-white dark:bg-[#131c2e] border-slate-200/80 dark:border-slate-700/70 text-slate-500 dark:text-slate-400 hover:border-slate-300 dark:hover:border-slate-600 font-medium'
                  }`}
                >
                  {isDone ? (
                    <span
                      className="w-3.5 h-3.5 rounded-full flex items-center justify-center shrink-0 text-white dark:text-slate-950"
                      style={{ backgroundColor: dotColor }}
                    >
                      <Check className="w-2.5 h-2.5 stroke-[3]" />
                    </span>
                  ) : (
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{
                        backgroundColor: dotColor,
                        opacity: isActive || isHighlighted ? 1 : 0.45,
                      }}
                    />
                  )}

                  {reveal ? (
                    <span className="font-kanji leading-none font-bold">{chunk.char}</span>
                  ) : (
                    <span className="font-mono leading-none opacity-75">?</span>
                  )}

                  {reveal && !isEn && chunk.hanViet && !compact && (
                    <span className="text-xs font-semibold opacity-90">{chunk.hanViet}</span>
                  )}

                  <span className="font-mono text-xs opacity-75">
                    {doneCount}/{totalInChunk}
                  </span>
                </button>
              </React.Fragment>
            );
          })}
        </div>
      )}

      {/* 2. Active stroke type + active radical subtle inline metadata (always visible, zero layout jump) */}
      {showStrokeLine && (
        <div
          className={`flex items-center flex-wrap gap-x-1.5 gap-y-0.5 text-slate-600 dark:text-slate-300 leading-snug ${
            compact ? 'text-xs' : 'text-xs sm:text-sm'
          }`}
        >
          {currentStrokeInfo && (
            <>
              <span className="text-slate-400 dark:text-slate-500">
                {t('chunks.strokeCurrent', { num: currentStrokeIdx + 1 })}:
              </span>
              <span className="font-semibold text-slate-800 dark:text-slate-100">
                {isEn ? currentStrokeInfo.nameEn : currentStrokeInfo.nameVi}
              </span>
              <span className="font-kanji text-slate-400 dark:text-slate-500" aria-hidden="true">
                {currentStrokeInfo.symbol}
              </span>
            </>
          )}

          {currentChunk && revealCurrentChunk && (
            <>
              {currentStrokeInfo && (
                <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">
                  ·
                </span>
              )}
              <span className="inline-flex items-center gap-1">
                <span
                  className="w-1.5 h-1.5 rounded-full shrink-0"
                  style={{
                    backgroundColor: isDark ? currentChunk.palette.dark : currentChunk.palette.light,
                  }}
                />
                <span className="font-kanji font-bold text-slate-800 dark:text-slate-100">
                  {currentChunk.char}
                </span>
                {!isEn && currentChunk.hanViet && (
                  <span className="text-slate-500 dark:text-slate-400">{currentChunk.hanViet}</span>
                )}
              </span>
            </>
          )}

          {currentStrokeInfo && !compact && (!isBlindMode || showHintStroke) && (
            <span className="text-xs text-slate-500 dark:text-slate-400">
              — {isEn ? currentStrokeInfo.tipEn : currentStrokeInfo.tipVi}
            </span>
          )}
        </div>
      )}
    </div>
  );
};
