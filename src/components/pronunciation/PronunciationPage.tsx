import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Layers3,
  PenTool,
  Puzzle,
  Search,
  Volume2,
} from 'lucide-react';
import { KANJI_DICTIONARY, SINO_VIETNAMESE_MAP } from '../../data/kanjiDictionary';
import {
  HOMOPHONE_CLUSTERS,
  ONSET_RULE_GROUPS,
  RHYME_RULE_GROUPS,
} from '../../data/pronunciationRulesData';
import { KanjiCatalogEntry, loadKanjiJoyoCatalog } from '../../services/kanjiLevelService';
import { getKanjiFamilyContext } from '../../services/kanjiFamilyService';
import {
  formatKanaMacronRomaji,
  katakanaToHiragana,
} from '../../utils/kanjiPhonologyEngine';
import { speakJapanese } from '../../utils/speech';
import { DecoderQuizPanel } from '../radicals/DecoderQuizPanel';
import { useLocale } from '../../context/LocaleContext';
import { getEnglishMeaningsSync, preloadEnglishMeanings } from '../../services/kanjiEnService';

interface PronunciationPageProps {
  onSelectKanji?: (kanji: string) => void;
}

type PronunciationTab = 'rules' | 'quiz';
type RuleStepTab = 'step1_onset' | 'step2_rhyme' | 'step3_cluster';

