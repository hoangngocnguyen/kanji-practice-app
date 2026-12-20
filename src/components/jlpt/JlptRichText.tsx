import React from 'react';

interface JlptRichTextProps {
  text?: string | null;
  showFurigana?: boolean;
  className?: string;
}

/**
 * Renders lightweight JLPT short markup safely using React nodes (no raw HTML injection):
 * - `{漢字|ふりがな}` -> `<ruby>漢字<rt>ふりがな</rt></ruby>` (or plain `漢字` when `showFurigana` is false)
 * - `[[gạch chân]]` or `【gạch chân】` -> bold underlined span (supports `{kanji|kana}` inside!)
 */
export const JlptRichText: React.FC<JlptRichTextProps> = ({
  text,
  showFurigana = true,
  className = '',
}) => {
  if (!text) return null;

  const renderRubySegment = (segment: string, keyPrefix: string): React.ReactNode[] => {
    const parts: React.ReactNode[] = [];
    const rubyRegex = /\{([^|{}]+)\|([^{}]+)\}/g;
    let lastIndex = 0;
    let match: RegExpExecArray | null;
    let idx = 0;

    while ((match = rubyRegex.exec(segment)) !== null) {
      if (match.index > lastIndex) {
        parts.push(segment.slice(lastIndex, match.index));
      }
      const base = match[1];
      const reading = match[2];
      if (showFurigana) {
        parts.push(
          <ruby key={`${keyPrefix}-r-${idx}`} className="mx-0.5">
            {base}
            <rp>(</rp>
            <rt className="text-[0.62em] font-medium text-slate-500 dark:text-slate-400 select-none">
              {reading}
            </rt>
            <rp>)</rp>
          </ruby>
        );
      } else {
        parts.push(
          <React.Fragment key={`${keyPrefix}-p-${idx}`}>{base}</React.Fragment>
        );
      }
      lastIndex = rubyRegex.lastIndex;
      idx += 1;
    }

    if (lastIndex < segment.length) {
      parts.push(segment.slice(lastIndex));
    }
    return parts;
  };

  // Match [[...]] or legacy 【...】 underline segments
  const underlineRegex = /\[\[([\s\S]+?)\]\]|【([\s\S]+?)】/g;
  const nodes: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let blockIdx = 0;

  while ((match = underlineRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(
        <React.Fragment key={`seg-${blockIdx}`}>
          {renderRubySegment(text.slice(lastIndex, match.index), `seg-${blockIdx}`)}
        </React.Fragment>
      );
      blockIdx += 1;
    }

    const innerText = match[1] ?? match[2] ?? '';
    nodes.push(
      <span
        key={`u-${blockIdx}`}
        className="underline decoration-2 underline-offset-4 decoration-slate-800 font-semibold mx-0.5"
      >
        {renderRubySegment(innerText, `u-${blockIdx}`)}
      </span>
    );
    lastIndex = underlineRegex.lastIndex;
    blockIdx += 1;
  }

  if (lastIndex < text.length) {
    nodes.push(
      <React.Fragment key={`seg-end`}>
        {renderRubySegment(text.slice(lastIndex), 'seg-end')}
      </React.Fragment>
    );
  }

  return <span className={className}>{nodes}</span>;
};
