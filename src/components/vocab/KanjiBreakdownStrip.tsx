import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useKanji } from '../../context/KanjiContext';
import { useLocale } from '../../context/LocaleContext';
import { buildConstituentKanjiList } from '../../utils/vocabKanjiUtils';

interface KanjiBreakdownStripProps {
  text: string;
  label?: string;
  align?: 'start' | 'center';
  compact?: boolean;
  className?: string;
}

export const KanjiBreakdownStrip: React.FC<KanjiBreakdownStripProps> = ({
  text,
  label,
  align = 'start',
  compact = false,
  className = '',
}) => {
  const { t } = useTranslation('vocab');
  const { isEn } = useLocale();
  const { enrichedDetails, openKanjiPracticeModal } = useKanji();

  const constituents = useMemo(
    () => buildConstituentKanjiList(text, enrichedDetails),
    [text, enrichedDetails]
  );

  const contextChars = useMemo(
    () => constituents.map((item) => item.char),
    [constituents]
  );

  if (constituents.length === 0) return null;

  return (
    <div
      className={`flex flex-col ${
        align === 'center' ? 'items-center text-center' : 'items-start text-left'
      } ${compact ? 'gap-1' : 'gap-1.5'} ${className}`}
    >
      {label && (
        <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">{label}</span>
      )}
      <div
        className={`flex flex-wrap items-center ${
          align === 'center' ? 'justify-center' : 'justify-start'
        } gap-1.5`}
      >
        {constituents.map((item) => (
          <button
            key={item.char}
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              openKanjiPracticeModal(item.char, contextChars);
            }}
            className={`inline-flex items-center gap-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 hover:bg-teal-50 dark:hover:bg-teal-950/60 border border-slate-200 dark:border-slate-700/80 hover:border-teal-300 dark:hover:border-teal-700 font-semibold text-slate-800 dark:text-slate-100 hover:text-teal-900 dark:hover:text-teal-200 transition-colors cursor-pointer ${
              compact ? 'px-2 py-1 text-[11px] min-h-[30px]' : 'px-2.5 py-1.5 text-xs min-h-[34px]'
            }`}
            title={t('kanjiBreakdown.inspectTitle', { char: item.char })}
            aria-label={
              !isEn && item.hanViet
                ? t('kanjiBreakdown.inspectAriaWithHv', { char: item.char, hv: item.hanViet })
                : t('kanjiBreakdown.inspectAria', { char: item.char })
            }
          >
            <span
              className={`font-kanji font-black text-teal-800 dark:text-teal-300 ${
                compact ? 'text-[13px]' : 'text-sm'
              }`}
            >
              {item.char}
            </span>
            {!isEn && item.hanViet && (
              <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase">
                {item.hanViet}
              </span>
            )}
          </button>
        ))}
      </div>
    </div>
  );
};
