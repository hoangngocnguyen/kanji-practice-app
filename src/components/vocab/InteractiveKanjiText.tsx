import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useKanji } from '../../context/KanjiContext';
import { stripAnkiClozeTags } from '../../utils/vocabParser';
import { extractUniqueHanChars, isHanKanjiChar } from '../../utils/vocabKanjiUtils';
import { useSelectionSafePointer } from '../../utils/selectionInteraction';

interface InteractiveKanjiTextProps {
  text: string;
  stripCloze?: boolean;
  highlightTargets?: string[];
  contextCharsOverride?: string[];
  interactive?: boolean;
  className?: string;
  kanjiClassName?: string;
  highlightClassName?: string;
}

interface TextSegment {
  value: string;
  highlighted: boolean;
}

function splitHighlightedSegments(text: string, targets?: string[]): TextSegment[] {
  if (!text) return [];
  const validTargets = (targets || []).map((t) => t.trim()).filter(Boolean);
  if (validTargets.length === 0) {
    return [{ value: text, highlighted: false }];
  }

  const matchedTarget = validTargets.find((t) => text.includes(t));
  if (!matchedTarget) {
    return [{ value: text, highlighted: false }];
  }

  const parts = text.split(matchedTarget);
  const segments: TextSegment[] = [];
  parts.forEach((part, idx) => {
    if (part) {
      segments.push({ value: part, highlighted: false });
    }
    if (idx < parts.length - 1) {
      segments.push({ value: matchedTarget, highlighted: true });
    }
  });
  return segments;
}

export const InteractiveKanjiText: React.FC<InteractiveKanjiTextProps> = ({
  text,
  stripCloze = true,
  highlightTargets,
  contextCharsOverride,
  interactive = true,
  className = '',
  kanjiClassName = 'hover:text-teal-700 dark:hover:text-teal-300 hover:bg-teal-50 dark:hover:bg-teal-950/60 rounded px-0.5 transition-colors cursor-pointer underline decoration-teal-300/70 decoration-2 underline-offset-4',
  highlightClassName = 'text-teal-700 dark:text-teal-400 font-black underline decoration-teal-300 underline-offset-2',
}) => {
  const { t } = useTranslation('vocab');
  const { openKanjiPracticeModal } = useKanji();
  const selectionPointer = useSelectionSafePointer();

  const cleanedText = useMemo(
    () => (stripCloze ? stripAnkiClozeTags(text || '') : text || ''),
    [text, stripCloze]
  );

  const contextChars = useMemo(() => {
    if (contextCharsOverride && contextCharsOverride.length > 0) {
      return contextCharsOverride;
    }
    return extractUniqueHanChars(cleanedText);
  }, [contextCharsOverride, cleanedText]);

  const segments = useMemo(
    () => splitHighlightedSegments(cleanedText, highlightTargets),
    [cleanedText, highlightTargets]
  );

  if (!cleanedText) return null;

  if (!interactive) {
    return (
      <span className={className}>
        {segments.map((seg, segIdx) =>
          seg.highlighted ? (
            <span key={segIdx} className={highlightClassName}>
              {seg.value}
            </span>
          ) : (
            <React.Fragment key={segIdx}>{seg.value}</React.Fragment>
          )
        )}
      </span>
    );
  }

  return (
    <span className={className}>
      {segments.map((seg, segIdx) => {
        const chars = Array.from(seg.value);
        const content = chars.map((ch, charIdx) =>
          isHanKanjiChar(ch) ? (
            <span
              key={`${segIdx}-${charIdx}-${ch}`}
              role="button"
              tabIndex={0}
              onPointerDown={selectionPointer.onPointerDown}
              onPointerCancel={selectionPointer.onPointerCancel}
              onClick={(e) => {
                e.stopPropagation();
                if (selectionPointer.shouldSuppressClick(e)) return;
                openKanjiPracticeModal(ch, contextChars.length > 0 ? contextChars : [ch]);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  e.stopPropagation();
                  openKanjiPracticeModal(ch, contextChars.length > 0 ? contextChars : [ch]);
                }
              }}
              className={`inline select-text font-kanji text-[length:inherit] leading-[inherit] [font-weight:inherit] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 ${kanjiClassName}`}
              title={t('interactiveKanji.lookupTitle', { char: ch })}
              aria-label={t('interactiveKanji.lookupAria', { char: ch })}
            >
              {ch}
            </span>
          ) : (
            <React.Fragment key={`${segIdx}-${charIdx}`}>{ch}</React.Fragment>
          )
        );

        return seg.highlighted ? (
          <span key={segIdx} className={highlightClassName}>
            {content}
          </span>
        ) : (
          <React.Fragment key={segIdx}>{content}</React.Fragment>
        );
      })}
    </span>
  );
};
