import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
  Search,
  LayoutGrid,
  Table as TableIcon,
  Grid,
  Camera,
  ArrowUp,
  Plus,
  X,
  Languages,
  FileText,
  Edit3,
  ChevronDown,
  ChevronUp,
  Check,
  Columns3,
  ArrowRight,
  Printer,
  SlidersHorizontal,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useKanji } from '../context/KanjiContext';
import { useLocale } from '../context/LocaleContext';
import { getEnglishMeaningsSync, preloadEnglishMeanings } from '../services/kanjiEnService';
import { KanjiTable } from './KanjiTable';
import { KanjiGrid } from './KanjiGrid';
import { KanjiQuickBar } from './KanjiQuickBar';
import { KanjiPrintModal } from './KanjiPrintModal';
import { useJapaneseIme } from '../utils/useJapaneseIme';
import { ImeCandidatePopover } from './ImeCandidatePopover';
import { isKanjiChar, getPrimaryHiragana } from '../utils/kanji';
import { getKanjiInfo } from '../data/kanjiDictionary';

export const KanjiStrokesView: React.FC = () => {
  const navigate = useNavigate();
  const { isEn, toLocalePath, t, plural } = useLocale();
  const [enReady, setEnReady] = useState(false);

  useEffect(() => {
    if (!isEn) return;
    let mounted = true;
    preloadEnglishMeanings().then(() => { if (mounted) setEnReady(true); }).catch(() => {});
    return () => { mounted = false; };
  }, [isEn]);
  const {
    inputText,
    setInputText,
    extractedKanjiList,
    mergedKanjiList,
    handleInspectKanji,
    inspectedKanji,
    copyStatus,
    includeGrid,
    setIncludeGrid,
    showListFurigana,
    handleCopyImage,
    handleDownloadPng,
    setIsScannerOpen,
    setIsGoogleDocsExporterOpen,
    handleSelectRecentKanji,
    handleRemoveKanjiFromList,
    selectedCompareKanji,
    toggleCompareKanji,
    clearCompareKanji,
    isCompareSelectionMode,
    setIsCompareSelectionMode,
    enrichingChars,
  } = useKanji();

  const [isTextContainerExpanded, setIsTextContainerExpanded] = useState<boolean>(true);
  const [isEditingSourceText, setIsEditingSourceText] = useState<boolean>(false);
  const [editableText, setEditableText] = useState<string>(inputText);

  useEffect(() => {
    setEditableText(inputText);
  }, [inputText]);

  const [searchFilter, setSearchFilter] = useState<string>('');
  const [searchImeMode, setSearchImeMode] = useState<boolean>(true);
  const searchIme = useJapaneseIme<HTMLInputElement>({
    value: searchFilter,
    onChange: setSearchFilter,
    mode: searchImeMode ? 'kanji' : 'off',
  });

  const [quickInput, setQuickInput] = useState<string>('');
  const [quickImeMode, setQuickImeMode] = useState<boolean>(true);
  const quickIme = useJapaneseIme<HTMLInputElement>({
    value: quickInput,
    onChange: setQuickInput,
    mode: quickImeMode ? 'kanji' : 'off',
  });

  const [viewMode, setViewMode] = useState<'table' | 'grid'>('table');
  const [isPrintModalOpen, setIsPrintModalOpen] = useState<boolean>(false);
  const [isToolbarOutOfView, setIsToolbarOutOfView] = useState<boolean>(false);
  const [isFloatingPanelOpen, setIsFloatingPanelOpen] = useState<boolean>(false);

  const toolbarSentinelRef = useRef<HTMLDivElement | null>(null);
  const floatingPanelRef = useRef<HTMLDivElement | null>(null);

  const filteredKanjiList = useMemo(() => {
    if (!searchFilter.trim()) return mergedKanjiList;
    const q = searchFilter.trim().toLowerCase();
    return mergedKanjiList.filter(
      (item) =>
        item.kanji.includes(q) ||
        item.hex.includes(q) ||
        item.id.toString() === q ||
        (!isEn && item.detail?.hanViet.toLowerCase().includes(q)) ||
        item.detail?.jlpt?.toLowerCase() === q ||
        item.detail?.meanings.some((m) => m.toLowerCase().includes(q)) ||
        (isEn && enReady && getEnglishMeaningsSync(item.kanji).some((m) => m.toLowerCase().includes(q))) ||
        item.detail?.on?.some((o) => o.toLowerCase().includes(q)) ||
        item.detail?.kun?.some((k) => k.toLowerCase().includes(q))
    );
  }, [mergedKanjiList, searchFilter, isEn, enReady]);

  const activeSearchKanji = useMemo(() => {
    const text = `${searchFilter} ${quickInput}`;
    const chars = Array.from(text).filter((c) => isKanjiChar(c));
    const uniqueChars = Array.from(new Set(chars));
    return uniqueChars.map((char) => {
      const match = mergedKanjiList.find((k) => k.kanji === char);
      const detail = match?.detail || getKanjiInfo(char);
      const enFirst = isEn ? getEnglishMeaningsSync(char)[0] || '' : '';
      return {
        kanji: char,
        hiragana: getPrimaryHiragana(detail),
        hanViet: isEn ? '' : detail?.hanViet || '',
        meaning: isEn ? enFirst : detail?.meanings?.[0] || '',
      };
    });
  }, [searchFilter, quickInput, mergedKanjiList, isEn]);

  const handleQuickAdd = () => {
    if (!quickInput.trim()) return;
    setInputText((prev) => (prev ? `${prev} ${quickInput.trim()}` : quickInput.trim()));
    setQuickInput('');
  };

  const handleScrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Detect when inline toolbar scrolls past the sticky header
  useEffect(() => {
    const sentinel = toolbarSentinelRef.current;
    if (!sentinel) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        const outOfView = !entry.isIntersecting && entry.boundingClientRect.top < 80;
        setIsToolbarOutOfView(outOfView);
        if (!outOfView) {
          setIsFloatingPanelOpen(false);
        }
      },
      {
        rootMargin: '-68px 0px 0px 0px',
        threshold: 0,
      }
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, []);

  // Close IME popovers when switching between inline and floating toolbar
  useEffect(() => {
    searchIme.closeIme();
    quickIme.closeIme();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isFloatingPanelOpen]);

  // Close expanded floating panel on outside click or Escape key
  useEffect(() => {
    if (!isFloatingPanelOpen) return;

    const handlePointerDown = (e: MouseEvent) => {
      if (
        floatingPanelRef.current &&
        !floatingPanelRef.current.contains(e.target as Node)
      ) {
        setIsFloatingPanelOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || e.defaultPrevented) return;
      if (
        inspectedKanji ||
        isPrintModalOpen ||
        searchIme.imeState.isOpen ||
        quickIme.imeState.isOpen
      ) {
        return;
      }
      e.preventDefault();
      setIsFloatingPanelOpen(false);
    };

    document.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [
    isFloatingPanelOpen,
    inspectedKanji,
    isPrintModalOpen,
    searchIme.imeState.isOpen,
    quickIme.imeState.isOpen,
  ]);

  const hasActiveFilterOrMode =
    Boolean(searchFilter.trim()) || isCompareSelectionMode || Boolean(quickInput.trim());

  const renderToolbarContent = (isFloating: boolean) => {
    const isActiveInputs = isFloating ? isFloatingPanelOpen : !isFloatingPanelOpen;

    return (
      <>
        {/* Top row: Status info + Quick Scan + Scroll to top (+ Collapse in floating mode) */}
        <div className="flex items-center justify-between gap-2 text-xs border-b border-slate-100 dark:border-slate-800 pb-2">
          <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
            <span className="font-bold text-slate-800 dark:text-slate-100 truncate">
              <span className="sm:hidden">
                {isEn ? `Kanji Strokes (${filteredKanjiList.length})` : `Tra cứu nét vẽ (${filteredKanjiList.length})`}
              </span>
              <span className="hidden sm:inline">
                {isEn
                  ? `Kanji Strokes (${filteredKanjiList.length}/${extractedKanjiList.length})`
                  : `Tra cứu nét vẽ (${filteredKanjiList.length}/${extractedKanjiList.length})`}
              </span>
            </span>
            {extractedKanjiList.length > 0 && (
              <span className="text-[10px] bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300 font-semibold px-2 py-0.5 rounded-full border border-teal-200 dark:border-teal-800/70 shrink-0 tabular-nums">
                {extractedKanjiList.length} {plural(extractedKanjiList.length, 'char', 'chars', 'chữ')}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                if (isFloating) setIsFloatingPanelOpen(false);
                setIsScannerOpen(true);
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] sm:text-xs font-semibold text-teal-800 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/50 border border-teal-200 dark:border-teal-800/70 rounded-xl transition-all cursor-pointer shadow-2xs min-h-[30px] sm:min-h-[32px] whitespace-nowrap"
              title={isEn ? 'Scan Kanji from an image or clipboard' : 'Quét chữ Kanji từ ảnh hoặc dán ảnh chụp màn hình'}
            >
              <Camera className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
              <span className="hidden sm:inline">{isEn ? 'OCR Scan' : 'Quét ảnh (OCR)'}</span>
              <span className="sm:hidden">{isEn ? 'Scan' : 'Quét ảnh'}</span>
            </button>

            <button
              type="button"
              onClick={handleScrollToTop}
              className="p-1 sm:p-1.5 text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors cursor-pointer min-h-[30px] min-w-[30px] flex items-center justify-center"
              title={isEn ? 'Scroll to top' : 'Cuộn lên đầu trang'}
              aria-label={isEn ? 'Scroll to top' : 'Cuộn lên đầu trang'}
            >
              <ArrowUp className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </button>

            {isFloating && (
              <button
                type="button"
                onClick={() => setIsFloatingPanelOpen(false)}
                className="inline-flex items-center gap-1 px-2 py-1 text-slate-600 dark:text-slate-300 hover:text-teal-800 dark:hover:text-teal-300 hover:bg-teal-50 dark:hover:bg-teal-950/60 border border-slate-200 dark:border-slate-700/80 rounded-xl transition-colors cursor-pointer min-h-[30px] sm:min-h-[32px] text-[11px] font-semibold whitespace-nowrap"
                title={isEn ? 'Collapse filters (Esc)' : 'Thu gọn khung lọc (Esc)'}
                aria-label={isEn ? 'Collapse filters' : 'Thu gọn khung lọc'}
              >
                <X className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{isEn ? 'Collapse' : 'Thu gọn'}</span>
              </button>
            )}
          </div>
        </div>

        {/* Live Ruby Furigana preview for Kanji typed in search or quick add */}
        {activeSearchKanji.length > 0 && (
          <div className="flex items-center gap-2 overflow-x-auto py-1 px-2.5 bg-teal-50/70 dark:bg-teal-950/60 border border-teal-200/80 dark:border-teal-800/70 rounded-xl text-xs transition-all">
            <span className="text-[10px] sm:text-[11px] font-semibold text-teal-900 dark:text-teal-200 shrink-0 flex items-center gap-1">
              <Languages className="w-3 h-3 text-teal-700 dark:text-teal-400" />
              {isEn ? 'Reading:' : 'Phiên âm:'}
            </span>
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
              {activeSearchKanji.map((item) => (
                <div
                  key={item.kanji}
                  onClick={() => handleSelectRecentKanji(item.kanji)}
                  className="inline-flex flex-col items-center gap-0.5 bg-white dark:bg-[#131c2e] px-2 py-0.5 rounded-xl border border-teal-200 dark:border-teal-800/70 shadow-2xs cursor-pointer hover:border-teal-400 hover:bg-teal-50/50 dark:hover:bg-teal-950/60 transition-colors"
                  title={isEn ? 'Click to view stroke animation' : 'Nhấp để xem hoạt ảnh nét vẽ'}
                >
                  <ruby className="font-kanji font-bold text-sm sm:text-base text-slate-900 dark:text-slate-100 leading-none inline-flex flex-col items-center">
                    {item.hiragana && (
                      <rt className="text-[9px] font-semibold text-teal-700 dark:text-teal-400 font-sans pb-0.5 select-none">
                        {item.hiragana}
                      </rt>
                    )}
                    <span>{item.kanji}</span>
                  </ruby>
                  <span className="text-[8px] sm:text-[9px] font-bold text-emerald-800 dark:text-emerald-300 bg-emerald-50/90 dark:bg-emerald-950/50 border border-emerald-200/80 dark:border-emerald-800/70 px-1 py-0.2 rounded leading-tight max-w-[85px] truncate">
                    {item.meaning
                      ? `${item.hanViet ? `${item.hanViet}: ` : ''}${item.meaning}`
                      : item.hanViet}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Search Filter and Quick Add boxes */}
        <div className="space-y-2.5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {/* Column 1: Lọc chữ Hán */}
            <div className="relative w-full">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                ref={isActiveInputs ? searchIme.inputRef : undefined}
                tabIndex={isActiveInputs ? undefined : -1}
                type="text"
                value={searchFilter}
                onChange={searchIme.handleChange}
                onKeyDown={searchIme.handleKeyDown}
                placeholder={
                  isEn
                    ? 'Filter Kanji (romaji + Space), On, Kun, English meaning...'
                    : 'Lọc chữ Hán (gõ romaji + Space chọn Kanji), Hán-Việt, On, Kun...'
                }
                className="w-full pl-9 pr-18 h-10 text-[12px]! bg-slate-50 dark:bg-slate-900 hover:bg-slate-100/70 dark:hover:bg-slate-800 focus:bg-white dark:focus:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700/80 focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-700 transition-all font-medium shadow-inner"
              />
              <div className="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setSearchImeMode(!searchImeMode)}
                  className={`px-1.5 py-0.5 rounded text-[10px] font-bold transition-all cursor-pointer ${
                    searchImeMode
                      ? 'bg-teal-700 text-white shadow-2xs'
                      : 'bg-slate-200 dark:bg-slate-700 text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
                  }`}
                  title={
                    searchImeMode
                      ? 'IME đang Bật (gõ romaji rồi bấm Space chọn Kanji)'
                      : 'IME đang Tắt (tìm kiếm thường)'
                  }
                >
                  IME
                </button>
                {searchFilter && (
                  <button
                    type="button"
                    onClick={() => setSearchFilter('')}
                    className="p-1 text-slate-400 hover:text-slate-600 rounded-full cursor-pointer"
                    title="Xóa bộ lọc"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {isActiveInputs && searchIme.imeState.isOpen && (
                <ImeCandidatePopover
                  candidates={searchIme.imeState.candidates}
                  selectedIndex={searchIme.imeState.selectedIndex}
                  onSelectCandidate={searchIme.commitCandidate}
                  onClose={searchIme.closeIme}
                  reading={searchIme.imeState.reading}
                  position={searchIme.imeState.position}
                  isLoading={searchIme.imeState.isLoading}
                />
              )}
            </div>

            {/* Column 2: Thêm Kanji nhanh */}
            <div className="flex items-center gap-1.5 w-full">
              <div className="relative flex-1">
                <input
                  ref={isActiveInputs ? quickIme.inputRef : undefined}
                  tabIndex={isActiveInputs ? undefined : -1}
                  type="text"
                  value={quickInput}
                  onChange={quickIme.handleChange}
                  onKeyDown={(e) => {
                    if (!quickIme.imeState.isOpen && e.key === 'Enter') {
                      handleQuickAdd();
                    } else {
                      quickIme.handleKeyDown(e);
                    }
                  }}
                  placeholder={isEn ? '+ Add Kanji (romaji + Space)...' : '+ Thêm chữ Kanji (gõ romaji + Space)...'}
                  className="w-full px-3.5 pr-18 h-10 text-[12px]! bg-slate-50 dark:bg-slate-900 hover:bg-slate-100/70 dark:hover:bg-slate-800 focus:bg-white dark:focus:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700/80 focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-700 transition-all font-medium shadow-inner"
                />
                <div className="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setQuickImeMode(!quickImeMode)}
                    className={`px-1.5 py-0.5 rounded text-[10px] font-bold transition-all cursor-pointer ${
                      quickImeMode
                        ? 'bg-teal-700 text-white shadow-2xs'
                        : 'bg-slate-200 dark:bg-slate-700 text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
                    }`}
                    title={quickImeMode ? (isEn ? 'IME is ON' : 'IME đang Bật') : (isEn ? 'IME is OFF' : 'IME Tắt')}
                  >
                    IME
                  </button>
                  {quickInput && (
                    <button
                      type="button"
                      onClick={() => setQuickInput('')}
                      className="p-1 text-slate-400 hover:text-slate-600 rounded-full cursor-pointer"
                      title={t('common.clear')}
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {isActiveInputs && quickIme.imeState.isOpen && (
                  <ImeCandidatePopover
                    candidates={quickIme.imeState.candidates}
                    selectedIndex={quickIme.imeState.selectedIndex}
                    onSelectCandidate={quickIme.commitCandidate}
                    onClose={quickIme.closeIme}
                    reading={quickIme.imeState.reading}
                    position={quickIme.imeState.position}
                    isLoading={quickIme.imeState.isLoading}
                  />
                )}
              </div>
              <button
                type="button"
                onClick={handleQuickAdd}
                disabled={!quickInput.trim()}
                className="h-10 px-4 text-xs sm:text-[13px] font-bold text-white bg-teal-700 hover:bg-teal-800 disabled:bg-slate-100 disabled:text-slate-400 disabled:border-slate-200 border border-teal-800 rounded-xl transition-all cursor-pointer disabled:cursor-not-allowed shadow-2xs hover:shadow-xs active:scale-95 flex items-center justify-center gap-1.5 shrink-0"
                title={isEn ? 'Add Kanji to list' : 'Thêm ngay chữ này vào danh sách tra cứu'}
              >
                <Plus className="w-4 h-4" />
                <span>{isEn ? 'Add' : 'Thêm'}</span>
              </button>
            </div>
          </div>

          {/* Status & Controls row - Fully Responsive */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-2 border-t border-slate-100 dark:border-slate-800 empty:hidden">
            <div className="text-xs text-slate-500 dark:text-slate-400 font-medium empty:hidden">
              {searchFilter && (
                <span>
                  {isEn ? 'Matches: ' : 'Kết quả lọc: '}
                  <strong className="text-teal-800 dark:text-teal-300 font-bold">{filteredKanjiList.length}</strong> /{' '}
                  {extractedKanjiList.length} {plural(extractedKanjiList.length, 'char', 'chars', 'chữ')}
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto no-scrollbar w-full sm:w-auto justify-start sm:justify-end pb-0.5 sm:pb-0 ml-auto">
              {/* Nút bật/tắt chế độ chọn so sánh */}
              <button
                type="button"
                onClick={() => setIsCompareSelectionMode((prev) => !prev)}
                className={`h-8 sm:h-9 inline-flex items-center justify-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 text-xs font-bold rounded-xl border transition-all cursor-pointer select-none active:scale-95 whitespace-nowrap shrink-0 shadow-2xs ${
                  isCompareSelectionMode
                    ? 'bg-amber-500 hover:bg-amber-600 border-amber-600 text-white shadow-md'
                    : 'bg-white dark:bg-[#131c2e] hover:bg-teal-50 dark:hover:bg-teal-950/60 text-teal-800 dark:text-teal-300 border-teal-300 dark:border-teal-700/80'
                }`}
                title={
                  isCompareSelectionMode
                    ? isEn ? 'Exit compare mode' : 'Tắt chế độ chọn so sánh'
                    : isEn ? 'Select Kanji to compare' : 'Bật chế độ chọn các chữ Kanji để so sánh'
                }
              >
                <Columns3 className="w-3.5 h-3.5" />
                <span>{isCompareSelectionMode ? (isEn ? 'Selecting' : 'Đang chọn so sánh') : (isEn ? 'Compare' : 'So sánh')}</span>
                {selectedCompareKanji.length > 0 && (
                  <span className="px-1.5 py-0.2 rounded-full text-[10px] font-black bg-white dark:bg-[#131c2e] text-amber-700 shadow-2xs">
                    {selectedCompareKanji.length}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setIncludeGrid((prev) => !prev)}
                className={`h-8 sm:h-9 inline-flex items-center justify-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 text-xs font-semibold rounded-xl border transition-all cursor-pointer select-none active:scale-95 whitespace-nowrap shrink-0 ${
                  includeGrid
                    ? 'bg-teal-50 dark:bg-teal-950/60 border-teal-600 text-teal-950 dark:text-teal-100 ring-1 ring-teal-500/20 shadow-xs'
                    : 'bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border-slate-300 dark:border-slate-600 text-slate-600 dark:text-slate-300'
                }`}
                title={isEn ? 'Toggle dashed practice grid' : 'Bật/Tắt đường lưới ô nét đứt mảnh'}
              >
                <Grid className={`w-3.5 h-3.5 ${includeGrid ? 'text-teal-700 dark:text-teal-400' : 'text-slate-400'}`} />
                <span>{t('kanji.grid')}</span>
                <span
                  className={`px-1.5 py-0.2 rounded-full text-[9px] sm:text-[10px] font-bold tracking-tight ${
                    includeGrid ? 'bg-teal-700 text-white shadow-2xs' : 'bg-slate-200 dark:bg-slate-700 text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {includeGrid ? (isEn ? 'ON' : 'BẬT') : (isEn ? 'OFF' : 'TẮT')}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  if (isFloating) setIsFloatingPanelOpen(false);
                  setIsGoogleDocsExporterOpen(true);
                }}
                className="h-8 sm:h-9 inline-flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 bg-emerald-50 dark:bg-emerald-950/50 hover:bg-emerald-100 text-emerald-800 dark:text-emerald-300 border border-emerald-300 text-xs font-bold rounded-xl transition-all cursor-pointer select-none active:scale-95 whitespace-nowrap shrink-0 shadow-2xs"
                title={isEn ? 'Export table for Google Docs' : 'Xuất bảng 1 cột chứa ảnh nét vẽ để dán sang Google Docs'}
              >
                <TableIcon className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                <span>{isEn ? 'Export table' : 'Tạo bảng'}</span>
              </button>

              <button
                type="button"
                disabled={filteredKanjiList.length === 0}
                onClick={() => {
                  if (isFloating) setIsFloatingPanelOpen(false);
                  setIsPrintModalOpen(true);
                }}
                className="h-8 sm:h-9 inline-flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-45 text-slate-700 dark:text-slate-200 border border-slate-200/90 dark:border-slate-700/80 text-xs font-semibold rounded-xl transition-all cursor-pointer disabled:cursor-not-allowed select-none active:scale-95 whitespace-nowrap shrink-0 shadow-2xs"
                title={isEn ? `Print practice sheet for ${filteredKanjiList.length} Kanji` : `In phiếu tập viết cho ${filteredKanjiList.length} chữ đang hiển thị`}
              >
                <Printer className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
                <span>{isEn ? 'Print' : 'In'}</span>
              </button>

              <div className="h-8 sm:h-9 inline-flex p-0.5 bg-slate-100 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700/80 items-center gap-0.5 shrink-0 ml-auto sm:ml-0">
                <button
                  type="button"
                  onClick={() => setViewMode('table')}
                  className={`h-full inline-flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 text-xs rounded-lg transition-all cursor-pointer whitespace-nowrap font-semibold ${
                    viewMode === 'table'
                      ? 'bg-teal-800 text-white shadow-xs font-bold'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <TableIcon className="w-3.5 h-3.5" />
                  <span>{isEn ? 'Table' : 'Bảng'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('grid')}
                  className={`h-full inline-flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 text-xs rounded-lg transition-all cursor-pointer whitespace-nowrap font-semibold ${
                    viewMode === 'grid'
                      ? 'bg-teal-800 text-white shadow-xs font-bold'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                  <span>{isEn ? 'Cards' : 'Thẻ'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </>
    );
  };

  return (
    <section
      id="kanji-stroke-section"
      className="bg-white dark:bg-[#131c2e] rounded-xl sm:rounded-2xl border border-slate-200/90 dark:border-slate-700/80 shadow-xs p-4 sm:p-6 lg:p-7 space-y-5 animate-in fade-in duration-200"
    >
      {/* Inline Toolbar + Sentinel (scrolls naturally out of view so list gets 100% viewport height) */}
      <div>
        <div
          aria-hidden={isFloatingPanelOpen}
          className={`relative z-20 bg-white dark:bg-[#131c2e] rounded-xl border border-slate-200/90 dark:border-slate-700/80 shadow-xs p-3 sm:p-4 space-y-2.5 transition-opacity duration-150 ${
            isFloatingPanelOpen ? 'opacity-0 pointer-events-none' : 'opacity-100'
          }`}
        >
          {renderToolbarContent(false)}
        </div>
        <div ref={toolbarSentinelRef} className="h-px w-full pointer-events-none" aria-hidden="true" />
      </div>

      {/* Top-right Circular Trigger & Expandable Floating Filter Panel when scrolled down */}
      {isToolbarOutOfView && !isFloatingPanelOpen && (
        <button
          type="button"
          onClick={() => setIsFloatingPanelOpen(true)}
          aria-expanded={false}
          aria-label="Mở khung lọc và công cụ tra cứu"
          title={
            searchFilter.trim()
              ? `Mở khung lọc (Đang lọc ${filteredKanjiList.length}/${extractedKanjiList.length} chữ)`
              : isCompareSelectionMode
              ? 'Mở khung lọc (Đang bật chế độ chọn so sánh)'
              : 'Mở khung lọc & công cụ tra cứu'
          }
          className={`fixed top-[76px] sm:top-[82px] right-4 sm:right-6 z-30 w-11 h-11 sm:w-12 sm:h-12 rounded-full shadow-lg hover:shadow-xl border flex items-center justify-center transition-all cursor-pointer active:scale-95 hover:scale-105 animate-in fade-in zoom-in-95 duration-150 ${
            hasActiveFilterOrMode
              ? 'bg-teal-700 hover:bg-teal-800 text-white border-teal-800'
              : 'bg-white/95 dark:bg-[#131c2e] hover:bg-teal-50 dark:hover:bg-teal-950/60 text-teal-800 dark:text-teal-300 border-slate-200/90 dark:border-slate-700/80 backdrop-blur-md'
          }`}
        >
          <SlidersHorizontal className="w-5 h-5" />
          {hasActiveFilterOrMode && (
            <span
              className={`absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-black flex items-center justify-center border shadow-xs tabular-nums ${
                isCompareSelectionMode && !searchFilter.trim()
                  ? 'bg-amber-500 text-white border-white'
                  : 'bg-white dark:bg-[#131c2e] text-teal-800 dark:text-teal-300 border-teal-700'
              }`}
            >
              {searchFilter.trim()
                ? filteredKanjiList.length
                : selectedCompareKanji.length > 0
                ? selectedCompareKanji.length
                : '•'}
            </span>
          )}
        </button>
      )}

      {isToolbarOutOfView && isFloatingPanelOpen && (
        <div
          ref={floatingPanelRef}
          role="region"
          aria-label="Khung lọc và công cụ tra cứu nổi"
          className="fixed top-[76px] sm:top-[82px] right-4 sm:right-6 left-4 sm:left-auto sm:w-[min(calc(100vw-3rem),880px)] z-30 bg-white/95 dark:bg-[#131c2e] backdrop-blur-md rounded-2xl border border-slate-200 dark:border-slate-700/80 shadow-2xl p-3 sm:p-4 space-y-2.5 origin-top-right animate-in fade-in zoom-in-95 duration-150"
        >
          {renderToolbarContent(true)}
        </div>
      )}

      {/* Container chứa đoạn văn bản nguồn (Có hỗ trợ thu gọn/mở rộng & sửa văn bản trực tiếp) */}
      <div className="bg-slate-50/90 dark:bg-slate-900 border border-slate-200/90 dark:border-slate-700/80 rounded-2xl p-3 sm:p-4 space-y-2.5 transition-all">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-bold text-slate-800 dark:text-slate-100 text-xs sm:text-sm">
            <FileText className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0" />
            <span>
              {isEn
                ? `Source text (${inputText.length} chars, ${extractedKanjiList.length} Kanji)`
                : `Nội dung văn bản nguồn (${inputText.length} ký tự, ${extractedKanjiList.length} Kanji)`}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setIsEditingSourceText(!isEditingSourceText)}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-teal-800 dark:text-teal-300 bg-white dark:bg-[#131c2e] hover:bg-teal-50 dark:hover:bg-teal-950/60 border border-teal-200 dark:border-teal-800/70 rounded-xl transition-all cursor-pointer shadow-2xs"
              title={isEn ? 'Edit source text directly' : 'Chỉnh sửa đoạn văn bản nguồn trực tiếp'}
            >
              <Edit3 className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
              <span>{isEditingSourceText ? (isEn ? 'Done' : 'Đóng sửa') : (isEn ? 'Edit text' : 'Sửa văn bản')}</span>
            </button>

            <button
              type="button"
              onClick={() => setIsTextContainerExpanded(!isTextContainerExpanded)}
              className="p-1 text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-100 hover:bg-slate-200/60 dark:hover:bg-slate-700 rounded-xl transition-colors cursor-pointer"
              title={isTextContainerExpanded ? (isEn ? 'Collapse text' : 'Thu gọn ô văn bản') : (isEn ? 'Expand text' : 'Mở rộng ô văn bản')}
            >
              {isTextContainerExpanded ? (
                <ChevronUp className="w-4 h-4" />
              ) : (
                <ChevronDown className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>

        {isTextContainerExpanded && (
          <div className="pt-1">
            {isEditingSourceText ? (
              <div className="space-y-2">
                <textarea
                  value={editableText}
                  onChange={(e) => setEditableText(e.target.value)}
                  rows={3}
                  placeholder={isEn ? 'Paste or type Japanese text here...' : 'Dán hoặc nhập đoạn văn bản tiếng Nhật tại đây...'}
                  className="w-full p-3 text-xs sm:text-sm bg-white dark:bg-[#131c2e] border border-teal-400 focus:border-teal-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500/20 font-sans shadow-inner leading-relaxed"
                />
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setEditableText(inputText);
                      setIsEditingSourceText(false);
                    }}
                    className="px-3 py-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-700 rounded-xl transition-colors cursor-pointer"
                  >
                    {t('common.cancel')}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setInputText(editableText);
                      setIsEditingSourceText(false);
                    }}
                    className="px-3.5 py-1.5 text-xs font-bold text-white bg-teal-700 hover:bg-teal-800 rounded-xl transition-all cursor-pointer shadow-2xs flex items-center gap-1"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>{t('common.save')}</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="bg-white dark:bg-[#131c2e] rounded-xl p-3 border border-slate-200/80 dark:border-slate-700/80 text-xs sm:text-sm text-slate-800 dark:text-slate-100 leading-relaxed font-sans max-h-36 overflow-y-auto whitespace-pre-wrap select-text">
                {inputText ? (
                  inputText
                ) : (
                  <span className="italic text-slate-400">
                    {isEn ? 'No source text yet. Click "Edit text" to paste Japanese text.' : 'Chưa có văn bản nào được nhập. Bấm "Sửa văn bản" để nhập dữ liệu.'}
                  </span>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Horizontal Quick-Selection Bar */}
      <KanjiQuickBar
        kanjiList={filteredKanjiList}
        onSelectKanji={handleInspectKanji}
        onRemoveKanji={handleRemoveKanjiFromList}
        selectedKanjiChar={inspectedKanji?.kanji}
      />

      {/* Empty / Filtered Empty States */}
      {extractedKanjiList.length === 0 ? (
        <div className="py-20 text-center space-y-3">
          <div className="w-20 h-20 mx-auto rounded-3xl bg-teal-50/60 dark:bg-teal-950/60 border border-teal-100 dark:border-teal-800/70 flex items-center justify-center text-teal-500">
            <span className="font-kanji text-4xl">空</span>
          </div>
          <h4 className="text-base font-bold text-slate-700 dark:text-slate-200">
            {isEn ? 'No Kanji characters yet' : 'Chưa tìm thấy ký tự Kanji nào'}
          </h4>
          <p className="text-xs text-slate-400 max-w-sm mx-auto leading-relaxed">
            {isEn ? (
              <>Click <strong>Edit text</strong> above to paste Japanese text, or add Kanji directly in the bar above.</>
            ) : (
              <>Hãy bấm <strong>Nhập văn bản</strong> trên thanh bên để dán đoạn văn hoặc thêm chữ Kanji trực tiếp ở thanh trên.</>
            )}
          </p>
        </div>
      ) : filteredKanjiList.length === 0 ? (
        <div className="py-12 text-center text-slate-400 text-sm">
          {isEn
            ? `No Kanji matches "${searchFilter}".`
            : `Không tìm thấy chữ Kanji nào khớp với từ khóa "${searchFilter}".`}
        </div>
      ) : viewMode === 'table' ? (
        <KanjiTable
          kanjiList={filteredKanjiList}
          copyStatus={copyStatus}
          showGrid={includeGrid}
          showFurigana={showListFurigana}
          enrichingChars={enrichingChars}
          onCopyImage={handleCopyImage}
          onDownloadPng={handleDownloadPng}
          onInspect={handleInspectKanji}
          onRemoveKanji={handleRemoveKanjiFromList}
          isCompareSelectionMode={isCompareSelectionMode}
          selectedCompareKanji={selectedCompareKanji}
          onToggleCompareKanji={toggleCompareKanji}
        />
      ) : (
        <KanjiGrid
          kanjiList={filteredKanjiList}
          copyStatus={copyStatus}
          showGrid={includeGrid}
          showFurigana={showListFurigana}
          onCopyImage={handleCopyImage}
          onDownloadPng={handleDownloadPng}
          onInspect={handleInspectKanji}
          onRemoveKanji={handleRemoveKanjiFromList}
          isCompareSelectionMode={isCompareSelectionMode}
          selectedCompareKanji={selectedCompareKanji}
          onToggleCompareKanji={toggleCompareKanji}
        />
      )}

      {/* Floating Bottom Action Bar khi có Kanji được chọn để so sánh */}
      {selectedCompareKanji.length > 0 && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 bg-slate-900/95 backdrop-blur-md text-white px-4 py-3 rounded-2xl shadow-2xl border border-slate-700/80 flex items-center gap-3.5 max-w-[92vw] sm:max-w-xl animate-in slide-in-from-bottom-5 duration-200">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-xs font-semibold text-slate-300 dark:text-slate-600 shrink-0 hidden sm:inline">
              Đã chọn:
            </span>
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
              {selectedCompareKanji.map((char) => (
                <span
                  key={char}
                  className="font-kanji font-bold text-sm bg-teal-600/80 text-white px-2 py-0.5 rounded-lg border border-teal-400/40 shrink-0 inline-flex items-center gap-1"
                >
                  {char}
                  <button
                    type="button"
                    onClick={() => toggleCompareKanji(char)}
                    className="hover:text-rose-300 cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>
            <span className="text-[11px] text-slate-400 font-mono shrink-0">
              ({selectedCompareKanji.length}/6)
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0 ml-auto">
            <button
              type="button"
              onClick={clearCompareKanji}
              className="text-xs text-slate-400 hover:text-white px-2 py-1 rounded-lg transition-colors cursor-pointer"
            >
              {isEn ? 'Clear' : 'Bỏ chọn'}
            </button>
            <button
              type="button"
              onClick={() => {
                navigate(toLocalePath(`/compare?kanji=${encodeURIComponent(selectedCompareKanji.join(''))}`));
              }}
              className="px-3.5 py-1.5 text-xs font-bold text-white bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-500 hover:to-emerald-500 rounded-xl transition-all shadow-md active:scale-95 cursor-pointer flex items-center gap-1.5"
            >
              <span>{isEn ? 'Compare now' : 'So sánh ngay'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
      <KanjiPrintModal
        kanjiList={filteredKanjiList}
        isOpen={isPrintModalOpen}
        onClose={() => setIsPrintModalOpen(false)}
        sourceLabel={
          isEn
            ? `Kanji Strokes (${filteredKanjiList.length})`
            : `Nét viết Kanji (${filteredKanjiList.length} chữ)`
        }
      />
    </section>
  );
};
