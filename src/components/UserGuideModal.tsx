import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  X,
  BookOpen,
  Copy,
  FileSpreadsheet,
  Printer,
  Search,
  Play,
  Languages,
  ChevronRight,
  Lightbulb,
  Layers,
  Camera,
  Grid,
  Chrome,
  Scissors,
  Bookmark,
  Table
} from 'lucide-react';

interface UserGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenScanner?: () => void;
}

type TabKey = 'lookup' | 'extension' | 'scanner' | 'radicals' | 'anki' | 'export';

export const UserGuideModal: React.FC<UserGuideModalProps> = ({
  isOpen,
  onClose,
  onOpenScanner,
}) => {
  const { t } = useTranslation('guide');
  const [activeTab, setActiveTab] = useState<TabKey>('lookup');
  const [dontShowAgain, setDontShowAgain] = useState<boolean>(false);

  if (!isOpen) return null;

  const handleClose = () => {
    if (dontShowAgain) {
      try {
        localStorage.setItem('kanji_guide_dismissed_v1', 'true');
      } catch (e) {
        console.warn('Could not save guide preference:', e);
      }
    }
    onClose();
  };

  const tabs: { id: TabKey; label: string; icon: React.ReactNode; badge?: string }[] = [
    {
      id: 'lookup',
      label: t('modal.tabs.lookup'),
      icon: <Search className="w-4 h-4" />,
    },
    {
      id: 'extension',
      label: t('modal.tabs.extension'),
      icon: <Chrome className="w-4 h-4" />,
      badge: t('modal.tabs.extensionBadge'),
    },
    {
      id: 'scanner',
      label: t('modal.tabs.scanner'),
      icon: <Camera className="w-4 h-4" />,
    },
    {
      id: 'radicals',
      label: t('modal.tabs.radicals'),
      icon: <Bookmark className="w-4 h-4" />,
    },
    {
      id: 'anki',
      label: t('modal.tabs.anki'),
      icon: <Copy className="w-4 h-4" />,
      badge: t('modal.tabs.ankiBadge'),
    },
    {
      id: 'export',
      label: t('modal.tabs.export'),
      icon: <FileSpreadsheet className="w-4 h-4" />,
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 md:p-6 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="relative w-full max-w-3xl bg-white dark:bg-[#131c2e] rounded-2xl shadow-2xl border border-slate-200/80 dark:border-slate-700/80 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-4 bg-gradient-to-r from-teal-900 via-teal-800 to-emerald-900 text-white shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-teal-700/60 border border-teal-500/30 flex items-center justify-center shrink-0 shadow-inner">
              <BookOpen className="w-5 h-5 text-teal-200" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-bold tracking-tight">
                  {t('modal.title')}
                </h2>
                <span className="px-2 py-0.5 text-[10px] font-extrabold uppercase bg-amber-400 text-slate-950 rounded-full shadow-xs">
                  v3.0.0
                </span>
              </div>
              <p className="text-xs text-teal-100/80 hidden sm:block">
                {t('modal.subtitle')}
              </p>
            </div>
          </div>
          <button
            onClick={handleClose}
            className="p-2 text-teal-200 hover:text-white hover:bg-white/10 rounded-xl transition-colors cursor-pointer"
            title={t('modal.closeTitle')}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab switcher */}
        <div className="flex items-center gap-1 px-3 sm:px-6 pt-3 bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-700/80 overflow-x-auto no-scrollbar shrink-0">
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-3 sm:px-4 py-2.5 text-xs sm:text-[13px] font-semibold rounded-t-xl transition-all border-b-2 whitespace-nowrap cursor-pointer ${
                  isActive
                    ? 'bg-white dark:bg-[#131c2e] text-teal-800 dark:text-teal-300 border-teal-600 shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 border-transparent hover:text-slate-900 dark:hover:text-white hover:bg-slate-100/80 dark:hover:bg-slate-800'
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
                {tab.badge && (
                  <span
                    className={`px-1.5 py-0.3 text-[10px] font-extrabold rounded-full ${
                      isActive
                        ? 'bg-amber-100 dark:bg-amber-900/45 text-amber-800 dark:text-amber-300'
                        : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Tab Contents */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 text-slate-700 dark:text-slate-200 text-xs sm:text-sm">
          {/* TAB 1: LOOKUP & STROKE ANIMATION */}
          {activeTab === 'lookup' && (
            <div className="space-y-4 animate-in fade-in duration-150">
              <div className="bg-gradient-to-br from-teal-50 to-emerald-50/50 dark:from-teal-950/50 dark:to-emerald-950/35 p-4 rounded-xl border border-teal-100 dark:border-teal-800/70">
                <h3 className="font-bold text-teal-900 dark:text-teal-200 text-sm sm:text-base flex items-center gap-2 mb-1">
                  <Search className="w-4 h-4 text-teal-600" />
                  {t('modal.lookup.sectionTitle')}
                </h3>
                <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                  {t('modal.lookup.sectionDescBefore')}{' '}
                  <code className="bg-teal-100/80 dark:bg-teal-900/50 text-teal-900 dark:text-teal-200 px-1.5 py-0.5 rounded font-mono">
                    一期一会 温故知新
                  </code>
                  {t('modal.lookup.sectionDescAfter')}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-3.5 bg-white dark:bg-[#131c2e] rounded-xl border border-slate-200 dark:border-slate-700/80 shadow-2xs space-y-2">
                  <div className="flex items-center gap-2 text-teal-700 dark:text-teal-400 font-semibold text-xs sm:text-sm">
                    <Play className="w-4 h-4 text-emerald-600 fill-emerald-600" />
                    {t('modal.lookup.animTitle')}
                  </div>
                  <p className="text-slate-600 dark:text-slate-300 text-xs leading-normal">
                    {t('modal.lookup.animDesc')}
                  </p>
                </div>

                <div className="p-3.5 bg-white dark:bg-[#131c2e] rounded-xl border border-slate-200 dark:border-slate-700/80 shadow-2xs space-y-2">
                  <div className="flex items-center gap-2 text-teal-700 dark:text-teal-400 font-semibold text-xs sm:text-sm">
                    <Grid className="w-4 h-4 text-teal-600" />
                    {t('modal.lookup.gridTitle')}
                  </div>
                  <p className="text-slate-600 dark:text-slate-300 text-xs leading-normal">
                    {t('modal.lookup.gridDescBefore')}{' '}
                    <strong>{t('modal.lookup.gridSwitchLabel')}</strong>{' '}
                    {t('modal.lookup.gridDescAfter')}
                  </p>
                </div>

                <div className="p-3.5 bg-gradient-to-r from-teal-50 to-indigo-50/50 dark:from-teal-950/45 dark:to-indigo-950/40 rounded-xl border border-teal-200 dark:border-teal-800/70 shadow-2xs space-y-2 md:col-span-2">
                  <div className="flex items-center gap-2 text-teal-800 dark:text-teal-300 font-bold text-xs sm:text-sm">
                    <Languages className="w-4 h-4 text-teal-600" />
                    {t('modal.lookup.imeTitle')}
                  </div>
                  <p className="text-slate-600 dark:text-slate-300 text-xs leading-relaxed">
                    {t('modal.lookup.imeDescBefore')}{' '}
                    <strong>{t('modal.lookup.imeMode')}</strong>
                    {t('modal.lookup.imeDescMid1')}{' '}
                    <code className="bg-white dark:bg-[#131c2e] px-1 py-0.5 rounded border border-teal-200 dark:border-teal-800/70 font-mono text-teal-900 dark:text-teal-200">
                      hana
                    </code>
                    ,{' '}
                    <code className="bg-white dark:bg-[#131c2e] px-1 py-0.5 rounded border border-teal-200 dark:border-teal-800/70 font-mono text-teal-900 dark:text-teal-200">
                      nihon
                    </code>
                    ,{' '}
                    <code className="bg-white dark:bg-[#131c2e] px-1 py-0.5 rounded border border-teal-200 dark:border-teal-800/70 font-mono text-teal-900 dark:text-teal-200">
                      gakusei
                    </code>
                    {t('modal.lookup.imeDescMid2')}
                  </p>
                </div>

                <div className="p-3.5 bg-gradient-to-r from-emerald-50 to-teal-50 dark:from-emerald-950/45 dark:to-teal-950/45 rounded-xl border border-emerald-200 dark:border-emerald-800/70 shadow-2xs space-y-2 md:col-span-2">
                  <div className="flex items-center gap-2 text-emerald-900 dark:text-emerald-200 font-bold text-xs sm:text-sm">
                    <Languages className="w-4 h-4 text-emerald-600" />
                    {t('modal.lookup.romajiTitle')}
                  </div>
                  <p className="text-slate-600 dark:text-slate-300 text-xs leading-relaxed">
                    {t('modal.lookup.romajiDescBefore')}{' '}
                    <strong>{t('modal.lookup.romajiSwitchLabel')}</strong>{' '}
                    {t('modal.lookup.romajiDescAfter')}
                  </p>
                </div>

                <div className="p-3.5 bg-white dark:bg-[#131c2e] rounded-xl border border-slate-200 dark:border-slate-700/80 shadow-2xs space-y-2 md:col-span-2">
                  <div className="flex items-center gap-2 text-teal-700 dark:text-teal-400 font-semibold text-xs sm:text-sm">
                    <ChevronRight className="w-4 h-4 text-teal-600" />
                    {t('modal.lookup.navTitle')}
                  </div>
                  <p className="text-slate-600 dark:text-slate-300 text-xs leading-normal">
                    {t('modal.lookup.navDesc')}
                  </p>
                </div>
              </div>

              <div className="p-3.5 bg-amber-50/80 dark:bg-amber-950/40 rounded-xl border border-amber-200 dark:border-amber-800/70 flex items-start gap-3">
                <Lightbulb className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <div className="text-xs text-amber-900 dark:text-amber-200">
                  <strong className="font-semibold">{t('modal.lookup.tipLabel')}</strong>{' '}
                  {t('modal.lookup.tipDesc')}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: CHROME EXTENSION v3.0.0 */}
          {activeTab === 'extension' && (
            <div className="space-y-4 animate-in fade-in duration-150">
              <div className="bg-gradient-to-br from-teal-900 via-slate-900 to-teal-950 p-4 rounded-xl text-white shadow-sm border border-teal-800/60">
                <div className="flex items-center gap-2 mb-1 text-teal-300 font-bold text-sm sm:text-base">
                  <Chrome className="w-5 h-5 text-teal-400" />
                  <span>{t('modal.extension.sectionTitle')}</span>
                </div>
                <p className="text-slate-300 text-xs leading-relaxed">
                  {t('modal.extension.sectionDesc')}
                </p>
              </div>

              <div className="space-y-3">
                <div className="p-3.5 bg-white dark:bg-[#131c2e] rounded-xl border border-slate-200 dark:border-slate-700/80 space-y-1.5 shadow-2xs">
                  <div className="flex items-center gap-2 font-bold text-teal-800 dark:text-teal-300 text-xs sm:text-sm">
                    <Scissors className="w-4 h-4 text-teal-600" />
                    {t('modal.extension.snipTitle')}
                  </div>
                  <p className="text-slate-600 dark:text-slate-300 text-xs leading-relaxed">
                    {t('modal.extension.snipDescBefore')}{' '}
                    <code className="bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 px-1.5 py-0.5 rounded font-mono font-bold">
                      Ctrl + Shift + K
                    </code>{' '}
                    {t('modal.extension.snipDescMid')}{' '}
                    <code className="bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 px-1.5 py-0.5 rounded font-mono font-bold">
                      Cmd + Shift + K
                    </code>{' '}
                    {t('modal.extension.snipDescAfter')}
                  </p>
                </div>

                <div className="p-3.5 bg-white dark:bg-[#131c2e] rounded-xl border border-slate-200 dark:border-slate-700/80 space-y-1.5 shadow-2xs">
                  <div className="flex items-center gap-2 font-bold text-teal-800 dark:text-teal-300 text-xs sm:text-sm">
                    <Layers className="w-4 h-4 text-teal-600" />
                    {t('modal.extension.floatTitle')}
                  </div>
                  <p className="text-slate-600 dark:text-slate-300 text-xs leading-relaxed">
                    {t('modal.extension.floatDesc')}
                  </p>
                </div>

                <div className="p-3.5 bg-white dark:bg-[#131c2e] rounded-xl border border-slate-200 dark:border-slate-700/80 space-y-1.5 shadow-2xs">
                  <div className="flex items-center gap-2 font-bold text-teal-800 dark:text-teal-300 text-xs sm:text-sm">
                    <BookOpen className="w-4 h-4 text-teal-600" />
                    {t('modal.extension.dictTitle')}
                  </div>
                  <p className="text-slate-600 dark:text-slate-300 text-xs leading-relaxed">
                    {t('modal.extension.dictDesc')}
                  </p>
                </div>
              </div>

              <div className="p-3 bg-teal-50 dark:bg-teal-950/60 rounded-xl text-xs text-teal-900 dark:text-teal-200 border border-teal-200 dark:border-teal-800/70 flex items-center justify-between">
                <span>
                  {t('modal.extension.footerHintBefore')}{' '}
                  <strong>{t('modal.extension.footerHintStrong')}</strong>{' '}
                  {t('modal.extension.footerHintAfter')}
                </span>
              </div>
            </div>
          )}

          {/* TAB 3: SCANNER & AI TRANSLATION */}
          {activeTab === 'scanner' && (
            <div className="space-y-4 animate-in fade-in duration-150">
              <div className="bg-gradient-to-br from-purple-50 to-teal-50/50 dark:from-purple-950/45 dark:to-teal-950/35 p-4 rounded-xl border border-purple-100 dark:border-purple-800/70">
                <h3 className="font-bold text-purple-900 dark:text-purple-200 text-sm sm:text-base flex items-center gap-2 mb-1">
                  <Camera className="w-4 h-4 text-purple-600" />
                  {t('modal.scanner.sectionTitle')}
                </h3>
                <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                  {t('modal.scanner.sectionDesc')}
                </p>
              </div>

              <div className="space-y-3">
                <div className="p-3.5 bg-white dark:bg-[#131c2e] rounded-xl border border-slate-200 dark:border-slate-700/80 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 font-semibold text-teal-800 dark:text-teal-300 text-xs sm:text-sm">
                      <Camera className="w-4 h-4 text-teal-600" />
                      {t('modal.scanner.ocrTitle')}
                    </div>
                    {onOpenScanner && (
                      <button
                        onClick={() => {
                          onClose();
                          onOpenScanner();
                        }}
                        className="px-2.5 py-1 text-xs font-semibold text-teal-700 dark:text-teal-400 bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/50 rounded-lg border border-teal-200 dark:border-teal-800/70 transition-colors cursor-pointer flex items-center gap-1"
                      >
                        {t('modal.scanner.openScanner')} <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  <p className="text-slate-600 dark:text-slate-300 text-xs leading-relaxed">
                    {t('modal.scanner.ocrDesc')}
                  </p>
                </div>

                <div className="p-3.5 bg-white dark:bg-[#131c2e] rounded-xl border border-slate-200 dark:border-slate-700/80 space-y-1.5">
                  <div className="flex items-center gap-2 font-semibold text-purple-800 dark:text-purple-300 text-xs sm:text-sm">
                    <Languages className="w-4 h-4 text-purple-600" />
                    {t('modal.scanner.transTitle')}
                  </div>
                  <p className="text-slate-600 dark:text-slate-300 text-xs leading-relaxed">
                    {t('modal.scanner.transDesc')}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: 214 KANGXI RADICALS */}
          {activeTab === 'radicals' && (
            <div className="space-y-4 animate-in fade-in duration-150">
              <div className="bg-gradient-to-br from-amber-50 to-teal-50/50 dark:from-amber-950/40 dark:to-teal-950/35 p-4 rounded-xl border border-amber-100 dark:border-amber-800/70">
                <h3 className="font-bold text-amber-900 dark:text-amber-200 text-sm sm:text-base flex items-center gap-2 mb-1">
                  <Bookmark className="w-4 h-4 text-amber-600" />
                  {t('modal.radicals.sectionTitle')}
                </h3>
                <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                  {t('modal.radicals.sectionDesc')}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-3.5 bg-white dark:bg-[#131c2e] rounded-xl border border-slate-200 dark:border-slate-700/80 shadow-2xs space-y-2">
                  <div className="flex items-center gap-2 text-amber-800 dark:text-amber-300 font-semibold text-xs sm:text-sm">
                    <Layers className="w-4 h-4 text-amber-600" />
                    {t('modal.radicals.strokeTitle')}
                  </div>
                  <p className="text-slate-600 dark:text-slate-300 text-xs leading-normal">
                    {t('modal.radicals.strokeDesc')}
                  </p>
                </div>

                <div className="p-3.5 bg-white dark:bg-[#131c2e] rounded-xl border border-slate-200 dark:border-slate-700/80 shadow-2xs space-y-2">
                  <div className="flex items-center gap-2 text-teal-800 dark:text-teal-300 font-semibold text-xs sm:text-sm">
                    <Search className="w-4 h-4 text-teal-600" />
                    {t('modal.radicals.listTitle')}
                  </div>
                  <p className="text-slate-600 dark:text-slate-300 text-xs leading-normal">
                    {t('modal.radicals.listDesc')}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: ANKI & COPYING */}
          {activeTab === 'anki' && (
            <div className="space-y-4 animate-in fade-in duration-150">
              <div className="bg-gradient-to-br from-indigo-50 to-teal-50/50 dark:from-indigo-950/45 dark:to-teal-950/35 p-4 rounded-xl border border-indigo-100 dark:border-indigo-800/70">
                <h3 className="font-bold text-indigo-900 dark:text-indigo-200 text-sm sm:text-base flex items-center gap-2 mb-1">
                  <Copy className="w-4 h-4 text-indigo-600" />
                  {t('modal.anki.sectionTitle')}
                </h3>
                <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                  {t('modal.anki.sectionDesc')}
                </p>
              </div>

              <div className="space-y-3">
                <div className="flex items-start gap-3 p-3 bg-white dark:bg-[#131c2e] rounded-xl border border-slate-200 dark:border-slate-700/80">
                  <div className="w-7 h-7 rounded-lg bg-teal-100 dark:bg-teal-900/50 text-teal-800 dark:text-teal-300 flex items-center justify-center font-bold text-xs shrink-0 mt-0.5">
                    1
                  </div>
                  <div>
                    <h4 className="font-semibold text-slate-800 dark:text-slate-100 text-xs sm:text-sm">
                      {t('modal.anki.pngTitle')}
                    </h4>
                    <p className="text-slate-600 dark:text-slate-300 text-xs mt-0.5">
                      {t('modal.anki.pngDescBefore')}{' '}
                      <span className="px-1.5 py-0.5 bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded text-slate-700 dark:text-slate-200 font-mono text-[11px]">
                        {t('modal.anki.pngBadge')}
                      </span>
                      {t('modal.anki.pngDescMid')}{' '}
                      <code className="bg-slate-100 dark:bg-slate-800 px-1 py-0.5 rounded text-slate-800 dark:text-slate-100 font-mono">
                        Ctrl + V
                      </code>{' '}
                      {t('modal.anki.pngDescAfter')}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3 bg-white dark:bg-[#131c2e] rounded-xl border border-slate-200 dark:border-slate-700/80">
                  <div className="w-7 h-7 rounded-lg bg-indigo-100 dark:bg-indigo-900/50 text-indigo-800 dark:text-indigo-300 flex items-center justify-center font-bold text-xs shrink-0 mt-0.5">
                    2
                  </div>
                  <div>
                    <h4 className="font-semibold text-slate-800 dark:text-slate-100 text-xs sm:text-sm">
                      {t('modal.anki.svgTitle')}
                    </h4>
                    <p className="text-slate-600 dark:text-slate-300 text-xs mt-0.5">
                      {t('modal.anki.svgDescBefore')}{' '}
                      <span className="px-1.5 py-0.5 bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded text-slate-700 dark:text-slate-200 font-mono text-[11px]">
                        {t('modal.anki.svgBadge')}
                      </span>{' '}
                      {t('modal.anki.svgDescAfter')}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3 bg-white dark:bg-[#131c2e] rounded-xl border border-slate-200 dark:border-slate-700/80">
                  <div className="w-7 h-7 rounded-lg bg-amber-100 dark:bg-amber-900/45 text-amber-800 dark:text-amber-300 flex items-center justify-center font-bold text-xs shrink-0 mt-0.5">
                    3
                  </div>
                  <div>
                    <h4 className="font-semibold text-slate-800 dark:text-slate-100 text-xs sm:text-sm">
                      {t('modal.anki.batchTitle')}
                    </h4>
                    <p className="text-slate-600 dark:text-slate-300 text-xs mt-0.5">
                      {t('modal.anki.batchDesc')}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 6: CSV EXPORT & PRINT */}
          {activeTab === 'export' && (
            <div className="space-y-4 animate-in fade-in duration-150">
              <div className="bg-gradient-to-br from-emerald-50 to-teal-50/50 dark:from-emerald-950/50 dark:to-teal-950/35 p-4 rounded-xl border border-emerald-100 dark:border-emerald-800/70">
                <h3 className="font-bold text-emerald-900 dark:text-emerald-200 text-sm sm:text-base flex items-center gap-2 mb-1">
                  <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
                  {t('modal.export.sectionTitle')}
                </h3>
                <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                  {t('modal.export.sectionDesc')}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="p-3.5 bg-white dark:bg-[#131c2e] rounded-xl border border-slate-200 dark:border-slate-700/80 shadow-2xs space-y-2">
                  <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400 font-semibold text-xs sm:text-sm">
                    <Table className="w-4 h-4 text-emerald-600" />
                    {t('modal.export.gdocsTitle')}
                  </div>
                  <p className="text-slate-600 dark:text-slate-300 text-xs leading-normal">
                    {t('modal.export.gdocsDesc')}
                  </p>
                </div>

                <div className="p-3.5 bg-white dark:bg-[#131c2e] rounded-xl border border-slate-200 dark:border-slate-700/80 shadow-2xs space-y-2">
                  <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400 font-semibold text-xs sm:text-sm">
                    <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
                    {t('modal.export.csvTitle')}
                  </div>
                  <p className="text-slate-600 dark:text-slate-300 text-xs leading-normal">
                    {t('modal.export.csvDesc')}
                  </p>
                </div>

                <div className="p-3.5 bg-white dark:bg-[#131c2e] rounded-xl border border-slate-200 dark:border-slate-700/80 shadow-2xs space-y-2">
                  <div className="flex items-center gap-2 text-teal-700 dark:text-teal-400 font-semibold text-xs sm:text-sm">
                    <Printer className="w-4 h-4 text-teal-600" />
                    {t('modal.export.printTitle')}
                  </div>
                  <p className="text-slate-600 dark:text-slate-300 text-xs leading-normal">
                    {t('modal.export.printDesc')}
                  </p>
                </div>
              </div>

              <div className="p-3 bg-slate-100 dark:bg-slate-800 rounded-xl text-xs text-slate-600 dark:text-slate-300 flex items-center gap-2 border border-slate-200 dark:border-slate-700/80">
                <Layers className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" />
                <span>{t('modal.export.compatNote')}</span>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-3.5 bg-slate-50 dark:bg-slate-900 border-t border-slate-200 dark:border-slate-700/80 shrink-0">
          <label className="flex items-center gap-2 cursor-pointer text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors select-none text-xs sm:text-sm">
            <input
              type="checkbox"
              checked={dontShowAgain}
              onChange={(e) => setDontShowAgain(e.target.checked)}
              className="w-4 h-4 text-teal-600 rounded border-slate-300 dark:border-slate-600 focus:ring-teal-500 cursor-pointer"
            />
            <span>{t('modal.footer.dontShowAgain')}</span>
          </label>

          <button
            onClick={handleClose}
            className="px-5 py-2 text-xs sm:text-[13px] font-bold text-white bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-700 hover:to-emerald-700 rounded-xl shadow-md shadow-teal-900/15 transition-all cursor-pointer flex items-center gap-1.5 active:scale-98"
          >
            <span>{t('modal.footer.confirmBtn')}</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
