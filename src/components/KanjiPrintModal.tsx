import React, { useState, useEffect } from 'react';
import { Trans, useTranslation } from 'react-i18next';
import { Printer, X, CheckSquare, Square, Check } from 'lucide-react';
import { KanjiItem } from '../types/kanji';
import { getPrimaryHiragana, katakanaToHiragana } from '../utils/kanji';
import { useLocale } from '../context/LocaleContext';
import { getEnglishMeaningsSync, preloadEnglishMeanings } from '../services/kanjiEnService';
import { KanjiSvgView } from './KanjiSvgView';

interface KanjiPrintModalProps {
  kanjiList: KanjiItem[];
  isOpen: boolean;
  onClose: () => void;
  sourceLabel?: string;
  showToast?: (text: string, type?: 'success' | 'error' | 'info') => void;
}

export const KanjiPrintModal: React.FC<KanjiPrintModalProps> = ({
  kanjiList,
  isOpen,
  onClose,
  sourceLabel,
  showToast,
}) => {
  const { t } = useTranslation('tools');
  const { isEn, showHanViet } = useLocale();
  const [, setEnLoadedTick] = useState(0);
  // Column selection states for printing
  const [printStt, setPrintStt] = useState<boolean>(true);
  const [printKanji, setPrintKanji] = useState<boolean>(true);
  const [printReadings, setPrintReadings] = useState<boolean>(true);
  const [printImage, setPrintImage] = useState<boolean>(true);
  const [printPracticeBoxes, setPrintPracticeBoxes] = useState<boolean>(true);

  // Kanji selection set (default all selected when opened)
  const [selectedHexes, setSelectedHexes] = useState<Set<string>>(
    () => new Set(kanjiList.map((k) => k.hex))
  );

  useEffect(() => {
    if (isOpen) {
      setSelectedHexes(new Set(kanjiList.map((k) => k.hex)));
      if (isEn) {
        let active = true;
        preloadEnglishMeanings().then(() => {
          if (active) setEnLoadedTick((n) => n + 1);
        });
        return () => {
          active = false;
        };
      }
    }
  }, [isOpen, kanjiList, isEn]);

  if (!isOpen) return null;

  const toggleKanji = (hex: string) => {
    setSelectedHexes((prev) => {
      const next = new Set(prev);
      if (next.has(hex)) {
        next.delete(hex);
      } else {
        next.add(hex);
      }
      return next;
    });
  };

  const selectAllKanji = () => {
    setSelectedHexes(new Set(kanjiList.map((k) => k.hex)));
  };

  const deselectAllKanji = () => {
    setSelectedHexes(new Set());
  };

  const printableList = kanjiList.filter((k) => selectedHexes.has(k.hex));

  const handlePrint = () => {
    if (printableList.length === 0) {
      if (showToast) showToast(t('print.errNoKanji'), 'error');
      return;
    }
    if (!printStt && !printKanji && !printReadings && !printImage && !printPracticeBoxes) {
      if (showToast) showToast(t('print.errNoCols'), 'error');
      return;
    }
    window.print();
  };

  const currentDate = new Date().toLocaleDateString(isEn ? 'en-US' : 'vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });

  return (
    <div
      className="kanji-print-modal-backdrop fixed inset-0 max-h-[100dvh] z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-2 sm:p-4 overflow-hidden overscroll-contain animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="kanji-print-modal-dialog bg-white dark:bg-[#131c2e] rounded-xl sm:rounded-2xl shadow-2xl w-full max-w-5xl max-h-full sm:max-h-[92dvh] min-h-0 flex flex-col overflow-hidden border border-slate-200 dark:border-slate-700/80"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Clean Light Modal Header */}
        <div className="kanji-print-modal-header px-4 sm:px-6 py-3.5 sm:py-4 bg-white dark:bg-[#131c2e] border-b border-slate-200/90 dark:border-slate-700/80 text-slate-800 dark:text-slate-100 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800/70 flex items-center justify-center text-teal-700 dark:text-teal-400 shrink-0">
              <Printer className="w-5 h-5 text-teal-700 dark:text-teal-400" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100 truncate">
                {t('print.modalTitle')}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                {t('print.modalSubtitle', { prefix: sourceLabel ? `${sourceLabel} · ` : '' })}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
            title={t('print.close')}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Kanji Selection Strip */}
        <div className="px-6 py-3 bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-700/80 space-y-2 shrink-0">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2">
              <span className="font-bold text-slate-700 dark:text-slate-200">{t('print.selectKanjiLabel')}</span>
              <span className="text-teal-800 dark:text-teal-300 font-semibold bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800/70 px-2 py-0.5 rounded-full text-[11px]">
                {t('print.selectedCount', { selected: printableList.length, total: kanjiList.length })}
              </span>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <button
                type="button"
                onClick={selectAllKanji}
                className="text-teal-700 dark:text-teal-400 hover:text-teal-900 dark:hover:text-teal-200 font-semibold underline cursor-pointer"
              >
                {t('print.selectAll')}
              </button>
              <span className="text-slate-300 dark:text-slate-600">·</span>
              <button
                type="button"
                onClick={deselectAllKanji}
                className="text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-100 font-semibold underline cursor-pointer"
              >
                {t('print.deselectAll')}
              </button>
            </div>
          </div>

          {/* Horizontally scrollable chip row */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
            {kanjiList.map((k) => {
              const isSelected = selectedHexes.has(k.hex);
              const hanViet = showHanViet ? k.detail?.hanViet : undefined;
              return (
                <button
                  key={k.hex}
                  type="button"
                  onClick={() => toggleKanji(k.hex)}
                  className={`px-2 py-1 rounded-xl border text-xs flex flex-col items-center justify-center transition-all cursor-pointer shrink-0 min-w-[38px] ${
                    isSelected
                      ? 'bg-teal-700 text-white border-teal-800 shadow-2xs font-bold'
                      : 'bg-white dark:bg-[#131c2e] text-slate-400 border-slate-200 dark:border-slate-700/80 hover:border-slate-300 dark:hover:border-slate-600 opacity-60'
                  }`}
                  title={t('print.chipTitle', {
                    action: isSelected ? t('print.chipActionDeselect') : t('print.chipActionSelect'),
                    kanji: k.kanji,
                  })}
                >
                  <span className="font-kanji text-sm leading-none">{k.kanji}</span>
                  {hanViet && (
                    <span className={`text-[8px] font-sans ${isSelected ? 'text-teal-100' : 'text-slate-400'}`}>
                      {hanViet}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Column Selection Toggles */}
        <div className="kanji-print-modal-controls px-6 py-2.5 bg-white dark:bg-[#131c2e] border-b border-slate-200 dark:border-slate-700/80 flex flex-wrap items-center justify-between gap-3 text-xs shrink-0">
          <div className="flex items-center gap-2">
            <span className="font-bold text-slate-700 dark:text-slate-200">{t('print.columnsLabel')}</span>
            <button
              type="button"
              onClick={() => {
                const allSelected =
                  printStt && printKanji && printReadings && printImage && printPracticeBoxes;
                setPrintStt(!allSelected);
                setPrintKanji(!allSelected);
                setPrintReadings(!allSelected);
                setPrintImage(!allSelected);
                setPrintPracticeBoxes(!allSelected);
              }}
              className="text-[11px] text-teal-700 dark:text-teal-400 hover:text-teal-900 dark:hover:text-teal-200 font-semibold underline cursor-pointer"
            >
              {printStt && printKanji && printReadings && printImage && printPracticeBoxes
                ? t('print.deselectAllCols')
                : t('print.selectAllCols')}
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-2 sm:gap-4">
            <button
              type="button"
              onClick={() => setPrintStt(!printStt)}
              className="inline-flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white cursor-pointer select-none"
            >
              {printStt ? <CheckSquare className="w-4 h-4 text-teal-700 dark:text-teal-400" /> : <Square className="w-4 h-4 text-slate-400" />}
              <span>{t('print.colStt')}</span>
            </button>
            <button
              type="button"
              onClick={() => setPrintKanji(!printKanji)}
              className="inline-flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white cursor-pointer select-none"
            >
              {printKanji ? <CheckSquare className="w-4 h-4 text-teal-700 dark:text-teal-400" /> : <Square className="w-4 h-4 text-slate-400" />}
              <span>{showHanViet ? t('print.colKanjiHv') : t('print.colKanjiOnly')}</span>
            </button>
            <button
              type="button"
              onClick={() => setPrintReadings(!printReadings)}
              className="inline-flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white cursor-pointer select-none"
            >
              {printReadings ? <CheckSquare className="w-4 h-4 text-teal-700 dark:text-teal-400" /> : <Square className="w-4 h-4 text-slate-400" />}
              <span>{t('print.colReadingsMeaning')}</span>
            </button>
            <button
              type="button"
              onClick={() => setPrintImage(!printImage)}
              className="inline-flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white cursor-pointer select-none"
            >
              {printImage ? <CheckSquare className="w-4 h-4 text-teal-700 dark:text-teal-400" /> : <Square className="w-4 h-4 text-slate-400" />}
              <span>{t('print.colStrokeImage')}</span>
            </button>
            <button
              type="button"
              onClick={() => setPrintPracticeBoxes(!printPracticeBoxes)}
              className="inline-flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white cursor-pointer select-none"
            >
              {printPracticeBoxes ? <CheckSquare className="w-4 h-4 text-teal-700 dark:text-teal-400" /> : <Square className="w-4 h-4 text-slate-400" />}
              <span>{t('print.colPracticeBoxes')}</span>
            </button>
          </div>
        </div>

        {/* Toolbar & Action summary */}
        <div className="kanji-print-modal-toolbar px-6 py-3 bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-700/80 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="text-xs text-slate-600 dark:text-slate-300">
            <Trans
              ns="tools"
              i18nKey="print.printSummary"
              values={{ count: printableList.length }}
              components={{
                bold: <strong className="text-slate-900 dark:text-slate-100 font-bold" />,
              }}
            />
          </div>
          <button
            type="button"
            onClick={handlePrint}
            disabled={printableList.length === 0}
            className="inline-flex items-center gap-2 px-5 py-2 bg-teal-700 hover:bg-teal-800 disabled:bg-slate-300 text-white text-xs font-bold rounded-xl transition-all shadow-xs hover:shadow-md disabled:cursor-not-allowed cursor-pointer active:scale-95"
          >
            <Printer className="w-4 h-4" />
            <span>{t('print.printBtn')}</span>
          </button>
        </div>

        {/* Scrollable Preview Sheet */}
        <div className="kanji-print-modal-scrollable flex-1 overflow-y-auto p-4 sm:p-6 bg-slate-100/60 dark:bg-slate-800 printable-sheet-container">
          <div className="kanji-print-paper-sheet bg-white dark:bg-[#131c2e] rounded-xl shadow-xs border border-slate-200 dark:border-slate-700/80 overflow-hidden p-6 printable-sheet-content">
            {/* Header for print preview */}
            <div className="border-b-2 border-slate-900 pb-3 mb-4 flex items-center justify-between">
              <div>
                <h1 className="text-base sm:text-lg font-black tracking-tight text-slate-900 dark:text-slate-100 uppercase">
                  {t('print.sheetTitle')}
                </h1>
                <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5">
                  {showHanViet ? t('print.sheetSubtitleHv') : t('print.sheetSubtitle')}
                </p>
              </div>
              <div className="text-right text-[11px] text-slate-600 dark:text-slate-300">
                <div>{t('print.printDate')} <strong className="text-slate-900 dark:text-slate-100">{currentDate}</strong></div>
                <div>{t('print.totalLabel')} <strong className="text-slate-900 dark:text-slate-100">{t('print.charUnit', { count: printableList.length })}</strong></div>
              </div>
            </div>

            {printableList.length === 0 ? (
              <div className="py-12 text-center text-slate-400 text-xs">
                {t('print.emptySelection')}
              </div>
            ) : (
              <table className="w-full border-collapse border border-slate-400 text-xs">
                <thead>
                  <tr className="bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 font-bold border-b border-slate-400 text-center">
                    {printStt && <th className="p-2 border-r border-slate-300 dark:border-slate-600 w-12">{t('print.thStt')}</th>}
                    {printKanji && <th className="p-2 border-r border-slate-300 dark:border-slate-600 w-32">{showHanViet ? t('print.thKanjiHv') : t('print.thKanjiOnly')}</th>}
                    {printReadings && <th className="p-2 border-r border-slate-300 dark:border-slate-600 text-left">{t('print.thReadingsMeaning')}</th>}
                    {printImage && <th className="p-2 border-r border-slate-300 dark:border-slate-600 w-28">{t('print.thStrokeOrder')}</th>}
                    {printPracticeBoxes && <th className="p-2 w-48">{t('print.thPracticeBoxes')}</th>}
                  </tr>
                </thead>
                <tbody>
                  {printableList.map((item, index) => {
                    const hiragana = getPrimaryHiragana(item.detail);
                    const onReadings = item.detail?.on || [];
                    const kunReadings = item.detail?.kun || [];
                    const meanings = isEn
                      ? getEnglishMeaningsSync(item.kanji) || []
                      : item.detail?.meanings || [];
                    const hanViet = showHanViet ? item.detail?.hanViet || '' : '';
                    const jlpt = item.detail?.jlpt;

                    return (
                      <tr key={item.hex || index} className="border-b border-slate-300 dark:border-slate-600">
                        {printStt && (
                          <td className="p-2 border-r border-slate-300 dark:border-slate-600 text-center font-bold text-slate-500 dark:text-slate-400 align-middle">
                            {index + 1}
                          </td>
                        )}
                        {printKanji && (
                          <td className="p-2 border-r border-slate-300 dark:border-slate-600 text-center align-middle">
                            <div className="font-kanji text-2xl font-black text-slate-900 dark:text-slate-100 leading-none">
                              {item.kanji}
                            </div>
                            {hiragana && <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">{hiragana}</div>}
                            {hanViet && (
                              <div className="text-[10px] font-extrabold text-slate-800 dark:text-slate-100 mt-1 uppercase">
                                {hanViet}
                              </div>
                            )}
                            {jlpt && (
                              <span className="inline-block mt-1 px-1.5 py-0.2 text-[9px] font-bold border border-slate-300 dark:border-slate-600 rounded text-slate-600 dark:text-slate-300">
                                {jlpt}
                              </span>
                            )}
                          </td>
                        )}
                        {printReadings && (
                          <td className="p-2 border-r border-slate-300 dark:border-slate-600 align-middle text-slate-700 dark:text-slate-200">
                            <div className="space-y-1">
                              {onReadings.length > 0 && (
                                <div>
                                  <strong className="text-slate-900 dark:text-slate-100">On: </strong>
                                  {onReadings.map((r, i) => (
                                    <span key={i} className="mr-1">
                                      {r} <span className="text-slate-500 dark:text-slate-400 text-[10px]">({katakanaToHiragana(r)})</span>
                                    </span>
                                  ))}
                                </div>
                              )}
                              {kunReadings.length > 0 && (
                                <div>
                                  <strong className="text-slate-900 dark:text-slate-100">Kun: </strong>
                                  <span className="font-kanji">{kunReadings.join(', ')}</span>
                                </div>
                              )}
                              {meanings.length > 0 && (
                                <div className="font-medium text-slate-900 dark:text-slate-100 mt-1">
                                  <strong>{t('print.meaningPrefix')} </strong> {meanings.join('; ')}
                                </div>
                              )}
                            </div>
                          </td>
                        )}
                        {printImage && (
                          <td className="p-2 border-r border-slate-300 dark:border-slate-600 text-center align-middle bg-white dark:bg-[#131c2e]">
                            <div className="w-18 h-18 mx-auto border border-slate-200 dark:border-slate-700/80 rounded p-1 flex items-center justify-center bg-white dark:bg-[#131c2e]">
                              <KanjiSvgView
                                svgUrl={item.svgUrl}
                                kanji={item.kanji}
                                className="w-full h-full object-contain"
                              />
                            </div>
                          </td>
                        )}
                        {printPracticeBoxes && (
                          <td className="p-2 text-center align-middle">
                            <div className="inline-flex items-center gap-1 justify-center">
                              {/* Watermark trace box */}
                              <div className="relative w-8 h-8 border border-slate-400 flex items-center justify-center bg-white dark:bg-[#131c2e]">
                                <span className="font-kanji text-base text-slate-200 font-normal select-none">
                                  {item.kanji}
                                </span>
                              </div>
                              {[1, 2, 3].map((b) => (
                                <div
                                  key={b}
                                  className="relative w-8 h-8 border border-slate-400 flex items-center justify-center bg-white dark:bg-[#131c2e]"
                                >
                                  <div className="absolute inset-x-0 top-1/2 border-t border-dashed border-slate-300 dark:border-slate-600 pointer-events-none" />
                                  <div className="absolute inset-y-0 left-1/2 border-l border-dashed border-slate-300 dark:border-slate-600 pointer-events-none" />
                                </div>
                              ))}
                            </div>
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* Modal Footer */}
        <div className="kanji-print-modal-footer px-6 py-3 bg-slate-50 dark:bg-slate-900 border-t border-slate-200 dark:border-slate-700/80 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 shrink-0">
          <span>{t('print.paperFormatFooter')}</span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 text-slate-800 dark:text-slate-100 font-semibold rounded-xl transition-colors cursor-pointer"
          >
            {t('print.close')}
          </button>
        </div>
      </div>
    </div>
  );
};
