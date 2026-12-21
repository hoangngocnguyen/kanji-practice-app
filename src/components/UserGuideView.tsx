import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  BookOpen,
  Keyboard,
  PenTool,
  Languages,
  ArrowLeftRight,
  Bookmark,
  Printer,
  History,
  ChevronRight,
  Layers,
  RotateCcw,
  Camera,
  Play,
  Grid,
  Chrome,
  Scissors,
  FolderKanban,
  MousePointerClick,
  ListPlus,
  Download,
  Cloud,
  UserCheck,
  ShieldCheck,
  RefreshCw,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useLocale } from '../context/LocaleContext';

interface UserGuideViewProps {
  onOpenScanner?: () => void;
}

type GuideTabKey =
  | 'decks'
  | 'account'
  | 'input'
  | 'strokes'
  | 'romaji'
  | 'converter'
  | 'radicals'
  | 'extension'
  | 'history'
  | 'export';

export const UserGuideView: React.FC<UserGuideViewProps> = ({ onOpenScanner }) => {
  const navigate = useNavigate();
  const { t } = useTranslation('guide');
  const { toLocalePath } = useLocale();
  const [activeTab, setActiveTab] = useState<GuideTabKey>('decks');

  const tabs: { id: GuideTabKey; label: string; icon: React.ReactNode }[] = [
    {
      id: 'decks',
      label: t('view.tabs.decks'),
      icon: <FolderKanban className="w-4 h-4 shrink-0" />,
    },
    {
      id: 'account',
      label: t('view.tabs.account'),
      icon: <Cloud className="w-4 h-4 shrink-0" />,
    },
    {
      id: 'input',
      label: t('view.tabs.input'),
      icon: <Keyboard className="w-4 h-4 shrink-0" />,
    },
    {
      id: 'strokes',
      label: t('view.tabs.strokes'),
      icon: <PenTool className="w-4 h-4 shrink-0" />,
    },
    {
      id: 'romaji',
      label: t('view.tabs.romaji'),
      icon: <BookOpen className="w-4 h-4 shrink-0" />,
    },
    {
      id: 'converter',
      label: t('view.tabs.converter'),
      icon: <ArrowLeftRight className="w-4 h-4 shrink-0" />,
    },
    {
      id: 'radicals',
      label: t('view.tabs.radicals'),
      icon: <Bookmark className="w-4 h-4 shrink-0" />,
    },
    {
      id: 'extension',
      label: t('view.tabs.extension'),
      icon: <Chrome className="w-4 h-4 shrink-0" />,
    },
    {
      id: 'history',
      label: t('view.tabs.history'),
      icon: <History className="w-4 h-4 shrink-0" />,
    },
    {
      id: 'export',
      label: t('view.tabs.export'),
      icon: <Printer className="w-4 h-4 shrink-0" />,
    },
  ];

  const activeIndex = tabs.findIndex((tab) => tab.id === activeTab) + 1;

  return (
    <div className="w-full animate-in fade-in duration-150">
      {/* Main Split Card: Left Navigation Sidebar + Right Content */}
      <div className="bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200/90 dark:border-slate-700/80 shadow-xs overflow-hidden flex flex-col lg:flex-row min-h-[540px]">
        {/* Left Navigation Sidebar */}
        <aside className="lg:w-64 shrink-0 bg-slate-50/80 dark:bg-slate-900 border-b lg:border-b-0 lg:border-r border-slate-200/80 dark:border-slate-700/80 p-3">
          <div className="px-2.5 pb-2.5 mb-2 border-b border-slate-200/70 dark:border-slate-700/80 hidden lg:block">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {t('view.sidebarHeading')}
            </h2>
          </div>

          <nav
            aria-label={t('view.navAria')}
            className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-1 gap-1"
          >
            {tabs.map((tab, idx) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center justify-between gap-2 px-3 py-2.5 text-xs font-semibold rounded-xl transition-colors cursor-pointer text-left ${
                    isActive
                      ? 'bg-white dark:bg-[#131c2e] text-teal-800 dark:text-teal-300 border border-slate-200/90 dark:border-slate-700/80 shadow-2xs'
                      : 'text-slate-600 dark:text-slate-300 border border-transparent hover:text-slate-900 dark:hover:text-white hover:bg-slate-100/80 dark:hover:bg-slate-800'
                  }`}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <span className={isActive ? 'text-teal-700 dark:text-teal-400' : 'text-slate-400'}>
                      {tab.icon}
                    </span>
                    <span className="truncate">{tab.label}</span>
                  </span>
                  <span className="hidden lg:inline text-[10px] tabular-nums text-slate-400">
                    {idx + 1}
                  </span>
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Right Tab Content Panel */}
        <div className="flex-1 p-4 sm:p-6 text-slate-700 dark:text-slate-200 min-w-0">
          {/* TAB: DECKS & SRS */}
          {activeTab === 'decks' && (
            <div className="space-y-4 animate-in fade-in duration-100">
              <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800 flex-wrap">
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-400 flex items-center justify-center font-bold text-xs tabular-nums">
                    {activeIndex}
                  </div>
                  <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">
                    {t('view.decks.title')}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => navigate(toLocalePath('/decks'))}
                  className="px-3 py-1.5 text-xs font-semibold text-teal-700 dark:text-teal-400 bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/50 rounded-lg transition-colors cursor-pointer flex items-center gap-1"
                >
                  {t('view.decks.cta')} <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="p-3.5 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-700/80 space-y-1.5">
                  <div className="flex items-center gap-1.5 font-bold text-xs sm:text-sm text-teal-900 dark:text-teal-200">
                    <MousePointerClick className="w-4 h-4 text-teal-600" />
                    {t('view.decks.card1Title')}
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {t('view.decks.card1Desc')}
                  </p>
                </div>

                <div className="p-3.5 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-700/80 space-y-1.5">
                  <div className="flex items-center gap-1.5 font-bold text-xs sm:text-sm text-teal-900 dark:text-teal-200">
                    <Download className="w-4 h-4 text-teal-600" />
                    {t('view.decks.card2Title')}
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {t('view.decks.card2Desc')}
                  </p>
                </div>

                <div className="p-3.5 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-700/80 space-y-1.5">
                  <div className="flex items-center gap-1.5 font-bold text-xs sm:text-sm text-teal-900 dark:text-teal-200">
                    <ListPlus className="w-4 h-4 text-emerald-600" />
                    {t('view.decks.card3Title')}
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {t('view.decks.card3DescPrefix')}{' '}
                    <code className="bg-white dark:bg-[#131c2e] px-1 py-0.5 rounded border border-slate-200 dark:border-slate-700/80 font-mono text-teal-800 dark:text-teal-300">
                      {t('view.decks.card3Syntax')}
                    </code>{' '}
                    {t('view.decks.card3DescSuffix')}
                  </p>
                </div>

                <div className="p-3.5 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-700/80 space-y-1.5">
                  <div className="flex items-center gap-1.5 font-bold text-xs sm:text-sm text-teal-900 dark:text-teal-200">
                    <Layers className="w-4 h-4 text-teal-600" />
                    {t('view.decks.card4Title')}
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {t('view.decks.card4Desc')}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* TAB: ACCOUNT & CLOUD SYNC */}
          {activeTab === 'account' && (
            <div className="space-y-4 animate-in fade-in duration-100">
              <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800 flex-wrap">
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-400 flex items-center justify-center font-bold text-xs tabular-nums">
                    {activeIndex}
                  </div>
                  <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">
                    {t('view.account.title')}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => navigate(toLocalePath('/profile'))}
                  className="px-3 py-1.5 text-xs font-semibold text-teal-700 dark:text-teal-400 bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/50 rounded-lg transition-colors cursor-pointer flex items-center gap-1"
                >
                  {t('view.account.cta')} <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="p-3.5 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-700/80 space-y-1.5">
                  <div className="flex items-center gap-1.5 font-bold text-xs sm:text-sm text-teal-900 dark:text-teal-200">
                    <UserCheck className="w-4 h-4 text-teal-600" />
                    {t('view.account.card1Title')}
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {t('view.account.card1Desc')}
                  </p>
                </div>

                <div className="p-3.5 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-700/80 space-y-1.5">
                  <div className="flex items-center gap-1.5 font-bold text-xs sm:text-sm text-teal-900 dark:text-teal-200">
                    <ShieldCheck className="w-4 h-4 text-teal-600" />
                    {t('view.account.card2Title')}
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {t('view.account.card2Desc')}
                  </p>
                </div>

                <div className="p-3.5 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-700/80 space-y-1.5">
                  <div className="flex items-center gap-1.5 font-bold text-xs sm:text-sm text-teal-900 dark:text-teal-200">
                    <Cloud className="w-4 h-4 text-emerald-600" />
                    {t('view.account.card3Title')}
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {t('view.account.card3Desc')}
                  </p>
                </div>

                <div className="p-3.5 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-700/80 space-y-1.5">
                  <div className="flex items-center gap-1.5 font-bold text-xs sm:text-sm text-teal-900 dark:text-teal-200">
                    <RefreshCw className="w-4 h-4 text-teal-600" />
                    {t('view.account.card4Title')}
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {t('view.account.card4Desc')}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* TAB: TEXT INPUT & IME */}
          {activeTab === 'input' && (
            <div className="space-y-4 animate-in fade-in duration-100">
              <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800 flex-wrap">
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-400 flex items-center justify-center font-bold text-xs tabular-nums">
                    {activeIndex}
                  </div>
                  <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">
                    {t('view.input.title')}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => navigate(toLocalePath('/input'))}
                  className="px-3 py-1.5 text-xs font-semibold text-teal-700 dark:text-teal-400 bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/50 rounded-lg transition-colors cursor-pointer flex items-center gap-1"
                >
                  {t('view.input.cta')} <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="p-3.5 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-700/80 space-y-1.5">
                  <div className="flex items-center gap-1.5 font-bold text-xs sm:text-sm text-teal-900 dark:text-teal-200">
                    <Keyboard className="w-4 h-4 text-teal-600" />
                    {t('view.input.card1Title')}
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {t('view.input.card1Desc')}
                  </p>
                </div>

                <div className="p-3.5 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-700/80 space-y-1.5">
                  <div className="flex items-center gap-1.5 font-bold text-xs sm:text-sm text-teal-900 dark:text-teal-200">
                    <Languages className="w-4 h-4 text-teal-600" />
                    {t('view.input.card2Title')}
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {t('view.input.card2DescBefore')}{' '}
                    <code className="bg-white dark:bg-[#131c2e] px-1 py-0.5 rounded border border-slate-200 dark:border-slate-700/80 font-mono text-teal-800 dark:text-teal-300">
                      sakura
                    </code>{' '}
                    {t('view.input.card2DescAfter')}{' '}
                    <span className="font-japanese font-bold text-teal-800 dark:text-teal-300">さくら</span>).
                  </p>
                </div>

                <div className="p-3.5 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-700/80 space-y-1.5">
                  <div className="flex items-center gap-1.5 font-bold text-xs sm:text-sm text-teal-900 dark:text-teal-200">
                    <Camera className="w-4 h-4 text-emerald-600" />
                    {t('view.input.card3Title')}
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {t('view.input.card3Desc')}
                  </p>
                  {onOpenScanner && (
                    <button
                      type="button"
                      onClick={onOpenScanner}
                      className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-teal-700 dark:text-teal-400 hover:underline cursor-pointer"
                    >
                      {t('view.input.openScanner')} <ChevronRight className="w-3 h-3" />
                    </button>
                  )}
                </div>

                <div className="p-3.5 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-700/80 space-y-1.5">
                  <div className="flex items-center gap-1.5 font-bold text-xs sm:text-sm text-teal-900 dark:text-teal-200">
                    <ArrowLeftRight className="w-4 h-4 text-teal-600" />
                    {t('view.input.card4Title')}
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {t('view.input.card4Desc')}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* TAB: STROKES & HANDWRITING */}
          {activeTab === 'strokes' && (
            <div className="space-y-4 animate-in fade-in duration-100">
              <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800 flex-wrap">
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-400 flex items-center justify-center font-bold text-xs tabular-nums">
                    {activeIndex}
                  </div>
                  <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">
                    {t('view.strokes.title')}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => navigate(toLocalePath('/kanji'))}
                  className="px-3 py-1.5 text-xs font-semibold text-teal-700 dark:text-teal-400 bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/50 rounded-lg transition-colors cursor-pointer flex items-center gap-1"
                >
                  {t('view.strokes.cta')} <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="p-3.5 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-700/80 space-y-1.5">
                  <div className="flex items-center gap-1.5 font-bold text-xs sm:text-sm text-teal-900 dark:text-teal-200">
                    <Play className="w-4 h-4 text-emerald-600" />
                    {t('view.strokes.card1Title')}
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {t('view.strokes.card1Desc')}
                  </p>
                </div>

                <div className="p-3.5 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-700/80 space-y-1.5">
                  <div className="flex items-center gap-1.5 font-bold text-xs sm:text-sm text-teal-900 dark:text-teal-200">
                    <Grid className="w-4 h-4 text-teal-600" />
                    {t('view.strokes.card2Title')}
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {t('view.strokes.card2Desc')}
                  </p>
                </div>

                <div className="p-3.5 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-700/80 space-y-1.5">
                  <div className="flex items-center gap-1.5 font-bold text-xs sm:text-sm text-teal-900 dark:text-teal-200">
                    <PenTool className="w-4 h-4 text-teal-600" />
                    {t('view.strokes.card3Title')}
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {t('view.strokes.card3Desc')}
                  </p>
                </div>

                <div className="p-3.5 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-700/80 space-y-1.5">
                  <div className="flex items-center gap-1.5 font-bold text-xs sm:text-sm text-teal-900 dark:text-teal-200">
                    <BookOpen className="w-4 h-4 text-teal-600" />
                    {t('view.strokes.card4Title')}
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {t('view.strokes.card4Desc')}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* TAB: ROMAJI READER */}
          {activeTab === 'romaji' && (
            <div className="space-y-4 animate-in fade-in duration-100">
              <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800 flex-wrap">
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-400 flex items-center justify-center font-bold text-xs tabular-nums">
                    {activeIndex}
                  </div>
                  <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">
                    {t('view.romaji.title')}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => navigate(toLocalePath('/romaji'))}
                  className="px-3 py-1.5 text-xs font-semibold text-teal-700 dark:text-teal-400 bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/50 rounded-lg transition-colors cursor-pointer flex items-center gap-1"
                >
                  {t('view.romaji.cta')} <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="space-y-3">
                <div className="p-3.5 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-700/80 space-y-1.5">
                  <div className="font-bold text-xs sm:text-sm text-teal-900 dark:text-teal-200">
                    {t('view.romaji.card1Title')}
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {t('view.romaji.card1Desc')}
                  </p>
                </div>

                <div className="p-3.5 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-700/80 space-y-1.5">
                  <div className="font-bold text-xs sm:text-sm text-teal-900 dark:text-teal-200">
                    {t('view.romaji.card2Title')}
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {t('view.romaji.card2Desc')}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* TAB: ROMAJI CONVERTER */}
          {activeTab === 'converter' && (
            <div className="space-y-4 animate-in fade-in duration-100">
              <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800 flex-wrap">
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-400 flex items-center justify-center font-bold text-xs tabular-nums">
                    {activeIndex}
                  </div>
                  <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">
                    {t('view.converter.title')}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => navigate(toLocalePath('/converter'))}
                  className="px-3 py-1.5 text-xs font-semibold text-teal-700 dark:text-teal-400 bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/50 rounded-lg transition-colors cursor-pointer flex items-center gap-1"
                >
                  {t('view.converter.cta')} <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="p-3.5 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-700/80 space-y-1.5">
                  <div className="flex items-center gap-1.5 font-bold text-xs sm:text-sm text-teal-900 dark:text-teal-200">
                    <ArrowLeftRight className="w-4 h-4 text-teal-600" />
                    {t('view.converter.card1Title')}
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {t('view.converter.card1Desc')}
                  </p>
                </div>

                <div className="p-3.5 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-700/80 space-y-1.5">
                  <div className="flex items-center gap-1.5 font-bold text-xs sm:text-sm text-teal-900 dark:text-teal-200">
                    <RotateCcw className="w-4 h-4 text-teal-600" />
                    {t('view.converter.card2Title')}
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {t('view.converter.card2Desc')}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* TAB: 214 KANGXI RADICALS */}
          {activeTab === 'radicals' && (
            <div className="space-y-4 animate-in fade-in duration-100">
              <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800 flex-wrap">
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-400 flex items-center justify-center font-bold text-xs tabular-nums">
                    {activeIndex}
                  </div>
                  <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">
                    {t('view.radicals.title')}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => navigate(toLocalePath('/bo-thu'))}
                  className="px-3 py-1.5 text-xs font-semibold text-teal-700 dark:text-teal-400 bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/50 rounded-lg transition-colors cursor-pointer flex items-center gap-1"
                >
                  {t('view.radicals.cta')} <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="p-3.5 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-700/80 space-y-1.5">
                  <div className="font-bold text-xs sm:text-sm text-amber-900 dark:text-amber-200">
                    {t('view.radicals.card1Title')}
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {t('view.radicals.card1Desc')}
                  </p>
                </div>

                <div className="p-3.5 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-700/80 space-y-1.5">
                  <div className="font-bold text-xs sm:text-sm text-teal-900 dark:text-teal-200">
                    {t('view.radicals.card2Title')}
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {t('view.radicals.card2Desc')}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* TAB: CHROME EXTENSION */}
          {activeTab === 'extension' && (
            <div className="space-y-4 animate-in fade-in duration-100">
              <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800 flex-wrap">
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-400 flex items-center justify-center font-bold text-xs tabular-nums">
                    {activeIndex}
                  </div>
                  <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">
                    {t('view.extension.title')}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => navigate(toLocalePath('/extension'))}
                  className="px-3 py-1.5 text-xs font-semibold text-teal-700 dark:text-teal-400 bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/50 rounded-lg transition-colors cursor-pointer flex items-center gap-1"
                >
                  {t('view.extension.cta')} <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="p-3.5 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-700/80 space-y-1.5">
                  <div className="flex items-center gap-1.5 font-bold text-xs sm:text-sm text-teal-900 dark:text-teal-200">
                    <Scissors className="w-4 h-4 text-teal-600" />
                    {t('view.extension.card1Title')}
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {t('view.extension.card1Desc')}
                  </p>
                </div>

                <div className="p-3.5 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-700/80 space-y-1.5">
                  <div className="flex items-center gap-1.5 font-bold text-xs sm:text-sm text-teal-900 dark:text-teal-200">
                    <Layers className="w-4 h-4 text-teal-600" />
                    {t('view.extension.card2Title')}
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {t('view.extension.card2Desc')}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* TAB: OFFLINE HISTORY */}
          {activeTab === 'history' && (
            <div className="space-y-4 animate-in fade-in duration-100">
              <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800 flex-wrap">
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-400 flex items-center justify-center font-bold text-xs tabular-nums">
                    {activeIndex}
                  </div>
                  <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">
                    {t('view.history.title')}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => navigate(toLocalePath('/history'))}
                  className="px-3 py-1.5 text-xs font-semibold text-teal-700 dark:text-teal-400 bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/50 rounded-lg transition-colors cursor-pointer flex items-center gap-1"
                >
                  {t('view.history.cta')} <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="space-y-3">
                <div className="p-3.5 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-700/80 space-y-1.5">
                  <div className="font-bold text-xs sm:text-sm text-teal-900 dark:text-teal-200">
                    {t('view.history.card1Title')}
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {t('view.history.card1Desc')}
                  </p>
                </div>

                <div className="p-3.5 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-700/80 space-y-1.5">
                  <div className="font-bold text-xs sm:text-sm text-teal-900 dark:text-teal-200">
                    {t('view.history.card2Title')}
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {t('view.history.card2Desc')}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* TAB: PRINT A4 & GOOGLE DOCS EXPORT */}
          {activeTab === 'export' && (
            <div className="space-y-4 animate-in fade-in duration-100">
              <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800 flex-wrap">
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-400 flex items-center justify-center font-bold text-xs tabular-nums">
                    {activeIndex}
                  </div>
                  <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">
                    {t('view.export.title')}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => navigate(toLocalePath('/kanji'))}
                  className="px-3 py-1.5 text-xs font-semibold text-teal-700 dark:text-teal-400 bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/50 rounded-lg transition-colors cursor-pointer flex items-center gap-1"
                >
                  {t('view.export.cta')} <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="p-3.5 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-700/80 space-y-1.5">
                  <div className="flex items-center gap-1.5 font-bold text-xs sm:text-sm text-teal-900 dark:text-teal-200">
                    <Printer className="w-4 h-4 text-teal-600" />
                    {t('view.export.card1Title')}
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {t('view.export.card1Desc')}
                  </p>
                </div>

                <div className="p-3.5 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-700/80 space-y-1.5">
                  <div className="flex items-center gap-1.5 font-bold text-xs sm:text-sm text-teal-900 dark:text-teal-200">
                    <Layers className="w-4 h-4 text-emerald-600" />
                    {t('view.export.card2Title')}
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {t('view.export.card2Desc')}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
