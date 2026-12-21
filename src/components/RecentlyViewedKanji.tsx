import React, { useState, useMemo } from 'react';
import {
  History,
  Trash2,
  Search,
  Table as TableIcon,
  LayoutGrid,
  Clock,
  ArrowRight,
  Printer,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useKanji } from '../context/KanjiContext';
import { useLocale } from '../context/LocaleContext';
import { getEnglishMeaningsSync } from '../services/kanjiEnService';
import { KanjiTable } from './KanjiTable';
import { KanjiGrid } from './KanjiGrid';
import { KanjiQuickBar } from './KanjiQuickBar';
import { KanjiPrintModal } from './KanjiPrintModal';
import { useNavigate } from 'react-router-dom';

export const RecentlyViewedKanji: React.FC = () => {
  const { t } = useTranslation(['tools']);
  const { isEn, showHanViet, toLocalePath } = useLocale();
  const {
    recentlyViewed,
    historyLimit,
    clearRecentHistory,
    handleInspectKanji,
    inspectedKanji,
    copyStatus,
    includeGrid,
    showListFurigana,
    handleCopyImage,
    handleDownloadPng,
  } = useKanji();

  const navigate = useNavigate();
  const [filterText, setFilterText] = useState<string>('');
  const [viewMode, setViewMode] = useState<'table' | 'grid'>('table');
  const [isPrintModalOpen, setIsPrintModalOpen] = useState<boolean>(false);

  const filteredHistory = useMemo(() => {
    if (!filterText.trim()) return recentlyViewed;
    const q = filterText.trim().toLowerCase();
    return recentlyViewed.filter(
      (item) =>
        item.kanji.includes(q) ||
        (showHanViet && item.detail?.hanViet?.toLowerCase().includes(q)) ||
        item.detail?.jlpt?.toLowerCase() === q ||
        item.detail?.meanings?.some((m) => m.toLowerCase().includes(q)) ||
        (isEn && getEnglishMeaningsSync(item.kanji)?.some((m) => m.toLowerCase().includes(q))) ||
        item.detail?.on?.some((o) => o.toLowerCase().includes(q)) ||
        item.detail?.kun?.some((k) => k.toLowerCase().includes(q))
    );
  }, [recentlyViewed, filterText, showHanViet, isEn]);

  return (
    <div id="recently-viewed-page" className="space-y-6 animate-in fade-in duration-200">
      {/* Header Banner */}
      <div className="bg-white dark:bg-[#131c2e] rounded-xl sm:rounded-2xl border border-slate-200/90 dark:border-slate-700/80 shadow-xs p-5 sm:p-6 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300 rounded-2xl border border-teal-200/80 dark:border-teal-800/70">
              <History className="w-5 h-5 sm:w-6 sm:h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-lg sm:text-xl font-bold text-slate-800 dark:text-slate-100">
                  {t('tools:recentHistory.title')}
                </h2>
                <span className="px-2.5 py-0.5 text-xs font-bold rounded-full bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300 border border-teal-200 dark:border-teal-800/70 tabular-nums">
                  {historyLimit !== null
                    ? t('tools:recentHistory.savedCountWithLimit', {
                        count: recentlyViewed.length,
                        limit: historyLimit,
                      })
                    : t('tools:recentHistory.savedCount', { count: recentlyViewed.length })}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                {t('tools:recentHistory.subtitle')}
              </p>
            </div>
          </div>

          {recentlyViewed.length > 0 && (
            <button
              type="button"
              onClick={clearRecentHistory}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-rose-700 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/45 hover:bg-rose-100 border border-rose-200 dark:border-rose-800/70 rounded-xl transition-all cursor-pointer shadow-2xs self-start sm:self-auto"
              title={t('tools:recentHistory.clearTitle')}
            >
              <Trash2 className="w-4 h-4" />
              <span>{t('tools:recentHistory.clearBtn')}</span>
            </button>
          )}
        </div>

        {/* Search within history & View mode toggle */}
        {recentlyViewed.length > 0 && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={filterText}
                onChange={(e) => setFilterText(e.target.value)}
                placeholder={t('tools:recentHistory.filterPlaceholder')}
                className="w-full pl-9 pr-4 py-2 text-xs sm:text-sm bg-slate-50 dark:bg-slate-900 focus:bg-white dark:focus:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700/80 focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-700"
              />
            </div>

            <div className="flex items-center gap-2 self-end sm:self-auto">
              <button
                type="button"
                disabled={filteredHistory.length === 0}
                onClick={() => setIsPrintModalOpen(true)}
                className="h-9 inline-flex items-center gap-1.5 px-3 bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-45 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700/80 text-xs font-semibold rounded-xl transition-all cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
                title={t('tools:recentHistory.printTitle', { count: filteredHistory.length })}
              >
                <Printer className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
                <span>{t('tools:recentHistory.printBtn')}</span>
              </button>

              <div className="h-9 inline-flex p-0.5 bg-slate-100 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700/80 items-center gap-0.5">
                <button
                  type="button"
                  onClick={() => setViewMode('table')}
                  className={`h-full inline-flex items-center gap-1.5 px-3 text-xs rounded-lg transition-all cursor-pointer whitespace-nowrap font-semibold ${
                    viewMode === 'table'
                      ? 'bg-teal-800 text-white shadow-xs font-bold'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <TableIcon className="w-3.5 h-3.5" />
                  <span>{t('tools:recentHistory.viewTable')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('grid')}
                  className={`h-full inline-flex items-center gap-1.5 px-3 text-xs rounded-lg transition-all cursor-pointer whitespace-nowrap font-semibold ${
                    viewMode === 'grid'
                      ? 'bg-teal-800 text-white shadow-xs font-bold'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                  <span>{t('tools:recentHistory.viewGrid')}</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Quick Selection Strip */}
      {recentlyViewed.length > 0 && (
        <KanjiQuickBar
          kanjiList={filteredHistory}
          onSelectKanji={handleInspectKanji}
          selectedKanjiChar={inspectedKanji?.kanji}
          title={t('tools:recentHistory.quickBarTitle')}
        />
      )}

      {/* Full Table / Grid View of History Items */}
      {recentlyViewed.length === 0 ? (
        <div className="bg-white dark:bg-[#131c2e] rounded-xl sm:rounded-2xl border border-slate-200/90 dark:border-slate-700/80 shadow-xs p-16 text-center space-y-3">
          <div className="w-16 h-16 mx-auto rounded-3xl bg-teal-50 dark:bg-teal-950/60 border border-teal-100 dark:border-teal-800/70 flex items-center justify-center text-teal-600">
            <Clock className="w-8 h-8 text-teal-600" />
          </div>
          <h3 className="font-bold text-slate-700 dark:text-slate-200 text-base">{t('tools:recentHistory.emptyTitle')}</h3>
          <p className="text-xs text-slate-400 max-w-sm mx-auto leading-relaxed">
            {t('tools:recentHistory.emptyDesc')}
          </p>
          <button
            type="button"
            onClick={() => navigate(toLocalePath('/kanji'))}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-teal-700 hover:bg-teal-800 text-white font-bold text-xs rounded-xl shadow-xs cursor-pointer"
          >
            <span>{t('tools:recentHistory.goToStrokesBtn')}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      ) : filteredHistory.length === 0 ? (
        <div className="bg-white dark:bg-[#131c2e] rounded-xl sm:rounded-2xl border border-slate-200/90 dark:border-slate-700/80 shadow-xs p-12 text-center text-slate-400 text-sm">
          {t('tools:recentHistory.noFilterMatch', { query: filterText })}
        </div>
      ) : viewMode === 'table' ? (
        <div className="bg-white dark:bg-[#131c2e] rounded-xl sm:rounded-2xl border border-slate-200/90 dark:border-slate-700/80 shadow-xs p-4 sm:p-6">
          <KanjiTable
            kanjiList={filteredHistory}
            copyStatus={copyStatus}
            showGrid={includeGrid}
            showFurigana={showListFurigana}
            onCopyImage={handleCopyImage}
            onDownloadPng={handleDownloadPng}
            onInspect={handleInspectKanji}
          />
        </div>
      ) : (
        <div className="bg-white dark:bg-[#131c2e] rounded-xl sm:rounded-2xl border border-slate-200/90 dark:border-slate-700/80 shadow-xs p-4 sm:p-6">
          <KanjiGrid
            kanjiList={filteredHistory}
            copyStatus={copyStatus}
            showGrid={includeGrid}
            showFurigana={showListFurigana}
            onCopyImage={handleCopyImage}
            onDownloadPng={handleDownloadPng}
            onInspect={handleInspectKanji}
          />
        </div>
      )}
      <KanjiPrintModal
        kanjiList={filteredHistory}
        isOpen={isPrintModalOpen}
        onClose={() => setIsPrintModalOpen(false)}
        sourceLabel={t('tools:recentHistory.printSourceLabel', { count: filteredHistory.length })}
      />
    </div>
  );
};

