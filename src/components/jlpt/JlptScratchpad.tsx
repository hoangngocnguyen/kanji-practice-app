import React, { useRef, useState } from 'react';
import { Eraser, PenLine, FileText, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../context/ThemeContext';

interface JlptScratchpadProps {
  value: string;
  onChange: (nextText: string) => void;
  onClose?: () => void;
}

export const JlptScratchpad: React.FC<JlptScratchpadProps> = ({ value, onChange, onClose }) => {
  const { t } = useTranslation('jlpt');
  const { isDark } = useTheme();
  const [mode, setMode] = useState<'text' | 'draw'>('text');
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawingRef = useRef(false);

  const getPointerPos = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    canvas.setPointerCapture(e.pointerId);
    const { x, y } = getPointerPos(e);
    ctx.strokeStyle = isDark ? '#f1f5f9' : '#0F172A';
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y);
    isDrawingRef.current = true;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const { x, y } = getPointerPos(e);
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;
    canvasRef.current?.releasePointerCapture?.(e.pointerId);
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx?.clearRect(0, 0, canvas.width, canvas.height);
  };

  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#131c2e] p-3.5 sm:p-4 space-y-2.5 shadow-lg">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-xs font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
          <FileText className="w-4 h-4 text-teal-700 dark:text-teal-400" />
          <span>{t('scratchpad.title')}</span>
        </div>

        <div className="flex items-center gap-1.5">
          <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700/80 bg-slate-50 dark:bg-slate-900 p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setMode('text')}
              className={`px-2.5 py-1 rounded-md font-semibold cursor-pointer whitespace-nowrap ${
                mode === 'text' ? 'bg-white dark:bg-[#131c2e] text-slate-900 dark:text-slate-100 shadow-2xs' : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              {t('scratchpad.type')}
            </button>
            <button
              type="button"
              onClick={() => setMode('draw')}
              className={`px-2.5 py-1 rounded-md font-semibold cursor-pointer whitespace-nowrap flex items-center gap-1 ${
                mode === 'draw' ? 'bg-white dark:bg-[#131c2e] text-slate-900 dark:text-slate-100 shadow-2xs' : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <PenLine className="w-3 h-3" />
              <span>{t('scratchpad.draw')}</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => (mode === 'text' ? onChange('') : clearCanvas())}
            title={t('scratchpad.clearTitle')}
            className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700/80 hover:bg-slate-50 dark:hover:bg-slate-800/70 text-xs font-medium text-slate-600 dark:text-slate-300 flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <Eraser className="w-3.5 h-3.5" />
            <span>{t('scratchpad.clear')}</span>
          </button>

          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="w-7 h-7 rounded-lg border border-slate-200 dark:border-slate-700/80 hover:bg-slate-50 dark:hover:bg-slate-800/70 text-slate-500 dark:text-slate-400 flex items-center justify-center cursor-pointer"
              aria-label={t('scratchpad.closeAria')}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {mode === 'text' ? (
        <textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          rows={4}
          placeholder={t('scratchpad.placeholder')}
          className="w-full rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-900 px-3 py-2 text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-700"
        />
      ) : (
        <canvas
          ref={canvasRef}
          width={640}
          height={200}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className="w-full h-40 rounded-xl border border-dashed border-slate-300 dark:border-slate-600 bg-slate-50/60 dark:bg-slate-900 touch-none cursor-crosshair"
        />
      )}
    </div>
  );
};
