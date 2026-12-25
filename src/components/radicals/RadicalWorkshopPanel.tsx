import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  ArrowRight,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Columns3,
  FolderPlus,
  GitBranch,
  PenTool,
  Plus,
  Undo2,
  X,
} from 'lucide-react';
import {
  CONFUSABLE_TWIN_GROUPS,
  PHONETIC_STEM_FAMILIES,
  RADICAL_FAMILY_PROFILES,
} from '../../data/keiseiFamiliesData';
import { KANJI_DICTIONARY, SINO_VIETNAMESE_MAP } from '../../data/kanjiDictionary';
import {
  CuratedKanjiMember,
  PhoneticStemFamily,
  RadicalFamilyProfile,
  RikushoType,
} from '../../types/kanjiDecoder';
import { JlptLevel, KanjiCatalogEntry } from '../../services/kanjiLevelService';
import {
  buildDynamicRadicalProfile,
  getKanjiFamilyContext,
  normalizeRadicalKey,
} from '../../services/kanjiFamilyService';
import { useDecks } from '../../context/DeckContext';
import { useLocale } from '../../context/LocaleContext';
import {
  getEnglishMeaningsSync,
  getPrimaryEnglishMeaningSync,
  preloadEnglishMeanings,
} from '../../services/kanjiEnService';
import { RadicalClusterView } from './RadicalClusterView';
import {
  findRadicalInfoByAny,
  resolveRadicalStudyProfile,
} from '../../services/radicalClusterService';

interface RadicalWorkshopPanelProps {
  catalog: KanjiCatalogEntry[];
  initialViewMode?: 'stem' | 'radical';
  initialStem?: string | null;
  initialRadical?: string | null;
  initialKanji?: string | null;
  onInspectKanji?: (kanji: string) => void;
}

