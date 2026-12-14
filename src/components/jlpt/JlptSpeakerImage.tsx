import React, { useEffect, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp } from 'lucide-react';
import { JlptSpeakerArrow } from '../../types/jlptExam';
import { resolveOfflineMediaUrl } from '../../services/jlptOfflineDb';

interface JlptSpeakerImageProps {
  imageUrl?: string;
  speakerArrow?: JlptSpeakerArrow | null;
  alt?: string;
  /** Optional click handler for Admin Studio interactive pin placement */
  onPickCoordinate?: (xPercent: number, yPercent: number) => void;
  className?: string;
}

export const JlptSpeakerImage: React.FC<JlptSpeakerImageProps> = ({
  imageUrl,
  speakerArrow,
  alt = 'Tranh minh họa tình huống JLPT',
  onPickCoordinate,
  className = '',
}) => {
  const [resolvedSrc, setResolvedSrc] = useState<string>('');

  useEffect(() => {
    let active = true;
    let objectUrlToRevoke: string | null = null;

    if (!imageUrl) {
      setResolvedSrc('');
      return;
    }

    resolveOfflineMediaUrl(imageUrl).then((res) => {
      if (!active) {
        if (res.isObjectUrl && res.src) URL.revokeObjectURL(res.src);
        return;
      }
      if (res.isObjectUrl) objectUrlToRevoke = res.src;
      setResolvedSrc(res.src);
    });

    return () => {
      active = false;
      if (objectUrlToRevoke) URL.revokeObjectURL(objectUrlToRevoke);
    };
  }, [imageUrl]);

  if (!resolvedSrc) return null;

  const ArrowIcon =
    speakerArrow?.direction === 'up'
      ? ArrowUp
      : speakerArrow?.direction === 'left'
      ? ArrowLeft
      : speakerArrow?.direction === 'right'
      ? ArrowRight
      : ArrowDown;

  const handleClickImage = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!onPickCoordinate) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.round(((e.clientX - rect.left) / rect.width) * 1000) / 10;
    const y = Math.round(((e.clientY - rect.top) / rect.height) * 1000) / 10;
    onPickCoordinate(
      Math.max(0, Math.min(100, x)),
      Math.max(0, Math.min(100, y))
    );
  };

  return (
    <div
      onClick={handleClickImage}
      className={`relative rounded-2xl border border-slate-200 bg-white overflow-hidden select-none ${
        onPickCoordinate ? 'cursor-crosshair' : ''
      } ${className}`}
    >
      <img
        src={resolvedSrc}
        alt={alt}
        className="w-full max-h-[380px] object-contain mx-auto block"
      />

      {speakerArrow && (
        <div
          style={{ left: `${speakerArrow.x}%`, top: `${speakerArrow.y}%` }}
          className="absolute -translate-x-1/2 -translate-y-1/2 pointer-events-none flex flex-col items-center gap-0.5"
        >
          <span className="px-2 py-0.5 rounded-md bg-teal-700 text-white text-[11px] font-bold shadow-md whitespace-nowrap border border-white">
            {speakerArrow.label || 'Người nói'}
          </span>
          <span className="w-7 h-7 rounded-full bg-teal-700 text-white flex items-center justify-center shadow-lg border-2 border-white">
            <ArrowIcon className="w-4 h-4 stroke-[2.75]" />
          </span>
        </div>
      )}
    </div>
  );
};
