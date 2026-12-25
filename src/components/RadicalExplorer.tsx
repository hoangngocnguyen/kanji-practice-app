import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Grid, Layers3, X } from 'lucide-react';
import { KanjiCatalogEntry, loadKanjiJoyoCatalog } from '../services/kanjiLevelService';
import { RadicalWorkshopPanel } from './radicals/RadicalWorkshopPanel';
import { RadicalDirectoryView } from './radicals/RadicalDirectoryView';
import { findRadicalInfoByAny } from '../services/radicalClusterService';
import { getRadicalCanonicalPath } from '../utils/seoSlug';
import { useLocale } from '../context/LocaleContext';

interface RadicalExplorerProps {
  onSelectKanji?: (kanji: string) => void;
  onClose?: () => void;
}

type ExplorerTab = 'map214' | 'phonetic';

export const RadicalExplorer: React.FC<RadicalExplorerProps> = ({
  onSelectKanji,
  onClose,
}) => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { t } = useTranslation('tools');
  const { toLocalePath } = useLocale();

  const tabParam = searchParams.get('tab');
  const stemParam = searchParams.get('stem');
  const radicalParam = searchParams.get('radical');
  const kanjiParam = searchParams.get('kanji');

  const resolveTabFromParams = (): ExplorerTab => {
    if (tabParam === 'phonetic' || tabParam === 'workshop' || stemParam || (kanjiParam && !radicalParam)) {
      return 'phonetic';
    }
    return 'map214';
  };

  const [activeTab, setActiveTab] = useState<ExplorerTab>(resolveTabFromParams);
  const [catalog, setCatalog] = useState<KanjiCatalogEntry[]>([]);

  useEffect(() => {
    let active = true;
    loadKanjiJoyoCatalog()
      .then((data) => {
        if (active) setCatalog(data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  // Redirect legacy ?radical= links straight to the clean canonical /bo-thu/:slug page
  useEffect(() => {
    if (radicalParam && !stemParam) {
      const info = findRadicalInfoByAny(radicalParam);
      if (info) {
        navigate(toLocalePath(getRadicalCanonicalPath(info)), { replace: true });
        if (onClose) onClose();
        return;
      }
    }
    setActiveTab(resolveTabFromParams());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tabParam, stemParam, radicalParam, kanjiParam]);

  const handleSwitchTab = (nextTab: ExplorerTab) => {
    setActiveTab(nextTab);
    const next = new URLSearchParams();
    next.set('tab', nextTab);
    setSearchParams(next, { replace: true });
  };

  return (
    <div className="w-full space-y-5 pb-10 animate-in fade-in duration-150">
      {/* Compact Header & Clean 2-Tab Switcher */}
      <div className="bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200 dark:border-slate-700/80 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <h1 className="text-lg sm:text-xl font-black text-slate-900 dark:text-slate-100 tracking-tight">
          {t('radicalsExplorer.title')}
        </h1>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-0.5 p-0.5 bg-slate-100 dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700/80">
            <button
              type="button"
              onClick={() => handleSwitchTab('map214')}
              className={`px-3 py-1.5 min-h-[34px] rounded-md text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                activeTab === 'map214'
                  ? 'bg-teal-700 text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Grid className="w-3.5 h-3.5 shrink-0" />
              <span>{t('radicalsExplorer.tabMap214')}</span>
            </button>

            <button
              type="button"
              onClick={() => handleSwitchTab('phonetic')}
              className={`px-3 py-1.5 min-h-[34px] rounded-md text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                activeTab === 'phonetic'
                  ? 'bg-teal-700 text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Layers3 className="w-3.5 h-3.5 shrink-0" />
              <span>{t('radicalsExplorer.tabWorkshop')}</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => navigate(toLocalePath('/pronunciation?tab=rules'))}
            className="px-3 py-1.5 min-h-[34px] rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-teal-50 dark:hover:bg-teal-950/60 text-slate-700 dark:text-slate-200 hover:text-teal-800 dark:hover:text-teal-300 border border-slate-200 dark:border-slate-700/80 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            {t('radicalsExplorer.pronunciationTipBtn')}
          </button>

          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
              title={t('radicalsExplorer.closeTitle')}
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* TAB 1: SINGLE UNIFIED 214 KANGXI RADICALS DIRECTORY */}
      {activeTab === 'map214' && (
        <RadicalDirectoryView onNavigate={onClose} />
      )}

      {/* TAB 2: PHONETIC STEM BUILDER */}
      {activeTab === 'phonetic' && (
        <RadicalWorkshopPanel
          catalog={catalog}
          initialStem={stemParam}
          initialKanji={kanjiParam}
          onInspectKanji={onSelectKanji}
        />
      )}
    </div>
  );
};
