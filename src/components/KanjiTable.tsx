import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Copy,
  CheckCheck,
  RefreshCw,
  Download,
  Volume2,
  PlayCircle,
  RotateCcw,
  Repeat1,
  Repeat,
  Info,
  X
} from 'lucide-react';
import { KanjiItem, CopyStatus } from '../types/kanji';
import { speakJapanese } from '../utils/speech';
import { getJlptBadgeClass } from '../utils/colorUtils';
import { getPrimaryHiragana } from '../utils/kanji';
import { cleanMeaningsList, cleanReadingsList, isPlaceholderKanjiText } from '../utils/kanjiApi';
import { useLocale } from '../context/LocaleContext';
import { getEnglishMeaningsSync, preloadEnglishMeanings } from '../services/kanjiEnService';
import { KanjiGridOverlay } from './KanjiGridOverlay';
import { KanjiSvgView } from './KanjiSvgView';

interface KanjiTableProps {
  kanjiList: KanjiItem[];
  copyStatus: Record<string, CopyStatus>;
  showGrid?: boolean;
  showFurigana?: boolean;
  enrichingChars?: Record<string, boolean>;
  onCopyImage: (item: KanjiItem) => void;
  onDownloadPng: (item: KanjiItem) => void;
  onInspect: (item: KanjiItem) => void;
  onRemoveKanji?: (kanjiChar: string) => void;
  isCompareSelectionMode?: boolean;
  selectedCompareKanji?: string[];
  onToggleCompareKanji?: (kanjiChar: string) => void;
}