export const PronunciationPage: React.FC<PronunciationPageProps> = ({
  onSelectKanji,
}) => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { t } = useTranslation('tools');
  const { isEn, showHanViet, toLocalePath } = useLocale();
  const [enReady, setEnReady] = useState(false);

  const tabParam = searchParams.get('tab');
  const kanjiParam = searchParams.get('kanji');

  const [activeTab, setActiveTab] = useState<PronunciationTab>(
    tabParam === 'quiz' ? 'quiz' : 'rules'
  );
  const [ruleStep, setRuleStep] = useState<RuleStepTab>('step1_onset');
  const [selectedOnsetGroup, setSelectedOnsetGroup] = useState<number>(6);
  const [selectedRhymeGroup, setSelectedRhymeGroup] = useState<number>(2);
  const [selectedClusterId, setSelectedClusterId] = useState<string>('chou');

  const [catalog, setCatalog] = useState<KanjiCatalogEntry[]>([]);
  const [lookupInput, setLookupInput] = useState<string>('');
  const [activeKanji, setActiveKanji] = useState<string>(kanjiParam || '長');

  useEffect(() => {
    let active = true;
    loadKanjiJoyoCatalog()
      .then((data) => {
        if (active) setCatalog(data);
      })
      .catch(() => {});
    if (isEn) {
      preloadEnglishMeanings()
        .then(() => {
          if (active) setEnReady(true);
        })
        .catch(() => {});
    }
    return () => {
      active = false;
    };
  }, [isEn]);

  useEffect(() => {
    if (tabParam === 'quiz' || tabParam === 'rules') {
      setActiveTab(tabParam);
    }
    if (kanjiParam) {
      setActiveKanji(kanjiParam);
    }
  }, [tabParam, kanjiParam]);

  const handleSwitchTab = (tab: PronunciationTab) => {
    setActiveTab(tab);
    const next = new URLSearchParams(searchParams);
    next.set('tab', tab);
    setSearchParams(next, { replace: true });
  };

  const catalogMap = useMemo(() => {
    const map = new Map<string, KanjiCatalogEntry>();
    catalog.forEach((c) => map.set(c.c, c));
    return map;
  }, [catalog]);

  // Quick search suggestions (matches Kanji, Han-Viet, or meaning)
  const searchMatches = useMemo(() => {
    const q = lookupInput.trim().toLowerCase();
    if (!q) return [];
    const results: Array<{ kanji: string; hv: string; hira: string; romaji: string }> = [];

    for (const c of catalog) {
      if (results.length >= 10) break;
      const hv = c.hv || '';
      const enList = isEn && enReady ? getEnglishMeaningsSync(c.c) || [] : [];
      const matchesMeaning = isEn
        ? enList.some((v) => v.toLowerCase().includes(q)) ||
          c.on.some((o) => formatKanaMacronRomaji(o).toLowerCase().includes(q))
        : hv.toLowerCase().includes(q) || c.vi.some((v) => v.toLowerCase().includes(q));
      if (c.c === q || matchesMeaning) {
        const rawOn = c.on[0] || '';
        results.push({
          kanji: c.c,
          hv,
          hira: rawOn ? katakanaToHiragana(rawOn) : '',
          romaji: rawOn ? formatKanaMacronRomaji(rawOn) : '',
        });
      }
    }
    return results;
  }, [lookupInput, catalog, isEn, enReady]);

  const activeEntry = catalogMap.get(activeKanji);
  const activeDict = KANJI_DICTIONARY[activeKanji];
  const activeHv =
    activeEntry?.hv || activeDict?.hanViet || SINO_VIETNAMESE_MAP[activeKanji] || '—';
  const activeOn = activeEntry?.on || activeDict?.on || [];
  const activeKun = activeEntry?.kun || activeDict?.kun || [];
  const activeEnList = isEn && enReady ? getEnglishMeaningsSync(activeKanji) : undefined;
  const activeMeaning = isEn
    ? (activeEnList && activeEnList.slice(0, 3).join(', ')) || t('decoder.updatingMeaning')
    : (activeEntry?.vi && activeEntry.vi.slice(0, 3).join(', ')) ||
      (activeDict?.meanings && activeDict.meanings.slice(0, 3).join(', ')) ||
      t('decoder.updatingMeaning');

  const familyCtx = useMemo(
    () =>
      getKanjiFamilyContext(activeKanji, {
        hanViet: activeHv,
        on: activeOn,
        kun: activeKun,
      }),
    [activeKanji, activeHv, activeOn, activeKun]
  );

  const bestMatch = familyCtx.phonology.bestMatch;

  const activeOnsetRule =
    ONSET_RULE_GROUPS.find((g) => g.groupNumber === selectedOnsetGroup) ||
    ONSET_RULE_GROUPS[0];
  const activeRhymeRule =
    RHYME_RULE_GROUPS.find((g) => g.groupNumber === selectedRhymeGroup) ||
    RHYME_RULE_GROUPS[0];
  const activeCluster =
    HOMOPHONE_CLUSTERS.find((cl) => cl.id === selectedClusterId) ||
    HOMOPHONE_CLUSTERS[0];

  const matchedHomophoneCluster = useMemo(() => {
    if (!bestMatch?.matchedClusterId) return null;
    return HOMOPHONE_CLUSTERS.find((c) => c.id === bestMatch.matchedClusterId) || null;
  }, [bestMatch?.matchedClusterId]);

  const handlePickKanji = (kanji: string) => {
    setActiveKanji(kanji);
  };

  const formattedOnDisplay =
    activeOn.length > 0
      ? activeOn
          .slice(0, 2)
          .map((r) => `${katakanaToHiragana(r)} (${formatKanaMacronRomaji(r)})`)
          .join(' · ')
      : '—';

  const formattedKunDisplay =
    activeKun.length > 0
      ? activeKun
          .slice(0, 2)
          .map((r) => `${r} (${formatKanaMacronRomaji(r.replace(/\./g, ''))})`)
          .join(' · ')
      : '—';

  return (
    <div className="w-full space-y-5 pb-10 animate-in fade-in duration-150">
      {/* Compact Header */}
      <div className="bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200 dark:border-slate-700/80 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => navigate(toLocalePath('/radicals'))}
            className="px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-teal-50 dark:hover:bg-teal-950/60 text-slate-700 dark:text-slate-200 hover:text-teal-800 dark:hover:text-teal-300 border border-slate-200 dark:border-slate-700/80 hover:border-teal-200 text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
            <span>{t('pronunciation.backRadicals')}</span>
          </button>

          <h1 className="text-lg sm:text-xl font-black text-slate-900 dark:text-slate-100 tracking-tight">
            {isEn ? t('pronunciation.titleEn') : t('pronunciation.title')}
          </h1>
        </div>

        <div className="flex items-center gap-0.5 p-0.5 bg-slate-100 dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700/80 w-fit">
          <button
            type="button"
            onClick={() => handleSwitchTab('rules')}
            className={`px-3 py-1.5 rounded-md text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'rules'
                ? 'bg-teal-700 text-white shadow-2xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5 shrink-0" />
            <span>{t('pronunciation.tabRules')}</span>
          </button>

          <button
            type="button"
            onClick={() => handleSwitchTab('quiz')}
            className={`px-3 py-1.5 rounded-md text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'quiz'
                ? 'bg-teal-700 text-white shadow-2xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Puzzle className="w-3.5 h-3.5 shrink-0" />
            <span>{t('pronunciation.tabQuiz')}</span>
          </button>
        </div>
      </div>

      {/* TAB 1: 3-STEP RULES + LIVE 3-SECOND LOOKUP */}
      {activeTab === 'rules' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* LEFT COLUMN: 3-STEP SWITCHER (Hidden Vietnamese phonology table in EN mode) */}
          <div className="lg:col-span-6 bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200 dark:border-slate-700/80 p-5 space-y-4">
            {isEn || !showHanViet ? (
              <div className="rounded-xl bg-teal-50/70 dark:bg-teal-950/50 border border-teal-200 dark:border-teal-800/70 p-4 text-xs sm:text-sm text-teal-950 dark:text-teal-100 leading-relaxed">
                {t('pronunciation.enHiddenBanner')}
              </div>
            ) : (
              <>
            {/* Compact 3-Step Segmented Switcher */}
            <div className="grid grid-cols-3 gap-0.5 p-0.5 bg-slate-100 dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700/80">
              <button
                type="button"
                onClick={() => setRuleStep('step1_onset')}
                className={`px-2 py-1.5 rounded-md text-xs font-bold transition-colors cursor-pointer whitespace-nowrap truncate ${
                  ruleStep === 'step1_onset'
                    ? 'bg-teal-700 text-white shadow-2xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {t('pronunciation.step1')}
              </button>
              <button
                type="button"
                onClick={() => setRuleStep('step2_rhyme')}
                className={`px-2 py-1.5 rounded-md text-xs font-bold transition-colors cursor-pointer whitespace-nowrap truncate ${
                  ruleStep === 'step2_rhyme'
                    ? 'bg-teal-700 text-white shadow-2xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {t('pronunciation.step2')}
              </button>
              <button
                type="button"
                onClick={() => setRuleStep('step3_cluster')}
                className={`px-2 py-1.5 rounded-md text-xs font-bold transition-colors cursor-pointer whitespace-nowrap truncate ${
                  ruleStep === 'step3_cluster'
                    ? 'bg-teal-700 text-white shadow-2xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {t('pronunciation.step3')}
              </button>
            </div>

            {/* STEP 1: 7 ONSET GROUPS */}
            {!(isEn || !showHanViet) && ruleStep === 'step1_onset' && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {ONSET_RULE_GROUPS.map((grp) => {
                    const isActive = grp.groupNumber === activeOnsetRule.groupNumber;
                    return (
                      <button
                        key={grp.groupNumber}
                        type="button"
                        onClick={() => {
                          setSelectedOnsetGroup(grp.groupNumber);
                          if (grp.samples[0]) handlePickKanji(grp.samples[0].kanji);
                        }}
                        className={`p-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                          isActive
                            ? 'bg-teal-50 dark:bg-teal-950/60 border-teal-400 text-teal-950 dark:text-teal-100'
                            : 'bg-slate-50/70 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border-slate-200 dark:border-slate-700/80 text-slate-800 dark:text-slate-100'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-extrabold">
                            {grp.groupNumber}. {grp.hvLabel}
                          </span>
                        </div>
                        <span className="font-mono text-xs font-bold text-teal-700 dark:text-teal-400 block mt-0.5">
                          → {grp.jpLabel}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
                  <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
                    {activeOnsetRule.summary}
                  </p>

                  {activeOnsetRule.branches && (
                    <ul className="space-y-1 text-xs text-slate-600 dark:text-slate-300 pl-3.5 list-disc">
                      {activeOnsetRule.branches.map((branch) => (
                        <li key={branch}>{branch}</li>
                      ))}
                    </ul>
                  )}

                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {activeOnsetRule.samples.map((sp) => (
                      <button
                        key={sp.kanji}
                        type="button"
                        onClick={() => handlePickKanji(sp.kanji)}
                        className={`px-2.5 py-1.5 rounded-xl border text-xs flex items-center gap-1.5 cursor-pointer transition-colors ${
                          activeKanji === sp.kanji
                            ? 'bg-teal-700 border-teal-700 text-white'
                            : 'bg-white dark:bg-[#131c2e] hover:bg-teal-50 dark:hover:bg-teal-950/60 border-slate-200 dark:border-slate-700/80 text-slate-800 dark:text-slate-100'
                        }`}
                      >
                        <span className="font-kanji text-base font-black">{sp.kanji}</span>
                        <span className="font-bold">{sp.hv}</span>
                        <span className={activeKanji === sp.kanji ? 'text-teal-100' : 'text-slate-400'}>
                          →
                        </span>
                        <span className="font-kanji font-bold">
                          {sp.kana} ({sp.romaji})
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* STEP 2: 5 RHYME + CODA GROUPS WITH SUB-RHYMES */}
            {!(isEn || !showHanViet) && ruleStep === 'step2_rhyme' && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {RHYME_RULE_GROUPS.map((grp) => {
                    const isActive = grp.groupNumber === activeRhymeRule.groupNumber;
                    return (
                      <button
                        key={grp.groupNumber}
                        type="button"
                        onClick={() => {
                          setSelectedRhymeGroup(grp.groupNumber);
                          const firstSample = grp.subRules[0]?.samples[0];
                          if (firstSample) handlePickKanji(firstSample.kanji);
                        }}
                        className={`p-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                          isActive
                            ? 'bg-teal-50 dark:bg-teal-950/60 border-teal-400 text-teal-950 dark:text-teal-100'
                            : 'bg-slate-50/70 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border-slate-200 dark:border-slate-700/80 text-slate-800 dark:text-slate-100'
                        }`}
                      >
                        <span className="text-xs font-extrabold block">
                          {grp.groupNumber}. {grp.codaTitle}
                        </span>
                        <span className="font-mono text-xs font-bold text-teal-700 dark:text-teal-400 block mt-0.5">
                          {grp.jpResult}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-3">
                  <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
                    {activeRhymeRule.shortDesc}
                  </p>

                  <div className="space-y-3 divide-y divide-slate-100 dark:divide-slate-800">
                    {activeRhymeRule.subRules.map((sub) => (
                      <div key={sub.hvRhyme} className="pt-2.5 first:pt-0 space-y-1.5">
                        <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs">
                          <span className="font-extrabold text-slate-900 dark:text-slate-100">
                            {t('pronunciation.rhymePrefix', { rhyme: sub.hvRhyme })}
                          </span>
                          <span className="font-mono font-bold text-teal-700 dark:text-teal-400">
                            → {sub.jpEnding}
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {sub.samples.map((sp) => (
                            <button
                              key={`${sub.hvRhyme}-${sp.kanji}`}
                              type="button"
                              onClick={() => handlePickKanji(sp.kanji)}
                              className={`px-2.5 py-1 rounded-xl border text-xs flex items-center gap-1.5 cursor-pointer transition-colors ${
                                activeKanji === sp.kanji
                                  ? 'bg-teal-700 border-teal-700 text-white'
                                  : 'bg-white dark:bg-[#131c2e] hover:bg-teal-50 dark:hover:bg-teal-950/60 border-slate-200 dark:border-slate-700/80 text-slate-800 dark:text-slate-100'
                              }`}
                            >
                              <span className="font-kanji text-base font-black">{sp.kanji}</span>
                              <span className="font-bold">{sp.hv}</span>
                              <span className={activeKanji === sp.kanji ? 'text-teal-100' : 'text-slate-400'}>
                                ·
                              </span>
                              <span className="font-kanji font-bold">
                                {sp.kana} ({sp.romaji})
                              </span>
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* STEP 3: 7 HOMOPHONE CLUSTERS ("HỌC 1 BIẾT 10") */}
            {!(isEn || !showHanViet) && ruleStep === 'step3_cluster' && (
              <div className="space-y-4">
                <div className="flex flex-wrap gap-1.5">
                  {HOMOPHONE_CLUSTERS.map((cl) => {
                    const isActive = cl.id === activeCluster.id;
                    return (
                      <button
                        key={cl.id}
                        type="button"
                        onClick={() => {
                          setSelectedClusterId(cl.id);
                          if (cl.items[0]) handlePickKanji(cl.items[0].kanji);
                        }}
                        className={`px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer transition-colors flex items-center gap-1.5 ${
                          isActive
                            ? 'bg-teal-700 border-teal-700 text-white'
                            : 'bg-slate-50 dark:bg-slate-900 hover:bg-teal-50 dark:hover:bg-teal-950/60 border-slate-200 dark:border-slate-700/80 text-slate-800 dark:text-slate-100'
                        }`}
                      >
                        <span className="font-kanji text-sm font-black">{cl.kana}</span>
                        <span className={isActive ? 'text-teal-100' : 'text-slate-500 dark:text-slate-400'}>
                          ({cl.romaji})
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
                      {activeCluster.title}
                    </h3>
                    <button
                      type="button"
                      onClick={() => speakJapanese(activeCluster.kana)}
                      className="px-2.5 py-1 rounded-lg bg-slate-50 dark:bg-slate-900 hover:bg-teal-50 dark:hover:bg-teal-950/60 text-slate-600 dark:text-slate-300 hover:text-teal-700 dark:hover:text-teal-300 border border-slate-200 dark:border-slate-700/80 text-xs font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      <span>{t('pronunciation.listenBtn')}</span>
                    </button>
                  </div>

                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {activeCluster.tip}
                  </p>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {activeCluster.items.map((item) => {
                      const isSelected = item.kanji === activeKanji;
                      return (
                        <button
                          key={item.kanji}
                          type="button"
                          onClick={() => handlePickKanji(item.kanji)}
                          className={`p-2.5 rounded-xl border text-left transition-colors cursor-pointer flex items-center gap-2.5 ${
                            isSelected
                              ? 'bg-teal-50 dark:bg-teal-950/60 border-teal-400 text-teal-950 dark:text-teal-100'
                              : 'bg-slate-50/70 dark:bg-slate-900 hover:bg-teal-50/60 dark:hover:bg-teal-950/60 border-slate-200 dark:border-slate-700/80 text-slate-800 dark:text-slate-100'
                          }`}
                        >
                          <span className="font-kanji text-2xl font-black text-slate-900 dark:text-slate-100 shrink-0">
                            {item.kanji}
                          </span>
                          <div className="min-w-0">
                            <span className="block text-xs font-extrabold text-teal-800 dark:text-teal-300 truncate">
                              {item.hv}
                            </span>
                            <span className="block text-[11px] text-slate-500 dark:text-slate-400 truncate">
                              {item.meaning}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

              </>
            )}

            {/* ON vs KUN usage note */}
            <div className="pt-4 border-t border-slate-200/80 dark:border-slate-700/80 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="space-y-1">
                <span className="font-extrabold text-sky-800 dark:text-sky-300 block">
                  {t('pronunciation.whenOnTitle')}
                </span>
                <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                  {t('pronunciation.whenOnDesc')}
                </p>
              </div>
              <div className="space-y-1">
                <span className="font-extrabold text-emerald-800 dark:text-emerald-300 block">
                  {t('pronunciation.whenKunTitle')}
                </span>
                <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                  {t('pronunciation.whenKunDesc')}
                </p>
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: LIVE 3-SECOND KANJI DECODER & RELATED CLUSTERS */}
          <div className="lg:col-span-6 bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200 dark:border-slate-700/80 p-5 space-y-4">
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={lookupInput}
                onChange={(e) => setLookupInput(e.target.value)}
                placeholder={isEn ? t('pronunciation.lookupPlaceholderEn') : t('pronunciation.lookupPlaceholder')}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 focus:bg-white dark:focus:bg-slate-900 border border-slate-200 dark:border-slate-700/80 text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:border-teal-600"
              />
            </div>

            {searchMatches.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {searchMatches.map((m) => (
                  <button
                    key={m.kanji}
                    type="button"
                    onClick={() => {
                      handlePickKanji(m.kanji);
                      setLookupInput('');
                    }}
                    className="px-2.5 py-1 rounded-lg bg-slate-50 dark:bg-slate-900 hover:bg-teal-50 dark:hover:bg-teal-950/60 border border-slate-200 dark:border-slate-700/80 text-xs font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5 cursor-pointer"
                  >
                    <span className="font-kanji text-base font-black">{m.kanji}</span>
                    {showHanViet && <span>{m.hv}</span>}
                    {m.hira && (
                      <span className="text-sky-700 dark:text-sky-300 font-normal">
                        ({m.hira})
                      </span>
                    )}
                  </button>
                ))}
              </div>
            )}

            {/* Selected Kanji Hero */}
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-4">
              <div className="flex items-center gap-4">
                <div className="w-20 h-20 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 flex flex-col items-center justify-center shrink-0">
                  <span className="font-kanji text-4xl font-black text-slate-900 dark:text-slate-100 leading-none">
                    {activeKanji}
                  </span>
                  {showHanViet && (
                    <span className="text-[11px] font-extrabold text-teal-700 dark:text-teal-400 mt-1">
                      {activeHv}
                    </span>
                  )}
                </div>

                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-lg font-extrabold text-slate-900 dark:text-slate-100 leading-snug">
                      {activeMeaning}
                    </h3>
                    {activeOn.length > 0 && (
                      <button
                        type="button"
                        onClick={() => speakJapanese(katakanaToHiragana(activeOn[0]))}
                        className="p-2 rounded-lg bg-slate-50 dark:bg-slate-900 hover:bg-teal-50 dark:hover:bg-teal-950/60 text-slate-600 dark:text-slate-300 hover:text-teal-700 dark:hover:text-teal-300 border border-slate-200 dark:border-slate-700/80 cursor-pointer shrink-0"
                        title={t('pronunciation.listenOnTitle')}
                      >
                        <Volume2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  <div className="space-y-0.5 text-xs">
                    <p className="text-slate-600 dark:text-slate-300">
                      <span className="font-bold">ON:</span>{' '}
                      <strong className="text-sky-800 dark:text-sky-300 font-kanji">{formattedOnDisplay}</strong>
                    </p>
                    <p className="text-slate-600 dark:text-slate-300">
                      <span className="font-bold">KUN:</span>{' '}
                      <strong className="text-emerald-800 dark:text-emerald-300 font-kanji">{formattedKunDisplay}</strong>
                    </p>
                  </div>
                </div>
              </div>

              {/* 3-SECOND FORMULA BREAKDOWN (VI / Han-Viet only) */}
              {!isEn && showHanViet && (
                <>
                  {bestMatch ? (
                    <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-extrabold text-slate-800 dark:text-slate-100">
                          {t('pronunciation.formulaTitle')}
                        </span>
                        <span
                          className={`text-xs font-bold ${
                            bestMatch.confidence === 'exact_rule'
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : bestMatch.confidence === 'historical_shift'
                              ? 'text-sky-700 dark:text-sky-300'
                              : 'text-amber-700 dark:text-amber-300'
                          }`}
                        >
                          {bestMatch.confidenceLabel}
                        </span>
                      </div>

                      <div className="space-y-2 text-xs">
                        <div className="flex items-start gap-2.5">
                          <span className="px-2 py-0.5 rounded-md bg-sky-50 dark:bg-sky-950/45 text-sky-800 dark:text-sky-300 font-bold shrink-0">
                            {t('pronunciation.step1Badge')}
                          </span>
                          <div className="min-w-0">
                            <p className="font-bold text-slate-900 dark:text-slate-100">
                              {bestMatch.step1Onset.hvOnset} → {bestMatch.step1Onset.jpUsed}
                              {bestMatch.step1Onset.groupNumber > 0 && (
                                <span className="font-normal text-slate-500 dark:text-slate-400">
                                  {' '}
                                  {t('pronunciation.groupBadge', { num: bestMatch.step1Onset.groupNumber })}
                                </span>
                              )}
                            </p>
                            <p className="text-slate-600 dark:text-slate-300 mt-0.5">{bestMatch.step1Onset.note}</p>
                          </div>
                        </div>

                        <div className="flex items-start gap-2.5">
                          <span className="px-2 py-0.5 rounded-md bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300 font-bold shrink-0">
                            {t('pronunciation.step2Badge')}
                          </span>
                          <div className="min-w-0">
                            <p className="font-bold text-slate-900 dark:text-slate-100">
                              {bestMatch.step2Rhyme.hvRhyme} →{' '}
                              <span className="font-kanji">{bestMatch.step2Rhyme.jpUsed}</span>
                              {bestMatch.step2Rhyme.groupNumber > 0 && (
                                <span className="font-normal text-slate-500 dark:text-slate-400">
                                  {' '}
                                  {t('pronunciation.groupBadge', { num: bestMatch.step2Rhyme.groupNumber })}
                                </span>
                              )}
                            </p>
                            <p className="text-slate-600 dark:text-slate-300 mt-0.5">{bestMatch.step2Rhyme.note}</p>
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                          <span className="font-bold text-slate-700 dark:text-slate-200">{t('pronunciation.step3Combine')}</span>
                          <span className="font-mono text-sm font-extrabold text-teal-800 dark:text-teal-300">
                            {bestMatch.step3Assembly}
                          </span>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-100 dark:border-slate-800">
                      {familyCtx.phonology.usageTip.summary}
                    </p>
                  )}

                  {familyCtx.phonology.usageTip.soundChangeAlert && (
                    <p className="text-xs text-amber-900 dark:text-amber-200 bg-amber-50/80 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 rounded-xl px-3 py-2 leading-relaxed">
                      <strong>{t('pronunciation.soundAlertPrefix')}</strong> {familyCtx.phonology.usageTip.soundChangeAlert}
                    </p>
                  )}
                </>
              )}

              {/* Sample ON/KUN words with audio */}
              {(familyCtx.memberInfo?.sampleOnWord || familyCtx.memberInfo?.sampleKunWord) && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
                  {familyCtx.memberInfo?.sampleOnWord && (
                    <div className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700/80">
                      <div className="min-w-0">
                        <span className="text-[11px] font-bold text-sky-800 dark:text-sky-300 block">
                          {t('pronunciation.sampleOnLabel')}
                        </span>
                        <span className="font-kanji font-bold text-slate-900 dark:text-slate-100 truncate block">
                          {familyCtx.memberInfo.sampleOnWord.word} 【
                          {familyCtx.memberInfo.sampleOnWord.reading}】
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => speakJapanese(familyCtx.memberInfo!.sampleOnWord!.word)}
                        className="p-2 rounded-lg bg-white dark:bg-[#131c2e] hover:bg-teal-50 dark:hover:bg-teal-950/60 text-slate-500 dark:text-slate-400 hover:text-teal-700 dark:hover:text-teal-300 border border-slate-200 dark:border-slate-700/80 cursor-pointer shrink-0"
                        title={t('pronunciation.speakTitle')}
                      >
                        <Volume2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}

                  {familyCtx.memberInfo?.sampleKunWord && (
                    <div className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700/80">
                      <div className="min-w-0">
                        <span className="text-[11px] font-bold text-emerald-800 dark:text-emerald-300 block">
                          {t('pronunciation.sampleKunLabel')}
                        </span>
                        <span className="font-kanji font-bold text-slate-900 dark:text-slate-100 truncate block">
                          {familyCtx.memberInfo.sampleKunWord.word} 【
                          {familyCtx.memberInfo.sampleKunWord.reading}】
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => speakJapanese(familyCtx.memberInfo!.sampleKunWord!.word)}
                        className="p-2 rounded-lg bg-white dark:bg-[#131c2e] hover:bg-teal-50 dark:hover:bg-teal-950/60 text-slate-500 dark:text-slate-400 hover:text-teal-700 dark:hover:text-teal-300 border border-slate-200 dark:border-slate-700/80 cursor-pointer shrink-0"
                        title={t('pronunciation.speakTitle')}
                      >
                        <Volume2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Matching Homophone Cluster */}
              {matchedHomophoneCluster && (
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-slate-800 dark:text-slate-100">
                      {t('pronunciation.homophoneHeader', {
                        kana: matchedHomophoneCluster.kana,
                        romaji: matchedHomophoneCluster.romaji,
                      })}
                    </span>
                    {!isEn && showHanViet && (
                      <button
                        type="button"
                        onClick={() => {
                          setRuleStep('step3_cluster');
                          setSelectedClusterId(matchedHomophoneCluster.id);
                        }}
                        className="text-xs font-bold text-teal-700 dark:text-teal-400 hover:text-teal-900 dark:hover:text-teal-200 cursor-pointer"
                      >
                        {t('pronunciation.openTableBtn')}
                      </button>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {matchedHomophoneCluster.items.map((item) => (
                      <button
                        key={item.kanji}
                        type="button"
                        onClick={() => handlePickKanji(item.kanji)}
                        className={`px-2.5 py-1 rounded-xl border text-xs flex items-center gap-1.5 cursor-pointer transition-colors ${
                          item.kanji === activeKanji
                            ? 'bg-teal-700 border-teal-700 text-white'
                            : 'bg-slate-50 dark:bg-slate-900 hover:bg-teal-50 dark:hover:bg-teal-950/60 border-slate-200 dark:border-slate-700/80 text-slate-800 dark:text-slate-100'
                        }`}
                      >
                        <span className="font-kanji text-base font-black">{item.kanji}</span>
                        {showHanViet && <span className="font-bold">{item.hv}</span>}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Same Phonetic Stem relatives */}
              {familyCtx.stemFamily && familyCtx.sameStemKanji.length > 0 && (
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-200 block">
                    {t('pronunciation.sameStemHeader', {
                      stem: familyCtx.stemFamily.stem,
                      kana: katakanaToHiragana(familyCtx.stemFamily.coreOnyomi[0] || ''),
                      romaji: formatKanaMacronRomaji(familyCtx.stemFamily.coreOnyomi[0] || ''),
                    })}
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {familyCtx.sameStemKanji.map((rel) => (
                      <button
                        key={rel.kanji}
                        type="button"
                        onClick={() => handlePickKanji(rel.kanji)}
                        className="px-2.5 py-1 rounded-xl bg-slate-50 dark:bg-slate-900 hover:bg-teal-50 dark:hover:bg-teal-950/60 border border-slate-200 dark:border-slate-700/80 hover:border-teal-300 dark:hover:border-teal-700 text-xs flex items-center gap-1.5 cursor-pointer"
                      >
                        <span className="font-kanji text-base font-black text-slate-900 dark:text-slate-100">
                          {rel.kanji}
                        </span>
                        <span className="font-kanji text-sky-800 dark:text-sky-300 font-bold">
                          {katakanaToHiragana(rel.on[0] || '')}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Quick Actions */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    const params = new URLSearchParams({ tab: 'workshop', kanji: activeKanji });
                    if (familyCtx.stemFamily) {
                      params.set('stem', familyCtx.stemFamily.stem);
                    }
                    navigate(toLocalePath(`/radicals?${params.toString()}`));
                  }}
                  className="px-3.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-teal-50 dark:hover:bg-teal-950/60 text-slate-800 dark:text-slate-100 hover:text-teal-800 dark:hover:text-teal-300 border border-slate-200 dark:border-slate-700/80 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Layers3 className="w-4 h-4 text-teal-700 dark:text-teal-400" />
                  <span>{t('pronunciation.assembleBtn')}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>

                {onSelectKanji && (
                  <button
                    type="button"
                    onClick={() => onSelectKanji(activeKanji)}
                    className="px-3.5 py-1.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <PenTool className="w-4 h-4" />
                    <span>{t('pronunciation.detailsBtn')}</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: MINI-QUIZ */}
      {activeTab === 'quiz' && (
        <DecoderQuizPanel catalog={catalog} onInspectKanji={onSelectKanji} />
      )}
    </div>
  );
};
