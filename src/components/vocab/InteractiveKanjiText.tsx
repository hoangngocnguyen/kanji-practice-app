import React, { useMemo } from 'react';
import { useKanji } from '../../context/KanjiContext';
import { stripAnkiClozeTags } from '../../utils/vocabParser';
import { extractUniqueHanChars, isHanKanjiChar } from '../../utils/vocabKanjiUtils';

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
  kanjiClassName = 'hover:text-teal-700 hover:bg-teal-50 rounded px-0.5 transition-colors cursor-pointer underline decoration-teal-300/70 decoration-2 underline-offset-4',
  highlightClassName = 'text-teal-700 font-black underline decoration-teal-300 underline-offset-2',
}) => {
  const { openKanjiPracticeModal } = useKanji();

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
            <button
              key={`${segIdx}-${charIdx}-${ch}`}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                openKanjiPracticeModal(ch, contextChars.length > 0 ? contextChars : [ch]);
              }}
              className={`inline font-kanji text-[length:inherit] leading-[inherit] [font-weight:inherit] ${kanjiClassName}`}
              title={`Tra cứu chữ ${ch}`}
              aria-label={`Tra cứu chữ Kanji ${ch}`}
            >
              {ch}
            </button>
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
