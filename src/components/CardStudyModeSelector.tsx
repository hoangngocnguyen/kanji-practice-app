import React, { useEffect, useId, useRef, useState } from 'react';
import { HelpCircle } from 'lucide-react';
import type { CardStudyMode } from '../types/deck';

interface CardStudyModeSelectorProps {
  value: CardStudyMode;
  onChange: (mode: CardStudyMode) => void;
  compact?: boolean;
  label?: string;
  helperText?: string;
  className?: string;
}

export const CardStudyModeSelector: React.FC<CardStudyModeSelectorProps> = ({
  value,
  onChange,
  compact = false,
  label = 'Kiểu thẻ',
  helperText,
  className = '',
}) => {
  const groupName = useId();
  const popoverId = useId();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [isHelpOpen, setIsHelpOpen] = useState(false);

  useEffect(() => {
    if (!isHelpOpen) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsHelpOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsHelpOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isHelpOpen]);

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <div
        className={`flex flex-wrap items-center gap-x-3.5 gap-y-1.5 ${
          compact ? 'text-xs' : 'text-[13px]'
        }`}
        role="radiogroup"
        aria-label={label || 'Kiểu mặt thẻ khi ôn'}
      >
        {label && (
          <span className="font-semibold text-slate-600 shrink-0">{label}:</span>
        )}

        <label className="inline-flex items-center gap-1.5 cursor-pointer select-none py-0.5">
          <input
            type="radio"
            name={groupName}
            value="one-way"
            checked={value === 'one-way'}
            onChange={() => onChange('one-way')}
            className="w-3.5 h-3.5 accent-teal-700 text-teal-700 border-slate-300 focus:ring-teal-600 cursor-pointer shrink-0"
          />
          <span
            className={
              value === 'one-way'
                ? 'font-semibold text-slate-900'
                : 'font-medium text-slate-600 hover:text-slate-900'
            }
          >
            1 chiều
          </span>
        </label>

        <label className="inline-flex items-center gap-1.5 cursor-pointer select-none py-0.5">
          <input
            type="radio"
            name={groupName}
            value="both"
            checked={value === 'both'}
            onChange={() => onChange('both')}
            className="w-3.5 h-3.5 accent-teal-700 text-teal-700 border-slate-300 focus:ring-teal-600 cursor-pointer shrink-0"
          />
          <span
            className={
              value === 'both'
                ? 'font-semibold text-teal-800'
                : 'font-medium text-slate-600 hover:text-slate-900'
            }
          >
            2 chiều
          </span>
        </label>

        <button
          type="button"
          onClick={() => setIsHelpOpen((prev) => !prev)}
          aria-expanded={isHelpOpen}
          aria-controls={popoverId}
          aria-label="Giải thích chế độ 1 chiều và 2 chiều"
          title="Xem giải thích"
          className={`inline-flex items-center justify-center w-5 h-5 rounded-full transition-colors cursor-pointer shrink-0 ${
            isHelpOpen
              ? 'bg-teal-100 text-teal-800'
              : 'text-slate-400 hover:text-teal-700 hover:bg-slate-100'
          }`}
        >
          <HelpCircle className="w-3.5 h-3.5" />
        </button>
      </div>

      {isHelpOpen && (
        <div
          id={popoverId}
          role="dialog"
          aria-label="Giải thích kiểu mặt thẻ"
          className="absolute left-0 top-full mt-1.5 z-40 w-[min(19rem,calc(100vw-3rem))] rounded-xl bg-white border border-slate-200 shadow-lg p-3 text-[11.5px] leading-relaxed text-slate-600 space-y-1.5"
        >
          {helperText ? (
            <p>{helperText}</p>
          ) : (
            <>
              <div>
                <strong className="text-slate-900">1 chiều (A → B):</strong> Chỉ ôn mặt trước Từ/Kanji → Nghĩa.
              </div>
              <div>
                <strong className="text-teal-800">2 chiều (A ↔ B):</strong> Tách 2 lịch SRS riêng trên 1 thẻ (Từ → Nghĩa và Nghĩa → Từ).
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
};
