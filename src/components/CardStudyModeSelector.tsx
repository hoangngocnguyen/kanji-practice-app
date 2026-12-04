import React from 'react';
import { ArrowRight, ArrowLeftRight } from 'lucide-react';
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
  label = 'Chế độ mặt thẻ khi ôn',
  helperText,
  className = '',
}) => {
  const defaultHelper =
    value === 'both'
      ? 'Tạo 2 lịch SRS riêng trên cùng 1 thẻ: Từ/Kanji → Nghĩa và Nghĩa → Từ/Kanji.'
      : 'Chỉ ôn 1 chiều cơ bản: Mặt trước Từ/Kanji → Mặt sau Nghĩa.';

  return (
    <div className={className}>
      {label && (
        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1.5">
          {label}
        </label>
      )}
      <div
        className={`grid grid-cols-2 gap-1.5 rounded-xl bg-slate-100 p-1 border border-slate-200 ${
          compact ? 'text-[12px]' : 'text-[13px]'
        }`}
        role="group"
        aria-label={label || 'Chế độ mặt thẻ'}
      >
        <button
          type="button"
          onClick={() => onChange('one-way')}
          className={`flex items-center justify-center gap-1.5 rounded-lg font-semibold transition-colors ${
            compact ? 'min-h-[36px] px-2.5 py-1.5' : 'min-h-[40px] px-3 py-2'
          } ${
            value === 'one-way'
              ? 'bg-white text-slate-900 shadow-sm border border-slate-200/80'
              : 'text-slate-600 hover:text-slate-900'
          }`}
          aria-pressed={value === 'one-way'}
        >
          <ArrowRight className="w-3.5 h-3.5 shrink-0 text-slate-500" />
          <span>1 chiều (A → B)</span>
        </button>

        <button
          type="button"
          onClick={() => onChange('both')}
          className={`flex items-center justify-center gap-1.5 rounded-lg font-semibold transition-colors ${
            compact ? 'min-h-[36px] px-2.5 py-1.5' : 'min-h-[40px] px-3 py-2'
          } ${
            value === 'both'
              ? 'bg-teal-700 text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
          aria-pressed={value === 'both'}
        >
          <ArrowLeftRight className="w-3.5 h-3.5 shrink-0" />
          <span>2 chiều (A ↔ B)</span>
        </button>
      </div>
      {!compact && (
        <p className="mt-1.5 text-[11.5px] leading-relaxed text-slate-500">
          {helperText ?? defaultHelper}
        </p>
      )}
    </div>
  );
};