function formatHanVietLabel(raw?: string): string {
  if (!raw) return '';
  const firstToken = raw.split(/[,;/]/)[0].trim();
  if (!firstToken) return '';
  return firstToken
    .toLowerCase()
    .split(/\s+/)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

function getRikushoKey(type: RikushoType): string {
  switch (type) {
    case 'hinh_thanh':
      return 'decoder.rikushoHinhThanh';
    case 'hoi_y':
      return 'decoder.rikushoHoiY';
    case 'tuong_hinh':
      return 'decoder.rikushoTuongHinh';
    case 'chi_su':
      return 'decoder.rikushoChiSu';
  }
}

export const RadicalWorkshopPanel: React.FC<RadicalWorkshopPanelProps> = ({
  catalog,
  initialViewMode,
  initialStem,
  initialRadical,
  initialKanji,
  onInspectKanji,
}) => {
  const navigate = useNavigate();
  const { t } = useTranslation('tools');
  const { isEn, showHanViet, toLocalePath } = useLocale();
  const [enReady, setEnReady] = useState(false);

  useEffect(() => {
    if (!isEn) return;
    let active = true;
    preloadEnglishMeanings()
      .then(() => {
        if (active) setEnReady(true);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [isEn]);
  const {
    folders,
    items,
    selectedFolderId,
    createFolder,
    deleteFolder,
    addKanjiListToFolder,
    deleteKanjiItems,
  } = useDecks();

  const [browserMode, setBrowserMode] = useState<'stem' | 'radical'>(
    initialViewMode || (initialRadical && !initialStem ? 'radical' : 'stem')
  );
  const [jlptFilter, setJlptFilter] = useState<JlptLevel | 'ALL'>('ALL');
  const [stemSearch, setStemSearch] = useState('');

  const [selectedStemChar, setSelectedStemChar] = useState<string>(
    initialStem && PHONETIC_STEM_FAMILIES.some((f) => f.stem === initialStem)
      ? initialStem
      : PHONETIC_STEM_FAMILIES[0].stem
  );

  const [selectedRadicalChar, setSelectedRadicalChar] = useState<string>(
    initialRadical || RADICAL_FAMILY_PROFILES[0].radical
  );

  const [activeKanji, setActiveKanji] = useState<string>(
    initialKanji || PHONETIC_STEM_FAMILIES[0].members[0].kanji
  );

  const [targetFolderId, setTargetFolderId] = useState<string>(
    selectedFolderId || folders[0]?.id || ''
  );
  const [pendingSave, setPendingSave] = useState<{
    kanjiChars: string[];
    customFolderTitle?: string;
    sourceLabel: string;
    chosenFolderId: string;
  } | null>(null);
  const [saveNotice, setSaveNotice] = useState<{
    text: string;
    undoData?: {
      folderId: string;
      folderName: string;
      addedChars: string[];
      createdNewFolderId?: string;
    };
  } | null>(null);
  const [isSavingSrs, setIsSavingSrs] = useState(false);

  const assemblyRailRef = useRef<HTMLDivElement | null>(null);
  const clusterSectionRef = useRef<HTMLDivElement | null>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  useEffect(() => {
    if (!targetFolderId && folders.length > 0) {
      setTargetFolderId(selectedFolderId || folders[0].id);
    }
  }, [folders, selectedFolderId, targetFolderId]);

  useEffect(() => {
    if (initialStem) {
      const found = PHONETIC_STEM_FAMILIES.find((f) => f.stem === initialStem);
      if (found) {
        setBrowserMode('stem');
        setSelectedStemChar(found.stem);
        setActiveKanji(
          initialKanji && found.members.some((m) => m.kanji === initialKanji)
            ? initialKanji
            : found.members[0].kanji
        );
        return;
      }
    }
    if (initialRadical) {
      setBrowserMode('radical');
      setSelectedRadicalChar(initialRadical);
      if (initialKanji) {
        setActiveKanji(initialKanji);
      } else {
        const prof = buildDynamicRadicalProfile(initialRadical, catalog);
        const firstK = prof?.clusters[0]?.kanjiList[0];
        if (firstK) setActiveKanji(firstK);
      }
    }
  }, [initialStem, initialRadical, initialKanji, catalog]);

  const catalogMap = useMemo(() => {
    const map = new Map<string, KanjiCatalogEntry>();
    catalog.forEach((c) => map.set(c.c, c));
    return map;
  }, [catalog]);

  const filteredStemFamilies = useMemo(() => {
    const q = stemSearch.trim().toLowerCase();
    return PHONETIC_STEM_FAMILIES.filter((fam) => {
      const matchesQuery =
        !q ||
        fam.stem.includes(q) ||
        fam.stemHanViet.toLowerCase().includes(q) ||
        fam.coreOnyomi.some((o) => o.toLowerCase().includes(q)) ||
        fam.members.some((m) => m.kanji.includes(q) || m.hanViet.toLowerCase().includes(q));
      const matchesJlpt =
        jlptFilter === 'ALL' || fam.members.some((m) => m.jlpt === jlptFilter);
      return matchesQuery && matchesJlpt;
    });
  }, [stemSearch, jlptFilter]);

  const activeStemFamily: PhoneticStemFamily = useMemo(() => {
    return (
      PHONETIC_STEM_FAMILIES.find((f) => f.stem === selectedStemChar) ||
      PHONETIC_STEM_FAMILIES[0]
    );
  }, [selectedStemChar]);

  const activeRadicalProfile: RadicalFamilyProfile | null = useMemo(() => {
    return buildDynamicRadicalProfile(selectedRadicalChar, catalog);
  }, [selectedRadicalChar, catalog]);

  const activeClusterProfile = useMemo(() => {
    const info = findRadicalInfoByAny(selectedRadicalChar);
    if (!info) return null;
    return resolveRadicalStudyProfile(info, catalog);
  }, [selectedRadicalChar, catalog]);

  const activeMemberOrDynamic = useMemo(() => {
    return getKanjiFamilyContext(activeKanji, {
      hanViet: catalogMap.get(activeKanji)?.hv,
      on: catalogMap.get(activeKanji)?.on,
      kun: catalogMap.get(activeKanji)?.kun,
      primaryRadicalChar: browserMode === 'radical' ? selectedRadicalChar : undefined,
    });
  }, [activeKanji, catalogMap, browserMode, selectedRadicalChar]);

  const getKanjiChipMeta = (k: string) => {
    const cat = catalogMap.get(k);
    const dict = KANJI_DICTIONARY[k];
    const hv = cat?.hv || dict?.hanViet || SINO_VIETNAMESE_MAP[k] || '';
    const on = (cat?.on && cat.on[0]) || (dict?.on && dict.on[0]) || '';
    const lv = cat?.lv || dict?.jlpt || '';
    const enMeaning = isEn && enReady ? getPrimaryEnglishMeaningSync(k) : '';
    const meaning = isEn
      ? enMeaning
      : (cat?.vi && cat.vi[0]) || (dict?.meanings && dict.meanings[0]) || '';
    return { hv, on, lv, meaning };
  };

  const requestSaveToSrs = (
    kanjiChars: string[],
    sourceLabel: string,
    customFolderTitle?: string
  ) => {
    const uniqueChars = Array.from(new Set(kanjiChars.filter(Boolean)));
    if (uniqueChars.length === 0 || isSavingSrs) return;
    setSaveNotice(null);
    setPendingSave({
      kanjiChars: uniqueChars,
      sourceLabel,
      customFolderTitle,
      chosenFolderId: targetFolderId || (folders[0]?.id ?? '__NEW__'),
    });
  };

  const handleConfirmSaveToSrs = async () => {
    if (!pendingSave || isSavingSrs) return;
    const { kanjiChars, customFolderTitle, chosenFolderId } = pendingSave;
    setIsSavingSrs(true);

    try {
      let folderId = chosenFolderId;
      let createdNewFolderId: string | undefined;
      let resolvedFolderName = '';

      if (!folderId || folderId === '__NEW__') {
        const baseTitle = customFolderTitle || t('decoder.defaultDeckTitle');
        let attemptTitle = baseTitle;
        let res = createFolder(attemptTitle, null, t('decoder.saveOriginTag'));
        if (!res.ok) {
          attemptTitle = `${baseTitle} (${new Date().toLocaleTimeString(isEn ? 'en-US' : 'vi-VN', {
            hour: '2-digit',
            minute: '2-digit',
          })})`;
          res = createFolder(attemptTitle, null, t('decoder.saveOriginTag'));
        }
        if (res.ok && res.folder) {
          folderId = res.folder.id;
          createdNewFolderId = res.folder.id;
          resolvedFolderName = res.folder.name;
          setTargetFolderId(folderId);
        } else {
          folderId = '';
        }
      }

      if (!folderId) {
        setPendingSave(null);
        setSaveNotice({
          text: t('decoder.errNoTargetFolder'),
        });
        return;
      }

      if (folderId !== targetFolderId) {
        setTargetFolderId(folderId);
      }

      const existingSet = new Set(
        items.filter((it) => it.folderId === folderId).map((it) => it.kanji)
      );
      const newlyAddedChars = kanjiChars.filter((k) => !existingSet.has(k));

      const added = await addKanjiListToFolder(folderId, kanjiChars.join(' '));
      const folderName =
        resolvedFolderName ||
        folders.find((f) => f.id === folderId)?.name ||
        customFolderTitle ||
        t('decoder.defaultDeckTitle');

      setPendingSave(null);
      if (added > 0) {
        setSaveNotice({
          text: t('decoder.savedSummary', {
            count: added,
            chars: newlyAddedChars.join(' '),
            folder: folderName,
          }),
          undoData: {
            folderId,
            folderName,
            addedChars: newlyAddedChars,
            createdNewFolderId,
          },
        });
      } else {
        setSaveNotice({
          text: t('decoder.alreadySavedSummary', { folder: folderName }),
        });
      }
    } finally {
      setIsSavingSrs(false);
    }
  };

  const handleUndoLastSave = () => {
    const undo = saveNotice?.undoData;
    if (!undo) return;

    const charSet = new Set(undo.addedChars);
    const idsToRemove = items
      .filter((it) => it.folderId === undo.folderId && charSet.has(it.kanji))
      .map((it) => it.id);

    if (idsToRemove.length > 0) {
      deleteKanjiItems(idsToRemove);
    }

    if (undo.createdNewFolderId) {
      deleteFolder(undo.createdNewFolderId);
    }

    setSaveNotice({
      text: t('decoder.undoSummary', {
        count: idsToRemove.length,
        folder: undo.folderName,
      }),
    });
  };

  const activeMember: CuratedKanjiMember | null = activeMemberOrDynamic.memberInfo;
  const activeCatalogEntry = catalogMap.get(activeKanji);
  const activeDict = KANJI_DICTIONARY[activeKanji];
  const activeHv =
    activeMember?.hanViet ||
    activeCatalogEntry?.hv ||
    activeDict?.hanViet ||
    SINO_VIETNAMESE_MAP[activeKanji] ||
    '—';
  const activeEnMeanings = isEn && enReady ? getEnglishMeaningsSync(activeKanji) : undefined;
  const activeMeaning = isEn
    ? (activeEnMeanings && activeEnMeanings.slice(0, 3).join(', ')) || t('decoder.updatingMeaning')
    : activeMember?.meaning ||
      (activeCatalogEntry?.vi && activeCatalogEntry.vi.slice(0, 3).join(', ')) ||
      (activeDict?.meanings && activeDict.meanings.slice(0, 3).join(', ')) ||
      t('decoder.updatingMeaning');
  const activeOnList = activeMember?.on || activeCatalogEntry?.on || activeDict?.on || [];
  const activeKunList = activeMember?.kun || activeCatalogEntry?.kun || activeDict?.kun || [];
  const activeJlpt = activeMember?.jlpt || activeCatalogEntry?.lv || activeDict?.jlpt || '';

  const confusableGroup = useMemo(() => {
    if (activeMemberOrDynamic.confusableGroup) return activeMemberOrDynamic.confusableGroup;
    if (browserMode === 'stem') {
      return CONFUSABLE_TWIN_GROUPS.find((g) => g.sharedStem === activeStemFamily.stem) || null;
    }
    return null;
  }, [activeMemberOrDynamic.confusableGroup, browserMode, activeStemFamily.stem]);

  const handleSelectStem = (fam: PhoneticStemFamily) => {
    setSelectedStemChar(fam.stem);
    const matchingJlpt =
      jlptFilter === 'ALL'
        ? fam.members[0]
        : fam.members.find((m) => m.jlpt === jlptFilter) || fam.members[0];
    if (matchingJlpt) {
      setActiveKanji(matchingJlpt.kanji);
    }
    setPendingSave(null);
    setSaveNotice(null);
  };

  const handleSelectRadicalProfile = (radChar: string) => {
    setSelectedRadicalChar(radChar);
    const prof = buildDynamicRadicalProfile(radChar, catalog);
    const firstK = prof?.clusters[0]?.kanjiList[0];
    if (firstK) setActiveKanji(firstK);
    setPendingSave(null);
    setSaveNotice(null);
  };

  const semanticPartDisplay =
    activeMember?.semanticPart || (browserMode === 'radical' ? selectedRadicalChar : '');
  const semanticPartEn = isEn && enReady && semanticPartDisplay ? getPrimaryEnglishMeaningSync(semanticPartDisplay) : '';
  const semanticLabel = showHanViet
    ? activeMember
      ? `${activeMember.semanticHanViet} · ${activeMember.semanticMeaning}`
      : activeRadicalProfile
      ? `${activeRadicalProfile.hanViet} · ${activeRadicalProfile.coreMeaning.split(',')[0]}`
      : t('decoder.semanticPartLabel')
    : semanticPartEn || semanticPartDisplay;
  const phoneticPartDisplay =
    activeMember?.phoneticPart || (browserMode === 'stem' ? activeStemFamily.stem : '');
  const phoneticPartEn = isEn && enReady && phoneticPartDisplay ? getPrimaryEnglishMeaningSync(phoneticPartDisplay) : '';
  const phoneticLabel = showHanViet
    ? activeMember
      ? `${activeMember.phoneticHanViet} · ${activeMember.on[0] || activeMember.phoneticMeaning}`
      : `${activeStemFamily.stemHanViet} · ${activeStemFamily.coreOnyomi[0] || ''}`
    : [phoneticPartEn, activeMember?.on[0] || activeStemFamily.coreOnyomi[0] || ''].filter(Boolean).join(' · ');

  const builderFamily =
    browserMode === 'stem' ? activeStemFamily : activeMemberOrDynamic.stemFamily;

  const updateScrollControls = useCallback(() => {
    const el = assemblyRailRef.current;
    if (!el) {
      setCanScrollLeft(false);
      setCanScrollRight(false);
      return;
    }
    setCanScrollLeft(el.scrollLeft > 2);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 2);
  }, []);

  const scrollAssemblyRail = useCallback((direction: 'left' | 'right') => {
    const el = assemblyRailRef.current;
    if (!el) return;
    const offset = Math.max(140, Math.round(el.clientWidth * 0.7));
    el.scrollBy({
      left: direction === 'left' ? -offset : offset,
      behavior: 'smooth',
    });
  }, []);

  useEffect(() => {
    const rafId = requestAnimationFrame(updateScrollControls);
    window.addEventListener('resize', updateScrollControls);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', updateScrollControls);
    };
  }, [updateScrollControls, builderFamily?.stem, builderFamily?.members.length]);

  useEffect(() => {
    const el = assemblyRailRef.current;
    if (!el) return;
    const activeBtn = el.querySelector<HTMLElement>(
      `[data-assembly-kanji="${activeKanji}"]`
    );
    if (activeBtn) {
      activeBtn.scrollIntoView({ behavior: 'smooth', inline: 'nearest', block: 'nearest' });
    }
    const timer = window.setTimeout(updateScrollControls, 220);
    return () => window.clearTimeout(timer);
  }, [activeKanji, updateScrollControls]);

  const hasAssemblyOverflow = canScrollLeft || canScrollRight;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      {/* ZONE 1: STAGE GHÉP CHỮ (7 cols) */}
      <div className="lg:col-span-7 space-y-4">
        <div className="bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200 dark:border-slate-700/80 p-5 sm:p-6 space-y-5">
          {/* Single-Row Pinned Stem + Horizontal Scroll Radical Selector */}
          {builderFamily && (
            <div className="flex items-center gap-2 pb-4 border-b border-slate-100 dark:border-slate-800">
              <div className="px-3 py-1.5 min-w-[56px] rounded-xl bg-sky-50 dark:bg-sky-950/45 border border-sky-200 dark:border-sky-800/70 text-center shrink-0">
                <span className="block font-kanji text-base font-black text-sky-900 dark:text-sky-200 leading-tight">
                  {builderFamily.stem}
                </span>
                {showHanViet ? (
                  <span className="block text-[11px] font-bold text-sky-700 dark:text-sky-300 leading-tight mt-0.5">
                    {formatHanVietLabel(builderFamily.stemHanViet) || builderFamily.stem}
                  </span>
                ) : (
                  <span className="block text-[11px] font-mono font-bold text-sky-700 dark:text-sky-300 leading-tight mt-0.5">
                    {builderFamily.coreOnyomi[0] || builderFamily.stem}
                  </span>
                )}
              </div>

              <Plus className="w-4 h-4 text-slate-400 shrink-0" />

              <div className="flex items-center gap-1 flex-1 min-w-0">
                {hasAssemblyOverflow && (
                  <button
                    type="button"
                    onClick={() => scrollAssemblyRail('left')}
                    disabled={!canScrollLeft}
                    aria-label={t('decoder.scrollLeftAria')}
                    className={`w-7 h-7 rounded-lg border flex items-center justify-center shrink-0 transition-colors ${
                      canScrollLeft
                        ? 'bg-white dark:bg-[#131c2e] hover:bg-teal-50 dark:hover:bg-teal-950/60 border-slate-200 dark:border-slate-700/80 hover:border-teal-300 dark:hover:border-teal-700 text-slate-700 dark:text-slate-200 hover:text-teal-800 dark:hover:text-teal-300 cursor-pointer'
                        : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700/80 text-slate-300 dark:text-slate-600 cursor-default'
                    }`}
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                )}

                <div
                  ref={assemblyRailRef}
                  onScroll={updateScrollControls}
                  className="flex flex-nowrap items-center gap-1.5 overflow-x-auto scroll-smooth [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden flex-1 min-w-0"
                >
                  {builderFamily.members.map((member) => {
                    const isCurrent = member.kanji === activeKanji;
                    const semLabel = showHanViet
                      ? formatHanVietLabel(member.semanticHanViet) || member.semanticPart
                      : (isEn && enReady && getPrimaryEnglishMeaningSync(member.semanticPart)) || member.semanticPart;
                    const kanjiHv = showHanViet ? formatHanVietLabel(member.hanViet) || member.kanji : member.kanji;
                    const stemHv = showHanViet
                      ? formatHanVietLabel(builderFamily.stemHanViet) || builderFamily.stem
                      : builderFamily.stem;
                    return (
                      <button
                        key={member.kanji}
                        data-assembly-kanji={member.kanji}
                        type="button"
                        onClick={() => setActiveKanji(member.kanji)}
                        title={
                          showHanViet
                            ? `${semLabel} + ${stemHv} → ${member.kanji} (${kanjiHv})`
                            : `${member.semanticPart} + ${builderFamily.stem} → ${member.kanji}`
                        }
                        className={`px-3 py-1.5 min-w-[56px] rounded-xl border text-center transition-colors cursor-pointer flex flex-col items-center justify-center shrink-0 ${
                          isCurrent
                            ? 'bg-teal-700 border-teal-700 text-white shadow-2xs'
                            : 'bg-slate-50 dark:bg-slate-900 hover:bg-teal-50/70 dark:hover:bg-teal-950/60 border-slate-200 dark:border-slate-700/80 hover:border-teal-300 dark:hover:border-teal-700 text-slate-800 dark:text-slate-100'
                        }`}
                      >
                        <span
                          className={`font-kanji text-base font-black leading-tight ${
                            isCurrent ? 'text-white' : 'text-emerald-700 dark:text-emerald-400'
                          }`}
                        >
                          {member.semanticPart}
                        </span>
                        <span
                          className={`text-[11px] font-semibold leading-tight mt-0.5 whitespace-nowrap ${
                            isCurrent ? 'text-teal-100' : 'text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          {semLabel}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {hasAssemblyOverflow && (
                  <button
                    type="button"
                    onClick={() => scrollAssemblyRail('right')}
                    disabled={!canScrollRight}
                    aria-label={t('decoder.scrollRightAria')}
                    className={`w-7 h-7 rounded-lg border flex items-center justify-center shrink-0 transition-colors ${
                      canScrollRight
                        ? 'bg-white dark:bg-[#131c2e] hover:bg-teal-50 dark:hover:bg-teal-950/60 border-slate-200 dark:border-slate-700/80 hover:border-teal-300 dark:hover:border-teal-700 text-slate-700 dark:text-slate-200 hover:text-teal-800 dark:hover:text-teal-300 cursor-pointer'
                        : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700/80 text-slate-300 dark:text-slate-600 cursor-default'
                    }`}
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Central Kanji Hero + Dual-Coded Breakdown */}
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5">
            <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 flex flex-col items-center justify-center shrink-0">
              <span className="font-kanji text-6xl font-black text-slate-900 dark:text-slate-100 leading-none select-all">
                {activeKanji}
              </span>
              {showHanViet && (
                <span className="mt-2 text-xs font-extrabold uppercase tracking-wider text-teal-700 dark:text-teal-400">
                  {activeHv}
                </span>
              )}
            </div>

            <div className="flex-1 min-w-0 space-y-3 text-center sm:text-left">
              <div>
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 flex flex-wrap items-center justify-center sm:justify-start gap-1.5">
                  <span>{activeMember ? t(getRikushoKey(activeMember.rikusho) as any) : t('decoder.rikushoDefault')}</span>
                  {activeJlpt && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono font-bold text-slate-700 dark:text-slate-200">{activeJlpt}</span>
                    </>
                  )}
                  <span aria-hidden="true">·</span>
                  <span className="font-kanji text-sky-800 dark:text-sky-300 font-bold">
                    ON {activeOnList[0] || '—'}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-kanji text-emerald-800 dark:text-emerald-300 font-bold">
                    KUN {activeKunList[0] || '—'}
                  </span>
                </p>
                <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-slate-100 mt-1">
                  {activeMeaning}
                </h2>
              </div>

              {(semanticPartDisplay || phoneticPartDisplay) && (
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                  {semanticPartDisplay && (
                    <div className="px-3 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800/70 flex items-center gap-2">
                      <span className="font-kanji text-lg font-black text-emerald-700 dark:text-emerald-400">
                        {semanticPartDisplay}
                      </span>
                      <div className="text-left leading-tight">
                        <span className="block text-[10px] font-bold uppercase text-emerald-700 dark:text-emerald-400">
                          {t('decoder.semanticPartLabel')}
                        </span>
                        <span className="block text-xs font-bold text-emerald-950 dark:text-emerald-100">
                          {semanticLabel}
                        </span>
                      </div>
                    </div>
                  )}

                  {phoneticPartDisplay && (
                    <div
                      className={`px-3 py-1.5 rounded-xl border flex items-center gap-2 ${
                        activeMember?.rikusho === 'hoi_y'
                          ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800/70 text-amber-950 dark:text-amber-100'
                          : 'bg-sky-50 dark:bg-sky-950/45 border-sky-200 dark:border-sky-800/70 text-sky-950 dark:text-sky-100'
                      }`}
                    >
                      <span
                        className={`font-kanji text-lg font-black ${
                          activeMember?.rikusho === 'hoi_y' ? 'text-amber-700' : 'text-sky-700 dark:text-sky-300'
                        }`}
                      >
                        {phoneticPartDisplay}
                      </span>
                      <div className="text-left leading-tight">
                        <span
                          className={`block text-[10px] font-bold uppercase ${
                            activeMember?.rikusho === 'hoi_y' ? 'text-amber-700' : 'text-sky-700 dark:text-sky-300'
                          }`}
                        >
                          {activeMember?.rikusho === 'hoi_y'
                            ? t('decoder.hoiYLabel')
                            : t('decoder.phoneticPartLabel')}
                        </span>
                        <span className="block text-xs font-bold">{phoneticLabel}</span>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {!isEn && (
                <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                  {activeMember?.explanation ||
                    activeRadicalProfile?.cognitiveTip ||
                    `${t('decoder.kanjiLabelPrefix', { kanji: activeKanji })} (${activeHv}): "${activeMeaning}".`}
                </p>
              )}
            </div>
          </div>

          {/* 1-Line Quick Link to Pronunciation Page + Concise Action Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 pt-4 border-t border-slate-100 dark:border-slate-800">
            <div className="flex flex-wrap items-center gap-2">
              {folders.length > 0 && (
                <select
                  value={targetFolderId}
                  onChange={(e) => setTargetFolderId(e.target.value)}
                  className="min-h-[38px] px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200 focus:outline-none focus:border-teal-600 max-w-[165px] truncate"
                  aria-label={t('decoder.selectFolderAria')}
                >
                  {folders.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name}
                    </option>
                  ))}
                </select>
              )}

              <button
                type="button"
                onClick={() =>
                  requestSaveToSrs([activeKanji], t('decoder.kanjiLabelPrefix', { kanji: activeKanji }))
                }
                disabled={isSavingSrs}
                className="min-h-[38px] px-4 py-1.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
              >
                <FolderPlus className="w-4 h-4 shrink-0" />
                <span>{t('decoder.saveSrsBtn')}</span>
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => navigate(toLocalePath(`/pronunciation?tab=rules&kanji=${activeKanji}`))}
                className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-teal-50 dark:hover:bg-teal-950/60 text-slate-700 dark:text-slate-200 hover:text-teal-800 dark:hover:text-teal-300 border border-slate-200 dark:border-slate-700/80 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
              >
                <span>{t('decoder.soundRulesBtn')}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>

              {onInspectKanji && (
                <button
                  type="button"
                  onClick={() => onInspectKanji(activeKanji)}
                  className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-teal-50 dark:hover:bg-teal-950/60 text-slate-700 dark:text-slate-200 hover:text-teal-800 dark:hover:text-teal-300 border border-slate-200 dark:border-slate-700/80 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <PenTool className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400 shrink-0" />
                  <span>{t('decoder.quizDetails')}</span>
                </button>
              )}
            </div>
          </div>

          {saveNotice && (
            <div className="text-xs font-semibold text-teal-900 dark:text-teal-200 bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800/70 rounded-xl px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Check className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0" />
                <span>{saveNotice.text}</span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {saveNotice.undoData && saveNotice.undoData.addedChars.length > 0 && (
                  <button
                    type="button"
                    onClick={handleUndoLastSave}
                    className="px-2.5 py-1 rounded-lg bg-white dark:bg-[#131c2e] hover:bg-rose-50 dark:hover:bg-rose-950/50 text-rose-700 dark:text-rose-400 border border-rose-200 dark:border-rose-800/70 text-xs font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Undo2 className="w-3.5 h-3.5" />
                    <span>{t('decoder.undoBtn')}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setSaveNotice(null)}
                  className="p-1 text-teal-700/70 dark:text-teal-400 hover:text-teal-950 rounded-lg cursor-pointer"
                  aria-label={t('decoder.closeAria')}
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Confusable Twins Side-by-Side Comparison */}
        {confusableGroup && (
          <div className="bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200 dark:border-slate-700/80 p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <Columns3 className="w-4 h-4 text-teal-700 dark:text-teal-400" />
                <span>{t('decoder.confusableHeader', { stem: confusableGroup.sharedStem })}</span>
              </h3>
              <span className="text-xs font-mono font-bold text-slate-500 dark:text-slate-400">
                {confusableGroup.sharedOnyomi}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {confusableGroup.items.map((twin) => {
                const isSelected = twin.kanji === activeKanji;
                const twinEn = isEn && enReady ? getPrimaryEnglishMeaningSync(twin.kanji) : '';
                const radEn = isEn && enReady ? getPrimaryEnglishMeaningSync(twin.radical) : '';
                return (
                  <button
                    key={twin.kanji}
                    type="button"
                    onClick={() => setActiveKanji(twin.kanji)}
                    className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-teal-50 dark:bg-teal-950/60 border-teal-400'
                        : 'bg-slate-50/70 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border-slate-200 dark:border-slate-700/80'
                    }`}
                  >
                    <div className="flex items-baseline justify-between">
                      <span className="font-kanji text-2xl font-black text-slate-900 dark:text-slate-100">
                        {twin.kanji}
                      </span>
                      <span className="font-mono text-xs font-bold text-sky-700 dark:text-sky-300">{twin.on}</span>
                    </div>
                    <p className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 mt-1 truncate">
                      {showHanViet ? `${twin.radical} · ${twin.radicalMeaning}` : radEn ? `${twin.radical} · ${radEn}` : twin.radical}
                    </p>
                    <p className="text-xs font-semibold text-slate-700 dark:text-slate-200 truncate">
                      {isEn ? twinEn || twin.on : twin.meaning}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* ZONE 2: FAMILY BROWSER (5 cols) */}
      <div className="lg:col-span-5">
        <div className="bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200 dark:border-slate-700/80 p-4 sm:p-5 space-y-4">
          {/* Concise Mode Toggle */}
          <div className="grid grid-cols-2 gap-0.5 p-0.5 bg-slate-100 dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700/80">
            <button
              type="button"
              onClick={() => setBrowserMode('stem')}
              className={`px-3 py-1.5 rounded-md text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                browserMode === 'stem'
                  ? 'bg-teal-700 text-white shadow-2xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <GitBranch className="w-3.5 h-3.5 shrink-0" />
              <span>{t('decoder.stemModeBtn')}</span>
            </button>
            <button
              type="button"
              onClick={() => setBrowserMode('radical')}
              className={`px-3 py-1.5 rounded-md text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                browserMode === 'radical'
                  ? 'bg-teal-700 text-white shadow-2xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5 shrink-0" />
              <span>{t('decoder.radicalModeBtn')}</span>
            </button>
          </div>

          {/* Unified Teal JLPT Filter (NO Black Buttons) */}
          <div className="flex items-center gap-1 overflow-x-auto pb-0.5 no-scrollbar">
            {(['ALL', 'N5', 'N4', 'N3', 'N2', 'N1'] as const).map((lv) => (
              <button
                key={lv}
                type="button"
                onClick={() => setJlptFilter(lv)}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap cursor-pointer transition-colors ${
                  jlptFilter === lv
                    ? 'bg-teal-700 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-teal-50 dark:hover:bg-teal-950/60 hover:text-teal-800 dark:hover:text-teal-300'
                }`}
              >
                {lv === 'ALL' ? t('decoder.quizAllLevels') : lv}
              </button>
            ))}
          </div>

          {browserMode === 'stem' ? (
            <div className="space-y-4">
              <input
                type="text"
                value={stemSearch}
                onChange={(e) => setStemSearch(e.target.value)}
                placeholder={isEn ? t('decoder.stemSearchPlaceholderEn') : t('decoder.stemSearchPlaceholder')}
                className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 text-xs sm:text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:border-teal-600 focus:bg-white dark:focus:bg-slate-900"
              />

              {/* Clean Compact Stem Grid */}
              <div className="grid grid-cols-5 gap-2 max-h-[200px] overflow-y-auto pr-1 scrollbar-thin">
                {filteredStemFamilies.map((fam) => {
                  const isActive = fam.stem === activeStemFamily.stem;
                  return (
                    <button
                      key={fam.stem}
                      type="button"
                      onClick={() => handleSelectStem(fam)}
                      className={`p-2 rounded-xl border text-center transition-all cursor-pointer flex flex-col items-center justify-center min-h-[58px] ${
                        isActive
                          ? 'bg-teal-50 dark:bg-teal-950/60 border-teal-400 text-teal-950 dark:text-teal-100'
                          : 'bg-slate-50/70 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border-slate-200 dark:border-slate-700/80 text-slate-800 dark:text-slate-100'
                      }`}
                    >
                      <span className="font-kanji text-xl font-black leading-none">
                        {fam.stem}
                      </span>
                      <span className="text-[10px] font-bold text-sky-800 dark:text-sky-300 mt-1">
                        {fam.coreOnyomi[0]}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Active Stem Family List */}
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
                    {showHanViet
                      ? t('decoder.stemFamilyHeader', {
                          stem: activeStemFamily.stem,
                          hv: activeStemFamily.stemHanViet,
                        })
                      : t('decoder.stemFamilyHeaderEn', { stem: activeStemFamily.stem })}
                  </h4>
                  <button
                    type="button"
                    onClick={() =>
                      requestSaveToSrs(
                        activeStemFamily.members.map((m) => m.kanji),
                        t('decoder.stemOriginTag', { stem: activeStemFamily.stem }),
                        showHanViet
                          ? `${t('decoder.stemOriginTag', { stem: activeStemFamily.stem })} (${activeStemFamily.stemHanViet})`
                          : t('decoder.stemOriginTag', { stem: activeStemFamily.stem })
                      )
                    }
                    disabled={isSavingSrs}
                    className="px-3 py-1.5 rounded-lg bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/50 text-teal-800 dark:text-teal-300 border border-teal-200 dark:border-teal-800/70 text-xs font-bold whitespace-nowrap cursor-pointer shrink-0"
                  >
                    {t('decoder.saveFamilyBtn')}
                  </button>
                </div>

                <div className="space-y-1.5">
                  {activeStemFamily.members
                    .filter((m) => jlptFilter === 'ALL' || m.jlpt === jlptFilter)
                    .map((member) => {
                      const isCurrent = member.kanji === activeKanji;
                      const mEn = isEn && enReady ? getPrimaryEnglishMeaningSync(member.kanji) : '';
                      return (
                        <button
                          key={member.kanji}
                          type="button"
                          onClick={() => setActiveKanji(member.kanji)}
                          className={`w-full p-2.5 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between gap-3 ${
                            isCurrent
                              ? 'bg-teal-50 dark:bg-teal-950/60 border-teal-400'
                              : 'bg-white dark:bg-[#131c2e] hover:bg-slate-50 dark:hover:bg-slate-800/70 border-slate-200 dark:border-slate-700/80'
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span className="font-kanji text-2xl font-black text-slate-900 dark:text-slate-100 w-8 text-center shrink-0">
                              {member.kanji}
                            </span>
                            <div className="min-w-0">
                              <span className="text-xs font-extrabold text-slate-900 dark:text-slate-100 block truncate">
                                {showHanViet
                                  ? `${member.hanViet} · ${member.meaning}`
                                  : mEn || member.on[0] || member.kanji}
                              </span>
                              <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
                                {member.semanticPart} + {member.phoneticPart} · {member.jlpt}
                              </span>
                            </div>
                          </div>
                          <span className="font-mono text-xs font-extrabold text-sky-800 dark:text-sky-300 shrink-0 tabular-nums">
                            {member.on[0]}
                          </span>
                        </button>
                      );
                    })}
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-5 gap-1.5">
                {RADICAL_FAMILY_PROFILES.map((prof) => {
                  const isActive =
                    normalizeRadicalKey(selectedRadicalChar) === prof.radical ||
                    prof.variants.includes(selectedRadicalChar);
                  const radChar = prof.variants[0] || prof.radical;
                  const profEn = isEn && enReady ? getPrimaryEnglishMeaningSync(prof.radical) : '';
                  return (
                    <button
                      key={prof.radical}
                      type="button"
                      onClick={() => handleSelectRadicalProfile(radChar)}
                      className={`p-2 rounded-xl border text-center transition-all cursor-pointer flex flex-col items-center justify-center min-h-[58px] ${
                        isActive
                          ? 'bg-teal-50 dark:bg-teal-950/60 border-teal-400 text-teal-950 dark:text-teal-100'
                          : 'bg-slate-50/70 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border-slate-200 dark:border-slate-700/80 text-slate-800 dark:text-slate-100'
                      }`}
                    >
                      <span className="font-kanji text-xl font-black leading-none">
                        {radChar}
                      </span>
                      {(showHanViet ? prof.hanViet : profEn) && (
                        <span className="text-[10px] font-bold text-slate-600 dark:text-slate-300 mt-1 truncate w-full">
                          {showHanViet ? prof.hanViet : profEn}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {activeRadicalProfile && (
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
                      {activeRadicalProfile.variants[0] || activeRadicalProfile.radical}
                      {showHanViet
                        ? ` · ${activeRadicalProfile.hanViet}`
                        : isEn && enReady && getPrimaryEnglishMeaningSync(activeRadicalProfile.radical)
                        ? ` · ${getPrimaryEnglishMeaningSync(activeRadicalProfile.radical)}`
                        : ''}
                    </h4>
                    {activeClusterProfile && (
                      <button
                        type="button"
                        onClick={() =>
                          clusterSectionRef.current?.scrollIntoView({
                            behavior: 'smooth',
                            block: 'start',
                          })
                        }
                        className="text-[11px] font-bold text-teal-700 dark:text-teal-300 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Xem đủ 4 nhóm & Quiz
                      </button>
                    )}
                  </div>

                  <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1 scrollbar-thin">
                    {activeRadicalProfile.clusters.map((cluster, clusterIdx) => {
                      const visibleKanji = cluster.kanjiList.filter((k) => {
                        if (jlptFilter === 'ALL') return true;
                        const meta = getKanjiChipMeta(k);
                        return meta.lv === jlptFilter;
                      });
                      if (visibleKanji.length === 0) return null;
                      const clusterHeading = showHanViet
                        ? cluster.title
                        : `${activeRadicalProfile.variants[0] || activeRadicalProfile.radical} #${clusterIdx + 1} (${visibleKanji.length})`;

                      return (
                        <div key={cluster.clusterId} className="pt-2 border-t border-slate-100 dark:border-slate-800 first:pt-0 first:border-t-0 space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <h5 className="text-xs font-extrabold text-slate-800 dark:text-slate-100">
                              {clusterHeading}
                            </h5>
                            <button
                              type="button"
                              onClick={() =>
                                requestSaveToSrs(
                                  visibleKanji,
                                  clusterHeading,
                                  showHanViet
                                    ? t('decoder.clusterFolderTag', {
                                        hv: activeRadicalProfile.hanViet,
                                        title: cluster.title,
                                      })
                                    : `${activeRadicalProfile.radical} · #${clusterIdx + 1}`
                                )
                              }
                              disabled={isSavingSrs}
                              className="px-2.5 py-1 rounded-lg bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/50 text-teal-800 dark:text-teal-300 border border-teal-200 dark:border-teal-800/70 text-[11px] font-bold whitespace-nowrap cursor-pointer shrink-0"
                            >
                              {t('decoder.saveClusterBtn')}
                            </button>
                          </div>

                          <div className="grid grid-cols-4 gap-1.5">
                            {visibleKanji.map((k) => {
                              const meta = getKanjiChipMeta(k);
                              const isCurrent = k === activeKanji;
                              const chipSub = showHanViet ? meta.hv || '—' : meta.meaning || meta.on || '—';
                              return (
                                <button
                                  key={k}
                                  type="button"
                                  onClick={() => setActiveKanji(k)}
                                  className={`p-2 rounded-xl border text-center transition-all cursor-pointer ${
                                    isCurrent
                                      ? 'bg-teal-700 border-teal-700 text-white'
                                      : 'bg-slate-50/70 dark:bg-slate-900 hover:bg-teal-50/60 dark:hover:bg-teal-950/60 border-slate-200 dark:border-slate-700/80 text-slate-900 dark:text-slate-100'
                                  }`}
                                >
                                  <span className="font-kanji text-xl font-black block leading-none">
                                    {k}
                                  </span>
                                  <span
                                    className={`text-[10px] font-bold block truncate mt-1 ${
                                      isCurrent ? 'text-teal-100' : 'text-slate-600 dark:text-slate-300'
                                    }`}
                                  >
                                    {chipSub}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Full 4-group cluster breakdown & quiz for the selected radical */}
      {browserMode === 'radical' && activeClusterProfile && (
        <div
          ref={clusterSectionRef}
          className="lg:col-span-12 w-full min-w-0 scroll-mt-20 bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200 dark:border-slate-700/80 p-4 sm:p-5 space-y-3"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
            <h3 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-slate-100">
              {activeClusterProfile.radical}
              {activeClusterProfile.displayVariant
                ? ` / ${activeClusterProfile.displayVariant}`
                : ''}{' '}
              · {activeClusterProfile.hanViet} — Đầy đủ 4 nhóm học sâu
            </h3>
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {activeClusterProfile.coreMeaning}
            </span>
          </div>
          <RadicalClusterView
            key={activeClusterProfile.radical}
            profile={activeClusterProfile}
            onSelectKanji={(k) => {
              setActiveKanji(k);
              onInspectKanji?.(k);
            }}
          />
        </div>
      )}

      {/* Confirmation Dialog before saving Kanji to SRS */}
      {pendingSave && (() => {
        const isCreatingNew = pendingSave.chosenFolderId === '__NEW__';
        const targetFolder = !isCreatingNew
          ? folders.find((f) => f.id === pendingSave.chosenFolderId)
          : null;
        const existingSet = isCreatingNew
          ? new Set<string>()
          : new Set(
              items
                .filter((it) => it.folderId === pendingSave.chosenFolderId)
                .map((it) => it.kanji)
            );
        const newChars = pendingSave.kanjiChars.filter((k) => !existingSet.has(k));
        const dupChars = pendingSave.kanjiChars.filter((k) => existingSet.has(k));

        return (
          <div
            className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
            onClick={() => !isSavingSrs && setPendingSave(null)}
          >
            <div
              className="bg-white dark:bg-[#131c2e] border border-slate-200 dark:border-slate-700/80 rounded-2xl shadow-xl max-w-md w-full p-5 space-y-4 animate-in fade-in zoom-in-95 duration-150"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-xl bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800/70 text-teal-700 dark:text-teal-400 shrink-0">
                    <FolderPlus className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-extrabold text-slate-900 dark:text-slate-100">
                      {t('decoder.confirmSaveTitle')}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{pendingSave.sourceLabel}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => !isSavingSrs && setPendingSave(null)}
                  className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg cursor-pointer"
                  aria-label={t('decoder.closeAria')}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 p-3.5 space-y-2">
                <div className="flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-200">
                  <span>{t('decoder.charCount', { count: pendingSave.kanjiChars.length })}</span>
                  <span className="text-teal-700 dark:text-teal-400 font-mono">
                    {t('decoder.newCount', { count: newChars.length })}
                    {dupChars.length > 0 ? ` ${t('decoder.dupCount', { count: dupChars.length })}` : ''}
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {pendingSave.kanjiChars.map((ch) => {
                    const isExisting = existingSet.has(ch);
                    return (
                      <span
                        key={ch}
                        className={`px-2.5 py-1 rounded-lg border font-kanji text-lg font-black ${
                          isExisting
                            ? 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700/80 text-slate-400 line-through'
                            : 'bg-white dark:bg-[#131c2e] border-teal-200 dark:border-teal-800/70 text-slate-900 dark:text-slate-100'
                        }`}
                      >
                        {ch}
                      </span>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-200">
                  {t('decoder.destFolderLabel')}
                </label>
                <select
                  value={pendingSave.chosenFolderId}
                  onChange={(e) =>
                    setPendingSave((prev) =>
                      prev ? { ...prev, chosenFolderId: e.target.value } : null
                    )
                  }
                  className="w-full min-h-[40px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#131c2e] text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100 focus:outline-none focus:border-teal-600"
                >
                  {folders.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name}
                    </option>
                  ))}
                  <option value="__NEW__">
                    {t('decoder.createNewFolderOption', {
                      title: pendingSave.customFolderTitle || t('decoder.defaultDeckTitle'),
                    })}
                  </option>
                </select>
                {targetFolder && dupChars.length > 0 && newChars.length === 0 && (
                  <p className="text-[11px] text-amber-700 dark:text-amber-300 font-medium">
                    {t('decoder.allDupWarning', { folder: targetFolder.name })}
                  </p>
                )}
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setPendingSave(null)}
                  disabled={isSavingSrs}
                  className="min-h-[38px] px-4 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold cursor-pointer"
                >
                  {t('decoder.cancelBtn')}
                </button>
                <button
                  type="button"
                  onClick={handleConfirmSaveToSrs}
                  disabled={isSavingSrs}
                  className="min-h-[38px] px-4 py-1.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  <Check className="w-4 h-4" />
                  <span>{isSavingSrs ? t('decoder.savingBtn') : t('decoder.confirmBtn')}</span>
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Light-Theme Floating Bottom Toast for Save Feedback & Undo */}
      {saveNotice && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-2rem)] max-w-md bg-white dark:bg-[#131c2e] text-slate-900 dark:text-slate-100 rounded-2xl shadow-lg border border-teal-300 dark:border-teal-700/80 px-4 py-3 flex items-center justify-between gap-3 animate-in fade-in slide-in-from-bottom-3 duration-150">
          <div className="flex items-center gap-2 min-w-0 text-xs sm:text-sm font-semibold">
            <Check className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0" />
            <span className="truncate">{saveNotice.text}</span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {saveNotice.undoData && saveNotice.undoData.addedChars.length > 0 && (
              <button
                type="button"
                onClick={handleUndoLastSave}
                className="px-2.5 py-1.5 rounded-xl bg-rose-50 dark:bg-rose-950/45 hover:bg-rose-100 text-rose-700 dark:text-rose-400 border border-rose-200 dark:border-rose-800/70 text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors"
              >
                <Undo2 className="w-3.5 h-3.5" />
                <span>{t('decoder.undoBtn')}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setSaveNotice(null)}
              className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-lg cursor-pointer"
              aria-label={t('decoder.closeAria')}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
