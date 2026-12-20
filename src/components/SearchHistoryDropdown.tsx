import React, { useEffect, useState } from 'react';
import { BookMarked, Clock, PenTool, Search, Trash2, X } from 'lucide-react';
import { SearchHistoryItem } from '../services/searchHistoryService';
import { useLocale } from '../context/LocaleContext';

interface SearchHistoryDropdownProps {
  items: SearchHistoryItem[];
  selectedIndex: number;
  maxItems?: number;
  onSelect: (item: SearchHistoryItem) => void;
  onHoverIndex: (index: number) => void;
  onRemove: (id: string) => void;
  onClearAll: () => void;
  className?: string;
}

function renderTypeIcon(type: SearchHistoryItem['type']) {
  if (type === 'word') {
    return <BookMarked className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400 shrink-0" />;
  }
  if (type === 'kanji') {
    return <PenTool className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400 shrink-0" />;
  }
  return <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />;
}

export const SearchHistoryDropdown: React.FC<SearchHistoryDropdownProps> = ({
  items,
  selectedIndex,
  maxItems = 8,
  onSelect,
  onHoverIndex,
  onRemove,
  onClearAll,
  className = '',
}) => {
  const { isEn, t } = useLocale();
  const [confirmClear, setConfirmClear] = useState(false);

  useEffect(() => {
    if (!confirmClear) return;
    const timer = window.setTimeout(() => setConfirmClear(false), 4000);
    return () => window.clearTimeout(timer);
  }, [confirmClear]);

  const visibleItems = items.slice(0, maxItems);
  if (visibleItems.length === 0) return null;

  return (
    <div
      role="listbox"
      aria-label={t('search.recentTitle')}
      className={`bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200 dark:border-slate-700/80 shadow-2xl overflow-hidden z-50 animate-in fade-in zoom-in-95 duration-100 ${className}`}
    >
      {/* Header Row */}
      <div className="px-3.5 py-2 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-500 dark:text-slate-400">
          <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <span>{t('search.recentTitle')}</span>
          <span className="text-slate-400 font-medium tabular-nums">
            ({items.length})
          </span>
        </span>

        {confirmClear ? (
          <div className="flex items-center gap-2 text-[11px] shrink-0">
            <button
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setConfirmClear(false);
                onClearAll();
              }}
              className="font-bold text-rose-600 dark:text-rose-400 hover:text-rose-800 cursor-pointer whitespace-nowrap"
            >
              {isEn ? 'Confirm clear' : 'Xác nhận xóa'}
            </button>
            <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">·</span>
            <button
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setConfirmClear(false);
              }}
              className="font-medium text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer whitespace-nowrap"
            >
              {t('common.cancel')}
            </button>
          </div>
        ) : (
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setConfirmClear(true);
            }}
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400 hover:text-rose-600 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
          >
            <Trash2 className="w-3 h-3 shrink-0" />
            <span>{isEn ? 'Clear all' : 'Xóa tất cả'}</span>
          </button>
        )}
      </div>

      {/* History Rows */}
      <div className="max-h-[min(60dvh,360px)] overflow-y-auto overscroll-contain py-1">
        {visibleItems.map((item, idx) => {
          const isSelected = idx === selectedIndex;
          const showReading =
            item.type === 'word' && item.reading && item.reading !== item.label;

          return (
            <div
              key={item.id}
              role="option"
              aria-selected={isSelected}
              onMouseEnter={() => onHoverIndex(idx)}
              onMouseDown={(e) => {
                e.preventDefault();
                onSelect(item);
              }}
              className={`min-h-[42px] px-3.5 py-2 flex items-center justify-between gap-2.5 cursor-pointer transition-colors ${
                isSelected ? 'bg-teal-50 dark:bg-teal-950/60' : 'hover:bg-slate-50 dark:hover:bg-slate-800/70'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                {renderTypeIcon(item.type)}
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline gap-2 min-w-0">
                    <span
                      className={`text-sm font-bold text-slate-900 dark:text-slate-100 truncate ${
                        item.type !== 'query' ? 'font-kanji' : ''
                      }`}
                    >
                      {item.label}
                    </span>
                    {showReading && (
                      <span className="text-xs text-teal-700 dark:text-teal-400 truncate shrink-0">
                        {item.reading}
                      </span>
                    )}
                  </div>
                  {item.subtext && (
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {item.subtext}
                    </div>
                  )}
                </div>
              </div>

              <button
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onRemove(item.id);
                }}
                aria-label={
                  isEn
                    ? `Remove "${item.label}" from history`
                    : `Xóa "${item.label}" khỏi lịch sử`
                }
                title={isEn ? 'Remove from history' : 'Xóa khỏi lịch sử'}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 shrink-0 cursor-pointer transition-colors"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          );
        })}
      </div>

      {/* Keyboard hint bar (desktop) */}
      <div className="hidden sm:flex items-center gap-3 px-3.5 py-1.5 bg-slate-50 dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400">
        <span>
          <kbd className="px-1.5 py-0.5 rounded bg-white dark:bg-[#131c2e] border border-slate-200 dark:border-slate-700/80 font-mono text-[10px]">↑↓</kbd>{' '}
          {isEn ? 'Select' : 'Chọn'}
        </span>
        <span>
          <kbd className="px-1.5 py-0.5 rounded bg-white dark:bg-[#131c2e] border border-slate-200 dark:border-slate-700/80 font-mono text-[10px]">Enter</kbd>{' '}
          {isEn ? 'Open' : 'Mở lại'}
        </span>
        <span>
          <kbd className="px-1.5 py-0.5 rounded bg-white dark:bg-[#131c2e] border border-slate-200 dark:border-slate-700/80 font-mono text-[10px]">Esc</kbd>{' '}
          {t('common.close')}
        </span>
      </div>
    </div>
  );
};