export const KanjiTable: React.FC<KanjiTableProps> = ({
  kanjiList,
  copyStatus,
  showGrid = false,
  showFurigana = false,
  enrichingChars = {},
  onCopyImage,
  onDownloadPng,
  onInspect,
  onRemoveKanji,
  isCompareSelectionMode = false,
  selectedCompareKanji = [],
  onToggleCompareKanji,
}) => {
  const { t } = useTranslation('tools');
  const { isEn, showHanViet } = useLocale();
  const [, setEnLoadedTick] = useState(0);
  const [animStateMap, setAnimStateMap] = useState<
    Record<string, { animKey: number; mode: 'off' | 'once' | 'infinite' }>
  >({});

  useEffect(() => {
    if (!isEn) return;
    let active = true;
    preloadEnglishMeanings().then(() => {
      if (active) setEnLoadedTick((n) => n + 1);
    });
    return () => {
      active = false;
    };
  }, [isEn]);

  const handleTogglePlayMode = (hex: string) => {
    setAnimStateMap((prev) => {
      const current = prev[hex] || { animKey: 0, mode: 'off' };
      let nextMode: 'off' | 'once' | 'infinite';
      if (current.mode === 'off') nextMode = 'once';
      else if (current.mode === 'once') nextMode = 'infinite';
      else nextMode = 'off';

      return {
        ...prev,
        [hex]: {
          animKey: current.animKey + 1,
          mode: nextMode,
        },
      };
    });
  };

  const renderReloadButton = (hex: string, mode: 'off' | 'once' | 'infinite') => {
    let icon = <RotateCcw className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />;
    let btnStyle = "bg-white dark:bg-[#131c2e] hover:bg-teal-50 dark:hover:bg-teal-950/60 text-slate-600 dark:text-slate-300 hover:text-teal-800 dark:hover:text-teal-300 border-slate-200 dark:border-slate-700/80 shadow-md hover:shadow-lg";
    let title = t('gridTable.playOnceTitle');

    if (mode === 'once') {
      icon = <Repeat1 className="w-3.5 h-3.5 text-white" />;
      btnStyle = "bg-teal-600 hover:bg-teal-700 text-white border-teal-700 shadow-md ring-2 ring-teal-300/60";
      title = t('gridTable.playLoopTitle');
    } else if (mode === 'infinite') {
      icon = <Repeat className="w-3.5 h-3.5 text-white animate-pulse" />;
      btnStyle = "bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-700 shadow-md ring-2 ring-emerald-300/60";
      title = t('gridTable.playOffTitle');
    }

    return (
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          handleTogglePlayMode(hex);
        }}
        className={`absolute -top-2 -right-2 z-10 p-1.5 rounded-full border transition-all cursor-pointer active:scale-90 hover:scale-110 ${btnStyle}`}
        title={title}
      >
        {icon}
      </button>
    );
  };

  return (
    <div className="space-y-4">
      {/* 1. MOBILE RESPONSIVE CARD VIEW (< 768px screens) */}
      <div className="md:hidden space-y-3.5">
        {kanjiList.map((item) => {
          const status = copyStatus[item.hex] || 'idle';
          const isCopied = status === 'copied';
          const isCopying = status === 'copying';
          const detail = item.detail;

          const cleanOn = cleanReadingsList(detail?.on);
          const cleanKun = cleanReadingsList(detail?.kun);
          const cleanMeanings = isEn
            ? getEnglishMeaningsSync(item.kanji) || []
            : cleanMeaningsList(detail?.meanings);
          const hasOn = cleanOn.length > 0;
          const hasKun = cleanKun.length > 0;
          const hasMeanings = cleanMeanings.length > 0;
          const isRowLoading = Boolean(enrichingChars[item.kanji]);
          const hasHanViet = Boolean(showHanViet && detail?.hanViet && !isPlaceholderKanjiText(detail.hanViet));
          const animState = animStateMap[item.hex] || { animKey: 0, mode: 'off' };

          return (
            <div
              key={`mobile-${item.hex}`}
              className="bg-white dark:bg-[#131c2e] rounded-xl border border-slate-200/90 dark:border-slate-700/80 shadow-2xs p-4 space-y-3 transition-all hover:border-teal-400 group"
            >
              {/* Header: STT, Hán-Việt & JLPT */}
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2.5">
                <div className="flex items-center gap-2">
                  {isCompareSelectionMode && onToggleCompareKanji && (
                    <input
                      type="checkbox"
                      checked={selectedCompareKanji.includes(item.kanji)}
                      onChange={() => onToggleCompareKanji(item.kanji)}
                      className="w-4 h-4 rounded text-teal-700 dark:text-teal-400 focus:ring-teal-500 cursor-pointer accent-teal-700 shrink-0"
                    />
                  )}
                  <span className="text-xs font-mono font-bold text-teal-800 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60 px-2 py-0.5 rounded-md">
                    #{item.id}
                  </span>
                  {hasHanViet && (
                    <span className="text-xs font-bold text-teal-900 dark:text-teal-200 bg-teal-50/80 dark:bg-teal-950/60 border border-teal-200/90 dark:border-teal-800/70 px-2 py-0.5 rounded-lg">
                      {detail!.hanViet}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1.5">
                  {detail?.jlpt && (
                    <span className={`text-[10px] px-2 py-0.5 rounded font-bold border ${getJlptBadgeClass(detail.jlpt)}`}>
                      {detail.jlpt}
                    </span>
                  )}
                  {detail?.strokeCount && (
                    <span className="text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 px-2 py-0.5 rounded font-medium">
                      {t('gridTable.strokesCount', { count: detail.strokeCount })}
                    </span>
                  )}
                  {onRemoveKanji && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onRemoveKanji(item.kanji);
                      }}
                      className="p-1 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer ml-1"
                      title={t('gridTable.removeTitle', { kanji: item.kanji })}
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>

              {/* Main Content: Kanji Graphic + Stroke Image + Details */}
              <div className="flex items-start gap-3.5">
                {/* Kanji Image Preview Box Wrapper */}
                <div className="relative inline-block shrink-0">
                  <div
                    onClick={() => onInspect(item)}
                    className="relative w-28 h-28 bg-white dark:bg-[#131c2e] rounded-xl border-2 border-slate-200/90 dark:border-slate-700/80 p-1.5 shadow-xs hover:border-teal-500 transition-all cursor-pointer flex items-center justify-center overflow-hidden group/img"
                    title={t('gridTable.inspectBoxTitle')}
                  >
                    {showGrid && <KanjiGridOverlay dashed={true} type="mi" />}
                    <KanjiSvgView
                      svgUrl={item.svgUrl}
                      kanji={item.kanji}
                      animKey={animState.animKey}
                      loopMode={animState.mode}
                      className="w-full h-full object-contain relative z-0"
                    />

                    <div className="absolute bottom-1 right-1 bg-white/90 dark:bg-[#131c2e] rounded-md p-0.5 shadow-2xs border border-slate-200 dark:border-slate-700/80 text-teal-700 dark:text-teal-400">
                      <PlayCircle className="w-3.5 h-3.5" />
                    </div>
                  </div>

                  {/* Nút Reload đặt NẰM BÊN NGOÀI ô nét vẽ (Góc trên bên phải) */}
                  {renderReloadButton(item.hex, animState.mode)}
                </div>

                {/* Text Metadata */}
                <div className="flex-1 min-w-0 space-y-1.5">
                  <div className="flex items-center gap-2">
                    <ruby
                      onClick={() => onInspect(item)}
                      className="font-kanji font-black text-3xl text-slate-900 dark:text-slate-100 leading-none cursor-pointer hover:text-teal-700 dark:hover:text-teal-300 transition-colors inline-flex flex-col items-start"
                      title={t('gridTable.inspectRubyTitle')}
                    >
                      {showFurigana && detail && getPrimaryHiragana(detail) && (
                        <rt className="text-[11px] font-semibold text-teal-700 dark:text-teal-400 select-none pb-0.5 tracking-normal">
                          {getPrimaryHiragana(detail)}
                        </rt>
                      )}
                      <span>{item.kanji}</span>
                    </ruby>
                    <button
                      onClick={() => speakJapanese(item.kanji)}
                      className="p-1 rounded-lg text-slate-400 hover:text-teal-700 dark:hover:text-teal-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                      title={t('gridTable.listenTitle')}
                    >
                      <Volume2 className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Meanings */}
                  {hasMeanings ? (
                    <p className="text-xs text-slate-700 dark:text-slate-200 font-medium line-clamp-2">
                      <strong className="text-slate-900 dark:text-slate-100">{t('gridTable.meaningLabel')}</strong> {cleanMeanings.join(', ')}
                    </p>
                  ) : isRowLoading ? (
                    <p className="text-[11px] text-slate-400 italic">{t('gridTable.loadingMeaning')}</p>
                  ) : null}

                  {/* Readings: On & Kun */}
                  <div className="flex flex-col gap-1 text-[11px] pt-0.5">
                    {hasOn ? (
                      <div className="flex items-center gap-1.5 truncate">
                        <span className="px-1.5 py-0.2 rounded font-bold text-[10px] text-blue-800 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/45 border border-blue-200 dark:border-blue-800/70 shrink-0">
                          On
                        </span>
                        <span className="text-slate-800 dark:text-slate-100 font-mono font-medium truncate">
                          {cleanOn.join(', ')}
                        </span>
                      </div>
                    ) : (
                      <div className="flex items-center gap-1.5 text-slate-400">
                        <span className="px-1.5 py-0.2 rounded text-[10px] bg-slate-100 dark:bg-slate-800">On</span>
                        <span className="italic text-[10px]">
                          {isRowLoading ? t('gridTable.loadingOn') : '—'}
                        </span>
                      </div>
                    )}

                    {hasKun ? (
                      <div className="flex items-center gap-1.5 truncate">
                        <span className="px-1.5 py-0.2 rounded font-bold text-[10px] text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800/70 shrink-0">
                          Kun
                        </span>
                        <span className="text-slate-800 dark:text-slate-100 font-mono font-medium truncate">
                          {cleanKun.join(', ')}
                        </span>
                      </div>
                    ) : (
                      <div className="flex items-center gap-1.5 text-slate-400">
                        <span className="px-1.5 py-0.2 rounded text-[10px] bg-slate-100 dark:bg-slate-800">Kun</span>
                        <span className="italic text-[10px]">
                          {isRowLoading ? t('gridTable.loadingKun') : '—'}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Action Buttons Row */}
              <div className="pt-1.5 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => onCopyImage(item)}
                  disabled={isCopying}
                  className={`w-full h-9 px-2.5 rounded-xl font-semibold text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer active:scale-95 shadow-2xs whitespace-nowrap border ${
                    isCopied
                      ? 'bg-emerald-600 text-white border-emerald-700 ring-2 ring-emerald-300/40 shadow-xs'
                      : isCopying
                      ? 'bg-teal-100 dark:bg-teal-900/50 text-teal-900 dark:text-teal-200 border-teal-200 dark:border-teal-800/70 cursor-wait'
                      : 'bg-teal-700 hover:bg-teal-800 text-white border-teal-800 shadow-teal-900/15 hover:shadow-xs'
                  }`}
                  title={t('gridTable.copyImageTitle')}
                >
                  {isCopied ? (
                    <>
                      <CheckCheck className="w-3.5 h-3.5 text-emerald-200 shrink-0" />
                      <span>{t('gridTable.copied')}</span>
                    </>
                  ) : isCopying ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin text-teal-200 shrink-0" />
                      <span>{t('gridTable.copying')}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 shrink-0" />
                      <span>{t('gridTable.copyImage')}</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* 2. TABLET & DESKTOP TABLE VIEW (md: >= 768px screens) */}
      <div className="hidden md:block overflow-x-auto rounded-2xl border border-slate-200/90 dark:border-slate-700/80 shadow-xs bg-white dark:bg-[#131c2e]">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50/80 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-700/80 text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider">
              {/* Cột 1: STT, Checkbox & JLPT */}
              <th scope="col" className="py-3.5 px-3 lg:px-4 w-20 text-center">
                {isCompareSelectionMode ? t('gridTable.colCompare') : t('gridTable.colIndex')}
              </th>
              {/* Cột 2: Chữ Kanji & Âm Hán-Việt */}
              <th scope="col" className="py-3.5 px-3 lg:px-5 w-40 text-center">
                {showHanViet ? t('gridTable.colKanjiHv') : t('gridTable.colKanjiOnly')}
              </th>
              {/* Cột 3: Hình ảnh thứ tự nét vẽ & Ý nghĩa */}
              <th scope="col" className="py-3.5 px-4 lg:px-6 min-w-[320px]">
                {t('gridTable.colStrokesMeaning')}
              </th>
              {/* Cột 4: Nút bấm Thao tác */}
              <th scope="col" className="py-3.5 px-4 lg:px-6 w-44 lg:w-48 text-center">
                {t('gridTable.colActions')}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
            {kanjiList.map((item) => {
              const status = copyStatus[item.hex] || 'idle';
              const isCopied = status === 'copied';
              const isCopying = status === 'copying';
              const detail = item.detail;

              const cleanOn = cleanReadingsList(detail?.on);
              const cleanKun = cleanReadingsList(detail?.kun);
              const cleanMeanings = isEn
                ? getEnglishMeaningsSync(item.kanji) || []
                : cleanMeaningsList(detail?.meanings);
              const hasOn = cleanOn.length > 0;
              const hasKun = cleanKun.length > 0;
              const hasMeanings = cleanMeanings.length > 0;
              const isRowLoading = Boolean(enrichingChars[item.kanji]);
              const hasHanViet = Boolean(showHanViet && detail?.hanViet && !isPlaceholderKanjiText(detail.hanViet));
              const animState = animStateMap[item.hex] || { animKey: 0, mode: 'off' };

              return (
                <tr
                  key={item.hex}
                  className={`transition-colors group ${
                    isCompareSelectionMode && selectedCompareKanji.includes(item.kanji)
                      ? 'bg-teal-50/60 dark:bg-teal-950/60 hover:bg-teal-50/80 dark:hover:bg-teal-950/60'
                      : 'hover:bg-slate-50/60 dark:hover:bg-slate-800/70'
                  }`}
                >
                  {/* Cột 1: STT, Checkbox & JLPT */}
                  <td className="py-4 px-3 lg:px-4 text-center">
                    <div className="flex flex-col items-center justify-center gap-1.5">
                      {isCompareSelectionMode && onToggleCompareKanji && (
                        <input
                          type="checkbox"
                          checked={selectedCompareKanji.includes(item.kanji)}
                          onChange={() => onToggleCompareKanji(item.kanji)}
                          className="w-4 h-4 rounded text-teal-700 dark:text-teal-400 focus:ring-teal-500 cursor-pointer accent-teal-700 mb-0.5"
                        />
                      )}
                      <span className="text-xs font-mono font-bold text-slate-400 group-hover:text-teal-700">
                        #{item.id}
                      </span>
                      {detail?.jlpt && (
                        <span className={`text-[10px] px-1.5 py-0.5 rounded border font-bold ${getJlptBadgeClass(detail.jlpt)}`}>
                          {detail.jlpt}
                        </span>
                      )}
                    </div>
                  </td>

                  {/* Cột 2: Chữ Kanji & Hán-Việt */}
                  <td className="py-4 px-3 lg:px-5 text-center">
                    <div className="flex flex-col items-center justify-center gap-1.5">
                      <div className="relative group/kanji flex items-center justify-center">
                        <ruby
                          onClick={() => onInspect(item)}
                          className="font-kanji font-black text-4xl lg:text-5xl text-slate-800 dark:text-slate-100 group-hover:text-teal-700 transition-colors cursor-pointer select-all drop-shadow-2xs leading-none inline-flex flex-col items-center"
                          title={t('gridTable.inspectCharTitle', { kanji: item.kanji })}
                        >
                          {showFurigana && detail && getPrimaryHiragana(detail) && (
                            <rt className="text-xs font-semibold text-teal-700 dark:text-teal-400 select-none pb-0.5 tracking-normal font-sans">
                              {getPrimaryHiragana(detail)}
                            </rt>
                          )}
                          <span>{item.kanji}</span>
                        </ruby>
                        <button
                          onClick={() => speakJapanese(item.kanji)}
                          className="opacity-0 group-hover/kanji:opacity-100 absolute -right-6 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-teal-700 dark:hover:text-teal-300 transition-opacity cursor-pointer"
                          title={t('gridTable.listenJpTitle')}
                        >
                          <Volume2 className="w-4 h-4" />
                        </button>
                      </div>

                      {/* Âm Hán-Việt nổi bật */}
                      {hasHanViet && (
                        <span className="text-xs font-bold text-teal-900 dark:text-teal-200 bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800/70 px-2.5 py-0.5 rounded-lg tracking-wide shadow-2xs">
                          {detail!.hanViet}
                        </span>
                      )}
                    </div>
                  </td>

                  {/* Cột 3: Hình ảnh nét vẽ & Âm đọc On/Kun, Nghĩa */}
                  <td className="py-4 px-4 lg:px-6">
                    <div className="flex items-center gap-4 lg:gap-5">
                      {/* KHUNG HÌNH ẢNH NÉT VẼ WRAPPER */}
                      <div className="relative inline-block shrink-0">
                        <div
                          onClick={() => onInspect(item)}
                          className="relative w-24 h-24 lg:w-28 lg:h-28 bg-white dark:bg-[#131c2e] rounded-xl border-2 border-slate-200/90 dark:border-slate-700/80 p-1.5 shadow-xs hover:shadow-md hover:border-teal-500 transition-all cursor-pointer group/img flex items-center justify-center overflow-hidden"
                          title={t('gridTable.inspectBoxTitle')}
                        >
                          {/* Lưới ô chữ nét đứt mảnh tinh tế */}
                          {showGrid && <KanjiGridOverlay dashed={true} type="mi" />}

                          <KanjiSvgView
                            svgUrl={item.svgUrl}
                            kanji={item.kanji}
                            animKey={animState.animKey}
                            loopMode={animState.mode}
                            className="w-full h-full object-contain transform group-hover/img:scale-105 transition-transform relative z-0"
                          />

                          <div className="absolute inset-0 bg-slate-900/10 opacity-0 group-hover/img:opacity-100 flex items-center justify-center transition-opacity rounded-2xl backdrop-blur-2xs">
                            <span className="bg-white/95 dark:bg-[#131c2e] text-slate-800 dark:text-slate-100 font-bold text-xs px-2 py-0.5 rounded-lg shadow-sm flex items-center gap-1 border border-slate-200 dark:border-slate-700/80">
                              <Info className="w-3.5 h-3.5 text-teal-600" /> {t('gridTable.detailLabel')}
                            </span>
                          </div>
                        </div>

                        {/* Nút Reload phát lại nét vẽ (nằm BÊN NGOÀI ô nét vẽ góc trên bên phải) */}
                        {renderReloadButton(item.hex, animState.mode)}
                      </div>

                      {/* Chi tiết: Âm On, Âm Kun, Nghĩa tiếng Việt & Số nét */}
                      <div className="space-y-1.5 flex-1 min-w-0">
                        {/* Hàng 1: Số nét & Bộ thủ */}
                        <div className="flex items-center gap-2 flex-wrap">
                          {detail?.strokeCount ? (
                            <span className="text-[11px] bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 px-2 py-0.5 rounded-md font-semibold">
                              {t('gridTable.strokesCount', { count: detail.strokeCount })}
                            </span>
                          ) : null}
                          {detail?.radical && (
                            <span className="text-[11px] bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 px-2 py-0.5 rounded-md font-medium">
                              {t('gridTable.radicalPrefix', { radical: detail.radical })}
                            </span>
                          )}
                        </div>

                        {/* Hàng 2: Âm On & Âm Kun chuẩn Katakana / Hiragana */}
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          {hasOn ? (
                            <div className="inline-flex items-center gap-1 bg-blue-50/70 dark:bg-blue-950/45 border border-blue-200 dark:border-blue-800/70 px-2 py-0.5 rounded-lg">
                              <span className="font-bold text-[10px] text-blue-800 dark:text-blue-300">On:</span>
                              <span className="text-blue-900 dark:text-blue-100 font-mono font-medium">
                                {cleanOn.join(', ')}
                              </span>
                            </div>
                          ) : (
                            <div className="inline-flex items-center gap-1 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 px-2 py-0.5 rounded-lg text-slate-400 text-xs">
                              <span className="font-bold text-[10px]">On:</span>
                              <span className="italic text-[11px]">
                                {isRowLoading ? t('gridTable.loadingShort') : '—'}
                              </span>
                            </div>
                          )}

                          {hasKun ? (
                            <div className="inline-flex items-center gap-1 bg-emerald-50/70 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800/70 px-2 py-0.5 rounded-lg">
                              <span className="font-bold text-[10px] text-emerald-800 dark:text-emerald-300">Kun:</span>
                              <span className="text-emerald-900 dark:text-emerald-200 font-mono font-medium">
                                {cleanKun.join(', ')}
                              </span>
                            </div>
                          ) : (
                            <div className="inline-flex items-center gap-1 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 px-2 py-0.5 rounded-lg text-slate-400 text-xs">
                              <span className="font-bold text-[10px]">Kun:</span>
                              <span className="italic text-[11px]">
                                {isRowLoading ? t('gridTable.loadingShort') : '—'}
                              </span>
                            </div>
                          )}
                        </div>

                        {/* Hàng 3: Nghĩa */}
                        {hasMeanings ? (
                          <p className="text-xs font-semibold text-slate-700 dark:text-slate-200 leading-snug line-clamp-2">
                            {t('gridTable.meaningLabel')} <span className="text-slate-900 dark:text-slate-100 font-bold">{cleanMeanings.join(', ')}</span>
                          </p>
                        ) : isRowLoading ? (
                          <p className="text-xs italic text-slate-400">{t('gridTable.loadingMeaning')}</p>
                        ) : null}
                      </div>
                    </div>
                  </td>

                  {/* Cột 4: Thao tác Sao chép ảnh & Xem hoạt ảnh */}
                  <td className="py-4 px-4 lg:px-6 text-center">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <button
                        type="button"
                        onClick={() => onCopyImage(item)}
                        disabled={isCopying}
                        className={`w-full sm:w-36 lg:w-40 h-9 inline-flex items-center justify-center gap-1.5 px-3 rounded-xl font-semibold text-xs transition-all cursor-pointer active:scale-95 shadow-2xs border ${
                          isCopied
                            ? 'bg-emerald-600 text-white border-emerald-700 shadow-emerald-500/20 ring-2 ring-emerald-300/40'
                            : isCopying
                            ? 'bg-teal-100 dark:bg-teal-900/50 text-teal-900 dark:text-teal-200 border-teal-200 dark:border-teal-800/70 cursor-wait'
                            : 'bg-teal-700 hover:bg-teal-800 text-white border-teal-800 shadow-teal-900/15 hover:shadow-xs'
                        }`}
                        title={t('gridTable.copyImageCanvasTitle')}
                      >
                        {isCopied ? (
                          <>
                            <CheckCheck className="w-4 h-4 text-emerald-200" />
                            <span>{t('gridTable.copiedLong')}</span>
                          </>
                        ) : isCopying ? (
                          <>
                            <RefreshCw className="w-4 h-4 animate-spin text-teal-200" />
                            <span>{t('gridTable.exporting')}</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-4 h-4" />
                            <span>{t('gridTable.copyImage')}</span>
                          </>
                        )}
                      </button>

                      <div className="flex items-center gap-1.5 w-full justify-center">
                        <button
                          type="button"
                          onClick={() => onDownloadPng(item)}
                          className="h-8 inline-flex items-center gap-1.5 px-3 text-xs text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700/80 rounded-xl transition-all cursor-pointer font-semibold shadow-2xs hover:shadow-xs active:scale-95 whitespace-nowrap"
                          title={t('gridTable.downloadPngTitle')}
                        >
                          <Download className="w-3.5 h-3.5 text-slate-600 dark:text-slate-300 shrink-0" />
                          <span>{t('gridTable.downloadBtn')}</span>
                        </button>

                        {onRemoveKanji && (
                          <button
                            type="button"
                            onClick={() => onRemoveKanji(item.kanji)}
                            className="h-8 w-8 inline-flex items-center justify-center text-slate-400 hover:text-red-600 bg-slate-50 dark:bg-slate-900 hover:bg-red-50 border border-slate-200 dark:border-slate-700/80 hover:border-red-200 rounded-xl transition-all cursor-pointer shadow-2xs active:scale-95 shrink-0"
                            title={t('gridTable.removeTitle', { kanji: item.kanji })}
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
