import React, { useEffect, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Maximize2, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { JlptSpeakerArrow } from '../../types/jlptExam';
import { resolveOfflineMediaUrl } from '../../services/jlptOfflineDb';

interface JlptSpeakerImageProps {
  imageUrl?: string;
  speakerArrow?: JlptSpeakerArrow | null;
  alt?: string;
  /** Optional click handler for Admin Studio interactive pin placement */
  onPickCoordinate?: (xPercent: number, yPercent: number) => void;
  maxHeightClass?: string;
  enableZoom?: boolean;
  className?: string;
}

export const JlptSpeakerImage: React.FC<JlptSpeakerImageProps> = ({
  imageUrl,
  speakerArrow,
  alt,
  onPickCoordinate,
  maxHeightClass = 'max-h-[380px]',
  enableZoom = false,
  className = '',
}) => {
  const { t } = useTranslation('jlpt');
  const [resolvedSrc, setResolvedSrc] = useState<string>('');
  const [zoomed, setZoomed] = useState(false);

  useEffect(() => {
    let active = true;
    let objectUrlToRevoke: string | null = null;
    setZoomed(false);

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
    if (onPickCoordinate) {
      const rect = e.currentTarget.getBoundingClientRect();
      const x = Math.round(((e.clientX - rect.left) / rect.width) * 1000) / 10;
      const y = Math.round(((e.clientY - rect.top) / rect.height) * 1000) / 10;
      onPickCoordinate(
        Math.max(0, Math.min(100, x)),
        Math.max(0, Math.min(100, y))
      );
      return;
    }
    if (enableZoom) {
      setZoomed(true);
    }
  };

  const resolvedAlt = alt || t('speakerImage.defaultAlt');

  const renderGraphic = (imgClass: string) => (
    <div className="relative w-fit mx-auto">
      <img src={resolvedSrc} alt={resolvedAlt} className={imgClass} />
      {speakerArrow && (
        <div
          style={{ left: `${speakerArrow.x}%`, top: `${speakerArrow.y}%` }}
          className="absolute -translate-x-1/2 -translate-y-1/2 pointer-events-none flex flex-col items-center gap-0.5"
        >
          <span className="px-2 py-0.5 rounded-md bg-teal-700 text-white text-[11px] font-bold shadow-md whitespace-nowrap border border-white">
            {speakerArrow.label || t('speakerImage.defaultSpeakerLabel')}
          </span>
          <span className="w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-teal-700 text-white flex items-center justify-center shadow-lg border-2 border-white">
            <ArrowIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4 stroke-[2.75]" />
          </span>
        </div>
      )}
    </div>
  );

  return (
    <>
      <div
        onClick={handleClickImage}
        className={`relative rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-slate-100 overflow-hidden select-none ${
          onPickCoordinate ? 'cursor-crosshair' : enableZoom ? 'cursor-zoom-in group' : ''
        } ${className}`}
      >
        {renderGraphic(`w-auto max-w-full ${maxHeightClass} object-contain mx-auto block`)}

        {enableZoom && !onPickCoordinate && (
          <span
            title={t('speakerImage.zoomTitle')}
            className="absolute bottom-1.5 right-1.5 px-2 py-1 rounded-lg bg-white/90 dark:bg-[#131c2e] border border-slate-200 dark:border-slate-700/80 text-[11px] font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1 shadow-2xs"
          >
            <Maximize2 className="w-3 h-3 text-teal-700 dark:text-teal-400" />
            <span>{t('speakerImage.zoom')}</span>
          </span>
        )}
      </div>

      {zoomed && (
        <div
          onClick={() => setZoomed(false)}
          className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-3xl w-full bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200 dark:border-slate-700/80 p-3 shadow-2xl"
          >
            <button
              type="button"
              onClick={() => setZoomed(false)}
              className="absolute top-3 right-3 z-10 w-9 h-9 rounded-xl bg-white dark:bg-[#131c2e] hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700/80 text-slate-700 dark:text-slate-200 flex items-center justify-center cursor-pointer shadow-xs"
              aria-label={t('speakerImage.closeZoomAria')}
            >
              <X className="w-4 h-4" />
            </button>
            {renderGraphic('w-full max-h-[82dvh] object-contain mx-auto block')}
          </div>
        </div>
      )}
    </>
  );
};
