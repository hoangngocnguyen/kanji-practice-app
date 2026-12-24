import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  ArrowLeft,
  Columns3,
  Volume2,
  RotateCcw,
  Plus,
  X,
  Zap,
  Layers3,
  BookOpen,
  Trash2,
  AlertCircle,
  Lightbulb,
  ExternalLink,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  GitBranch,
} from 'lucide-react';
import { useKanji } from '../context/KanjiContext';
import { useLocale } from '../context/LocaleContext';
import { getKanjiInfo } from '../data/kanjiDictionary';
import { getFullKanjiDetail } from '../utils/kanjiApi';
import { getKanjiDecomposition } from '../data/radicalsData';
import { fetchAndDecomposeKanji } from '../utils/kanjiSubElementParser';
import { KanjiDecomposition, RadicalComponent } from '../types/radical';
import { KanjiRadicalTree } from './KanjiRadicalTree';
import { KanjiSvgView } from './KanjiSvgView';
import { KanjiGridOverlay } from './KanjiGridOverlay';
import { speakJapanese } from '../utils/speech';
import { getJlptBadgeClass } from '../utils/colorUtils';
import { extractUniqueKanji } from '../utils/kanji';
import { getEnglishMeaningsSync, preloadEnglishMeanings } from '../services/kanjiEnService';
import { useJapaneseIme } from '../utils/useJapaneseIme';
import { ImeCandidatePopover } from './ImeCandidatePopover';
import { ConfusableTrainerPanel } from './ConfusableTrainerPanel';
import { CONFUSION_PRESETS } from '../data/keiseiFamiliesData';

export { CONFUSION_PRESETS };

export const KanjiCompareView: React.FC = () => {
  const { t } = useTranslation('tools');
  const { isEn, showHanViet, toLocalePath } = useLocale();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const [, setEnLoadedTick] = useState(0);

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

  const {
    enrichedDetails,
    setEnrichedDetails,
    includeGrid,
    setIncludeGrid,
    handleInspectKanji,
  } = useKanji();

  // Danh sách các ký tự Kanji đang so sánh (tối đa 6 chữ)
  const [compareChars, setCompareChars] = useState<string[]>(() => {
    const param = searchParams.get('kanji') || searchParams.get('q');
    if (param) {
      const extracted = extractUniqueKanji(param);
      if (extracted.length > 0) return extracted.map((k) => k.kanji).slice(0, 6);
    }
    return ['待', '持', '特']; // Mặc định bộ kinh điển
  });

  const [activeTab, setActiveTab] = useState<'compare' | 'trainer'>('compare');

  // State hoạt ảnh vẽ nét đồng loạt
  const [animSyncKey, setAnimSyncKey] = useState<number>(0);
  const [animMode, setAnimMode] = useState<'off' | 'once' | 'infinite'>('once');

  // Input thêm chữ mới vào so sánh
  const [inputChar, setInputChar] = useState<string>('');
  const [imeMode, setImeMode] = useState<boolean>(true);
  const ime = useJapaneseIme<HTMLInputElement>({
    value: inputChar,
    onChange: setInputChar,
    mode: imeMode ? 'kanji' : 'off',
  });

  // State bóc tách bộ thủ cho từng chữ
  const [decompositions, setDecompositions] = useState<Record<string, KanjiDecomposition>>({});
  const [selectedTreeModalChar, setSelectedTreeModalChar] = useState<string | null>(null);

  const enrichedDetailsRef = useRef(enrichedDetails);
  enrichedDetailsRef.current = enrichedDetails;
  const attemptedDetailCharsRef = useRef<Set<string>>(new Set());
  const decomposedCharsRef = useRef<Set<string>>(new Set());

  // Cập nhật URL khi danh sách thay đổi
  useEffect(() => {
    if (compareChars.length > 0) {
      const nextVal = compareChars.join('');
      if (searchParams.get('kanji') !== nextVal) {
        setSearchParams({ kanji: nextVal }, { replace: true });
      }
    }
  }, [compareChars, searchParams, setSearchParams]);

  // Tự động nạp chi tiết từ điển (Nghĩa, On, Kun) và Bóc tách bộ thủ cho tất cả chữ trong bảng so sánh
  useEffect(() => {
    let isMounted = true;

    compareChars.forEach((char) => {
      const currentDetail = enrichedDetailsRef.current[char];
      const needsDetailFetch =
        !currentDetail ||
        !currentDetail.meanings ||
        currentDetail.meanings.length === 0 ||
        currentDetail.meanings[0].includes('Tra Mazii') ||
        currentDetail.meanings[0].includes('Bấm "Xem nét') ||
        currentDetail.meanings[0].includes('Đang cập nhật');

      if (needsDetailFetch && !attemptedDetailCharsRef.current.has(char)) {
        attemptedDetailCharsRef.current.add(char);
        getFullKanjiDetail(char)
          .then((detail) => {
            if (isMounted && detail) {
              setEnrichedDetails((prev) => ({
                ...prev,
                [char]: detail,
              }));
            }
          })
          .catch((err) => {
            console.warn('Lỗi nạp chi tiết Kanji:', char, err);
          });
      }

      if (!decomposedCharsRef.current.has(char)) {
        decomposedCharsRef.current.add(char);
        const hv = enrichedDetailsRef.current[char]?.hanViet || getKanjiInfo(char)?.hanViet;
        const localDec = getKanjiDecomposition(char, hv);
        if (localDec) {
          setDecompositions((prev) => (prev[char] ? prev : { ...prev, [char]: localDec }));
        }

        fetchAndDecomposeKanji(char, hv)
          .then((fullDec) => {
            if (isMounted && fullDec) {
              setDecompositions((prev) => ({
                ...prev,
                [char]: fullDec,
              }));
            }
          })
          .catch(() => {});
      }
    });

    return () => {
      isMounted = false;
    };
  }, [compareChars, setEnrichedDetails]);

  // Thêm chữ mới
  const handleAddKanji = (charToAdd: string) => {
    const cleanChars = extractUniqueKanji(charToAdd).map((k) => k.kanji);
    if (cleanChars.length === 0) return;

    setCompareChars((prev) => {
      const merged = Array.from(new Set([...prev, ...cleanChars]));
      return merged.slice(0, 6);
    });
    setInputChar('');
  };

  // Xóa chữ khỏi so sánh
  const handleRemoveKanji = (charToRemove: string) => {
    setCompareChars((prev) => prev.filter((c) => c !== charToRemove));
  };

  // Chọn bộ Preset
  const handleSelectPreset = (presetChars: string[]) => {
    setCompareChars(presetChars);
    setAnimSyncKey((k) => k + 1);
    setAnimMode('once');
  };

  // Phát lại tất cả hoạt ảnh nét vẽ đồng thời
  const handlePlayAllAnimation = () => {
    setAnimSyncKey((k) => k + 1);
    setAnimMode('once');
  };

  // Phân tích thành phần bộ thủ chung và điểm khác biệt
  const comparisonAnalysis = useMemo(() => {
    if (compareChars.length < 2) return null;

    const compCounts: Record<string, { count: number; chars: string[]; meaning?: string; hanViet?: string }> = {};

    compareChars.forEach((c) => {
      const decomp = decompositions[c];
      if (decomp && decomp.components) {
        decomp.components.forEach((comp) => {
          if (!compCounts[comp.radical]) {
            compCounts[comp.radical] = {
              count: 0,
              chars: [],
              meaning: comp.meaning,
              hanViet: comp.hanViet,
            };
          }
          if (!compCounts[comp.radical].chars.includes(c)) {
            compCounts[comp.radical].count += 1;
            compCounts[comp.radical].chars.push(c);
          }
        });
      }
    });

    // Thành phần chung: xuất hiện ở từ 2 chữ trở lên
    const sharedComponents = Object.entries(compCounts)
      .filter(([_, data]) => data.count >= 2)
      .map(([rad, data]) => ({
        radical: rad,
        count: data.count,
        chars: data.chars,
        meaning: data.meaning,
        hanViet: data.hanViet,
      }));

    return {
      sharedComponents,
      compCounts,
    };
  }, [compareChars, decompositions]);

  const getPresetMeta = (presetKey: string, fallbackLabel: string, fallbackDesc: string) => {
    switch (presetKey) {
      case '待持特侍':
        return { label: t('compare.presets.待持特侍.label'), desc: t('compare.presets.待持特侍.desc') };
      case '見観視覧':
        return { label: t('compare.presets.見観視覧.label'), desc: t('compare.presets.見観視覧.desc') };
      case '日白百目':
        return { label: t('compare.presets.日白百目.label'), desc: t('compare.presets.日白百目.desc') };
      case '土士未末':
        return { label: t('compare.presets.土士未末.label'), desc: t('compare.presets.土士未末.desc') };
      case '微徴徹':
        return { label: t('compare.presets.微徴徹.label'), desc: t('compare.presets.微徴徹.desc') };
      case '晴清精請':
        return { label: t('compare.presets.晴清精請.label'), desc: t('compare.presets.晴清精請.desc') };
      default:
        return { label: fallbackLabel, desc: fallbackDesc };
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Top Navigation & Header */}
      <div className="bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200/90 dark:border-slate-700/80 shadow-xs p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3.5">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => navigate(toLocalePath('/kanji'))}
              className="p-2 text-slate-500 dark:text-slate-400 hover:text-teal-800 dark:hover:text-teal-300 hover:bg-teal-50 dark:hover:bg-teal-950/60 rounded-xl border border-slate-200 dark:border-slate-700/80 transition-colors cursor-pointer"
              title={t('compare.backToKanji')}
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base sm:text-lg font-black text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                  <Columns3 className="w-5 h-5 text-teal-700 dark:text-teal-400" />
                  {t('compare.title')}
                </h1>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300 border border-teal-200 dark:border-teal-800/70">
                  {t('compare.countBadge', { count: compareChars.length })}
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {t('compare.subtitle')}
              </p>
            </div>
          </div>

          {/* Tab Switcher + Action Toolbar */}
          <div className="flex items-center gap-2 flex-wrap">
            <div className="flex items-center gap-0.5 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl border border-slate-200/80 dark:border-slate-700/80">
              <button
                type="button"
                onClick={() => setActiveTab('compare')}
                className={`px-3 py-1 text-xs font-bold rounded-lg transition-colors cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
                  activeTab === 'compare'
                    ? 'bg-white dark:bg-[#131c2e] text-teal-800 dark:text-teal-300 shadow-2xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Columns3 className="w-3.5 h-3.5" />
                <span>{t('compare.tabCompare')}</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('trainer')}
                className={`px-3 py-1 text-xs font-bold rounded-lg transition-colors cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
                  activeTab === 'trainer'
                    ? 'bg-teal-700 text-white shadow-2xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Zap className="w-3.5 h-3.5" />
                <span>{t('compare.tabTrainer')}</span>
              </button>
            </div>

            {activeTab === 'compare' && (
              <>
                <button
                  type="button"
                  onClick={handlePlayAllAnimation}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-teal-700 hover:bg-teal-800 text-white rounded-xl text-xs font-bold transition-all shadow-2xs active:scale-95 cursor-pointer"
                  title={t('compare.replayAllTitle')}
                >
                  <RotateCcw className="w-3.5 h-3.5 text-white" />
                  <span>{t('compare.replayAllBtn')}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setIncludeGrid((g) => !g)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                    includeGrid
                      ? 'bg-teal-50 dark:bg-teal-950/60 text-teal-900 dark:text-teal-200 border-teal-300 dark:border-teal-700/80 shadow-xs'
                      : 'bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700/80 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <span>{includeGrid ? t('compare.gridOn') : t('compare.gridOff')}</span>
                </button>

                {compareChars.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setCompareChars([])}
                    className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 rounded-xl transition-colors cursor-pointer border border-slate-200 dark:border-slate-700/80"
                    title={t('compare.clearAllTitle')}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </>
            )}
          </div>
        </div>

        {activeTab === 'compare' && (
          <>
        {/* Thêm chữ Hán mới vào bảng so sánh */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <div className="relative flex-1">
            <input
              ref={ime.inputRef}
              type="text"
              value={inputChar}
              onChange={ime.handleChange}
              onKeyDown={(e) => {
                if (!ime.imeState.isOpen && e.key === 'Enter') {
                  handleAddKanji(inputChar);
                } else {
                  ime.handleKeyDown(e);
                }
              }}
              placeholder={t('compare.inputPlaceholder')}
              className="w-full px-3.5 pr-18 h-10 text-xs sm:text-sm bg-slate-50 dark:bg-slate-900 focus:bg-white dark:focus:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700/80 focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-700 transition-all font-medium"
            />
            <div className="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center gap-1">
              <button
                type="button"
                onClick={() => setImeMode(!imeMode)}
                className={`px-1.5 py-0.5 rounded text-[10px] font-bold transition-all cursor-pointer ${
                  imeMode ? 'bg-teal-700 text-white shadow-2xs' : 'bg-slate-200 dark:bg-slate-700 text-slate-500 dark:text-slate-400'
                }`}
                title={imeMode ? t('compare.imeOn') : t('compare.imeOff')}
              >
                IME
              </button>
              {inputChar && (
                <button
                  type="button"
                  onClick={() => setInputChar('')}
                  className="p-1 text-slate-400 hover:text-slate-600 rounded-full cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {ime.imeState.isOpen && (
              <ImeCandidatePopover
                candidates={ime.imeState.candidates}
                selectedIndex={ime.imeState.selectedIndex}
                onSelectCandidate={ime.commitCandidate}
                onClose={ime.closeIme}
                reading={ime.imeState.reading}
                position={ime.imeState.position}
                isLoading={ime.imeState.isLoading}
              />
            )}
          </div>

          <button
            type="button"
            onClick={() => handleAddKanji(inputChar)}
            disabled={!inputChar.trim() || compareChars.length >= 6}
            className="h-10 px-4 text-xs sm:text-[13px] font-bold text-white bg-teal-700 hover:bg-teal-800 disabled:bg-slate-100 dark:disabled:bg-slate-800 disabled:text-slate-400 dark:disabled:text-slate-500 border border-teal-800 disabled:border-slate-200 dark:disabled:border-slate-700 rounded-xl transition-all cursor-pointer disabled:cursor-not-allowed shadow-2xs flex items-center justify-center gap-1.5 shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>{t('compare.addCharBtn')}</span>
          </button>
        </div>

        {/* Các bộ Preset gợi ý sẵn */}
        <div className="space-y-1.5 pt-1">
          <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 font-semibold">
            <Layers3 className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
            <span>{t('compare.presetsTitle')}</span>
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto pb-1 no-scrollbar">
            {CONFUSION_PRESETS.map((p) => {
              const isCurrent = p.chars.join('') === compareChars.join('');
              const meta = getPresetMeta(p.chars.join(''), p.label, p.desc);
              return (
                <button
                  key={p.name}
                  type="button"
                  onClick={() => handleSelectPreset(p.chars)}
                  className={`px-2.5 py-1.5 rounded-xl border text-xs font-semibold transition-all shrink-0 cursor-pointer flex items-center gap-1.5 ${
                    isCurrent
                      ? 'bg-teal-700 text-white border-teal-800 shadow-xs'
                      : 'bg-slate-50 dark:bg-slate-900 hover:bg-teal-50/70 dark:hover:bg-teal-950/60 text-slate-700 dark:text-slate-200 hover:text-teal-900 dark:hover:text-teal-200 border-slate-200 dark:border-slate-700/80'
                  }`}
                  title={`${meta.label} - ${meta.desc}`}
                >
                  <span className="font-kanji font-bold text-sm tracking-wider">{p.name}</span>
                  <span className={`text-[10px] hidden sm:inline ${isCurrent ? 'text-teal-100' : 'text-slate-400'}`}>
                    ({meta.label})
                  </span>
                </button>
              );
            })}
          </div>
        </div>
          </>
        )}
      </div>

      {activeTab === 'trainer' ? (
        <ConfusableTrainerPanel
          currentCompareChars={compareChars}
          onSendToCompare={(chars) => {
            setCompareChars(chars.slice(0, 6));
            setActiveTab('compare');
          }}
        />
      ) : (
        <>

      {/* Main Comparison Matrix Area */}
      {compareChars.length === 0 ? (
        <div className="bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200/90 dark:border-slate-700/80 p-12 text-center space-y-3">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-teal-50 dark:bg-teal-950/60 border border-teal-100 dark:border-teal-800/70 flex items-center justify-center text-teal-600">
            <Columns3 className="w-8 h-8" />
          </div>
          <h3 className="font-bold text-slate-800 dark:text-slate-100 text-base">{t('compare.emptyTitle')}</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            {t('compare.emptyDesc')}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Box phân tích tổng quan: Bộ thủ chung & Điểm phân biệt */}
          {comparisonAnalysis && comparisonAnalysis.sharedComponents.length > 0 && (
            <div className="bg-gradient-to-r from-amber-50/90 via-teal-50/50 to-blue-50/70 dark:from-amber-950/45 dark:via-teal-950/40 dark:to-blue-950/45 border border-amber-200/90 dark:border-amber-800/70 rounded-2xl p-4 shadow-2xs space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-amber-950 dark:text-amber-100">
                <Lightbulb className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                <span>{t('compare.analysisTitle')}</span>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-700 dark:text-slate-200">
                <span className="font-semibold text-slate-600 dark:text-slate-300">{t('compare.sharedComponentsLabel')}</span>
                {comparisonAnalysis.sharedComponents.map((item) => (
                  <span
                    key={item.radical}
                    className="inline-flex items-center gap-1.5 bg-white dark:bg-[#131c2e] px-2.5 py-1 rounded-xl border border-amber-300 dark:border-amber-700/80 font-medium shadow-2xs text-amber-950 dark:text-amber-100"
                  >
                    <span className="font-kanji font-bold text-sm text-teal-800 dark:text-teal-300">{item.radical}</span>
                    {showHanViet && item.hanViet && <span className="font-bold text-xs">{item.hanViet}</span>}
                    {!isEn && item.meaning && <span className="text-[11px] text-slate-500 dark:text-slate-400">({item.meaning})</span>}
                    <span className="text-[10px] bg-amber-100 dark:bg-amber-900/45 text-amber-800 dark:text-amber-300 px-1.5 py-0.2 rounded-full font-bold">
                      {t('compare.sharedCount', { count: item.count, total: compareChars.length })}
                    </span>
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Grid đa cột cuộn ngang mượt mà */}
          <div className="overflow-x-auto pb-4 pt-1">
            <div
              className="grid gap-4 items-stretch"
              style={{
                gridTemplateColumns: `repeat(${compareChars.length}, minmax(280px, 1fr))`,
                minWidth: compareChars.length > 2 ? `${compareChars.length * 290}px` : 'auto',
              }}
            >
              {compareChars.map((char, index) => {
                const hex = char.codePointAt(0)?.toString(16).toLowerCase().padStart(5, '0') || '';
                const svgUrl = `https://raw.githubusercontent.com/KanjiVG/kanjivg/master/kanji/${hex}.svg`;
                const detail = enrichedDetails[char] || getKanjiInfo(char);
                const decomp = decompositions[char];

                // Kiểm tra xem ý nghĩa có phải là placeholder không
                const hasValidMeaning =
                  detail?.meanings &&
                  detail.meanings.length > 0 &&
                  !detail.meanings[0].includes('Tra Mazii') &&
                  !detail.meanings[0].includes('Bấm "Xem nét') &&
                  !detail.meanings[0].includes('Đang cập nhật');

                const hasValidOn =
                  detail?.on &&
                  detail.on.length > 0 &&
                  !detail.on[0].includes('Tra Mazii') &&
                  !detail.on[0].startsWith('Đang cập nhật');
                const hasValidKun =
                  detail?.kun &&
                  detail.kun.length > 0 &&
                  !detail.kun[0].includes('Tra Mazii') &&
                  !detail.kun[0].startsWith('Đang cập nhật');

                return (
                  <div
                    key={char}
                    className="bg-white dark:bg-[#131c2e] rounded-2xl border-2 border-slate-200/90 dark:border-slate-700/80 shadow-xs hover:border-teal-400 transition-all flex flex-col justify-between overflow-hidden group"
                  >
                    {/* Header Cột: Chữ Hán, STT, Nút xóa (h-12) */}
                    <div className="h-12 px-3.5 bg-slate-50/80 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-700/80 flex items-center justify-between shrink-0">
                      <div className="flex items-center gap-2">
                        <span className="w-6 h-6 rounded-full bg-teal-100 dark:bg-teal-900/50 text-teal-800 dark:text-teal-300 text-xs font-bold font-mono flex items-center justify-center">
                          #{index + 1}
                        </span>
                        {detail?.jlpt && (
                          <span className={`text-[10px] px-1.5 py-0.5 rounded font-bold border ${getJlptBadgeClass(detail.jlpt)}`}>
                            {detail.jlpt}
                          </span>
                        )}
                        {detail?.strokeCount && (
                          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 bg-white dark:bg-[#131c2e] px-2 py-0.5 rounded-md border border-slate-200 dark:border-slate-700/80">
                            {t('compare.strokesCount', { count: detail.strokeCount })}
                          </span>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => handleRemoveKanji(char)}
                        className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 rounded-lg transition-colors cursor-pointer"
                        title={t('compare.removeCharTitle')}
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    {/* Nội dung cột đồng bộ chiều cao từng hàng */}
                    <div className="p-3.5 space-y-3 flex-1 flex flex-col justify-between">
                      {/* Hàng 1: Tiêu đề Chữ & Hán-Việt (h-22) */}
                      <div className="h-22 flex flex-col items-center justify-center shrink-0 space-y-1">
                        <div className="relative inline-flex items-center justify-center">
                          <span className="font-kanji font-black text-5xl text-slate-900 dark:text-slate-100 group-hover:text-teal-700 transition-colors leading-none">
                            {char}
                          </span>
                          <button
                            type="button"
                            onClick={() => speakJapanese(char)}
                            className="p-1.5 text-slate-400 hover:text-teal-700 dark:hover:text-teal-300 hover:bg-teal-50 dark:hover:bg-teal-950/60 rounded-lg transition-colors cursor-pointer absolute -right-8 top-1/2 -translate-y-1/2"
                            title={t('compare.listenTitle')}
                          >
                            <Volume2 className="w-4 h-4" />
                          </button>
                        </div>
                        {showHanViet && (
                          <div>
                            <span className="inline-block text-xs font-bold text-teal-900 dark:text-teal-200 bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800/70 px-2.5 py-0.5 rounded-lg shadow-2xs">
                              {detail?.hanViet || t('compare.unknownHv')}
                            </span>
                          </div>
                        )}
                      </div>

                      {/* Hàng 2: Khung Hoạt ảnh Nét Vẽ SVG (h-[195px]) */}
                      <div className="h-[195px] flex items-center justify-center shrink-0">
                        <div className="relative w-full aspect-square max-w-[190px] mx-auto bg-slate-50/70 dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-700/80 p-2 shadow-inner flex items-center justify-center overflow-hidden">
                          {includeGrid && <KanjiGridOverlay dashed={true} type="mi" />}
                          <KanjiSvgView
                            svgUrl={svgUrl}
                            kanji={char}
                            animKey={animSyncKey}
                            loopMode={animMode}
                            className="w-full h-full object-contain relative z-0"
                          />
                        </div>
                      </div>

                      {/* Hàng 3: Ý nghĩa (Cố định h-[68px] đồng bộ ngang hàng) */}
                      <div className="h-[68px] bg-slate-50 dark:bg-slate-900 rounded-xl p-2.5 border border-slate-100 dark:border-slate-800 flex flex-col justify-start shrink-0 overflow-hidden">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-0.5 shrink-0">
                          {t('compare.meaningLabel')}
                        </span>
                        <p className="text-xs font-semibold text-slate-800 dark:text-slate-100 line-clamp-2 leading-snug">
                          {isEn ? (
                            (() => {
                              const enMeanings = getEnglishMeaningsSync(char);
                              return enMeanings && enMeanings.length > 0 ? (
                                enMeanings.join(', ')
                              ) : (
                                <span className="text-slate-400 italic">{t('compare.loadingMeaning')}</span>
                              );
                            })()
                          ) : hasValidMeaning ? (
                            detail.meanings.join(', ')
                          ) : (
                            <span className="text-slate-400 italic">{t('compare.loadingMeaning')}</span>
                          )}
                        </p>
                      </div>

                      {/* Hàng 4: TÁCH BỘ THỦ NGẮN GỌN (Cố định h-[112px] ngang hàng, mở modal để bóc tách đa cấp) */}
                      <div className="h-[112px] bg-gradient-to-br from-teal-50/70 via-slate-50 to-teal-50/30 dark:from-teal-950/45 dark:via-slate-900 dark:to-teal-950/25 rounded-xl p-2.5 border border-teal-200/90 dark:border-teal-800/70 shadow-2xs flex flex-col justify-between shrink-0">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-extrabold uppercase tracking-wider text-teal-900 dark:text-teal-200 flex items-center gap-1">
                            <Layers3 className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
                            {t('compare.radicalsTitle')}
                          </span>
                          {decomp?.isSelfRadical ? (
                            <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-amber-100 dark:bg-amber-900/45 text-amber-900 dark:text-amber-200 border border-amber-300 dark:border-amber-700/80">
                              {t('compare.selfRadical')}
                            </span>
                          ) : decomp && (decomp.directComponents || decomp.components).length > 0 ? (
                            <span className="text-[10px] font-bold px-1.5 py-0.2 rounded-full bg-teal-100/90 dark:bg-teal-900/50 text-teal-900 dark:text-teal-200 border border-teal-200 dark:border-teal-800/70">
                              {t('compare.componentsCount', { count: (decomp.directComponents || decomp.components).length })}
                            </span>
                          ) : null}
                        </div>

                        {/* Công thức phân rã nét trực quan */}
                        <div className="py-1 px-2 rounded-lg bg-white/90 dark:bg-[#131c2e] border border-teal-100 dark:border-teal-800/70 text-xs flex items-center flex-wrap gap-1 overflow-hidden max-h-[36px]">
                          <span className="font-kanji font-black text-xs text-teal-950 dark:text-teal-100">{char}</span>
                          <span className="text-slate-400 font-bold">=</span>
                          {decomp && (decomp.directComponents || decomp.components).length > 0 ? (
                            (decomp.directComponents || decomp.components).map((comp, cIdx) => (
                              <React.Fragment key={cIdx}>
                                {cIdx > 0 && <span className="text-teal-600 font-bold text-[10px]">+</span>}
                                <span
                                  className={`inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded font-kanji font-bold text-xs border ${
                                    comp.isPrimaryRadical
                                      ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 border-amber-300 dark:border-amber-700/80'
                                      : 'bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-100 border-slate-200 dark:border-slate-700/80'
                                  }`}
                                  title={
                                    showHanViet
                                      ? `${comp.positionName || t('compare.componentFallback')}: ${comp.hanViet || ''} ${comp.meaning ? '- ' + comp.meaning : ''}`
                                      : comp.radical
                                  }
                                >
                                  <span>{comp.radical}</span>
                                  {comp.isPrimaryRadical && <span className="text-[8px] text-amber-600">★</span>}
                                  {showHanViet && comp.hanViet && (
                                    <span className="text-[9px] font-sans font-medium text-slate-600 dark:text-slate-300">
                                      {comp.hanViet}
                                    </span>
                                  )}
                                </span>
                              </React.Fragment>
                            ))
                          ) : (
                            <span className="text-slate-400 text-[11px] italic">{t('compare.decomposing')}</span>
                          )}
                        </div>

                        {/* Nút xem sơ đồ bóc tách (hỗ trợ toggle đa cấp) */}
                        <button
                          type="button"
                          onClick={() => setSelectedTreeModalChar(char)}
                          className="w-full py-1 text-[11px] font-bold text-teal-800 dark:text-teal-300 hover:text-white bg-white dark:bg-[#131c2e] hover:bg-teal-700 border border-teal-300 dark:border-teal-700/80 rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-2xs group"
                        >
                          <GitBranch className="w-3.5 h-3.5 text-teal-600 group-hover:text-white" />
                          <span>{t('compare.openTreeBtn')}</span>
                        </button>
                      </div>

                      {/* Hàng 5: Âm On (Cố định h-[60px] đồng bộ ngang hàng) */}
                      <div className="h-[60px] bg-blue-50/60 dark:bg-blue-950/45 border border-blue-200/80 dark:border-blue-800/70 rounded-xl p-2.5 flex flex-col justify-center shrink-0">
                        <span className="text-[10px] font-bold text-blue-800 dark:text-blue-300 block mb-0.5">
                          {t('compare.onLabel')}
                        </span>
                        <span className="font-mono font-bold text-blue-950 dark:text-blue-100 truncate text-xs">
                          {hasValidOn ? detail.on.join(', ') : '—'}
                        </span>
                      </div>

                      {/* Hàng 6: Âm Kun (Cố định h-[60px] đồng bộ ngang hàng) */}
                      <div className="h-[60px] bg-emerald-50/60 dark:bg-emerald-950/50 border border-emerald-200/80 dark:border-emerald-800/70 rounded-xl p-2.5 flex flex-col justify-center shrink-0">
                        <span className="text-[10px] font-bold text-emerald-800 dark:text-emerald-300 block mb-0.5">
                          {t('compare.kunLabel')}
                        </span>
                        <span className="font-mono font-bold text-emerald-950 dark:text-emerald-100 truncate text-xs">
                          {hasValidKun ? detail.kun.join(', ') : '—'}
                        </span>
                      </div>

                      {/* Hàng 7: Từ vựng thường gặp (Cố định h-[180px] đồng bộ ngang hàng) */}
                      <div className="h-[180px] flex flex-col shrink-0 space-y-1">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1 shrink-0">
                          <BookOpen className="w-3 h-3" />
                          {t('compare.examplesHeading')}
                        </span>
                        <div className="space-y-1 flex-1 flex flex-col justify-between">
                          {detail?.examples && detail.examples.length > 0 ? (
                            detail.examples.slice(0, 3).map((ex, i) => (
                              <div
                                key={i}
                                className="h-[46px] p-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200/70 dark:border-slate-700/80 text-[11px] flex flex-col justify-center overflow-hidden"
                              >
                                <div className="flex items-center justify-between font-bold text-slate-800 dark:text-slate-100">
                                  <span className="font-kanji text-xs text-teal-800 dark:text-teal-300 truncate">{ex.word}</span>
                                  <span className="text-slate-500 dark:text-slate-400 font-mono text-[10px] truncate ml-1">{ex.reading}</span>
                                </div>
                                {!isEn && (
                                  <div className="text-slate-600 dark:text-slate-300 text-[10px] truncate">
                                    {showHanViet && ex.hanViet ? <strong className="text-slate-700 dark:text-slate-200">{ex.hanViet}: </strong> : null}
                                    {ex.meaning}
                                  </div>
                                )}
                              </div>
                            ))
                          ) : (
                            <div className="h-full flex items-center justify-center p-3 rounded-lg bg-slate-50/60 dark:bg-slate-900 border border-dashed border-slate-200 dark:border-slate-700/80 text-[10px] text-slate-400 italic">
                              {t('compare.noExamples')}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Footer Thẻ Cột (h-14) */}
                    <div className="h-14 p-2.5 bg-slate-50/80 dark:bg-slate-900 border-t border-slate-200 dark:border-slate-700/80 text-center flex items-center justify-center shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          const item = {
                            id: index + 1,
                            kanji: char,
                            hex,
                            svgUrl,
                            unicodeDecimal: char.charCodeAt(0),
                            detail,
                          };
                          handleInspectKanji(item);
                        }}
                        className="w-full py-1.5 px-3 text-xs font-semibold text-teal-800 dark:text-teal-300 bg-white dark:bg-[#131c2e] hover:bg-teal-50 dark:hover:bg-teal-950/60 border border-teal-200 dark:border-teal-800/70 rounded-xl transition-all shadow-2xs hover:shadow-xs cursor-pointer"
                      >
                        {t('compare.inspectBtn')}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Modal Sơ đồ Cây Bóc Tách Bộ Thủ (khi nhấn "Xem sơ đồ cây bóc tách") */}
      {selectedTreeModalChar && decompositions[selectedTreeModalChar] && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white dark:bg-[#131c2e] rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-4 sm:p-6 shadow-2xl border border-slate-200 dark:border-slate-700/80 relative animate-in zoom-in-95 duration-200">
            <button
              type="button"
              onClick={() => setSelectedTreeModalChar(null)}
              className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
              title={t('compare.closeModal')}
            >
              <X className="w-5 h-5" />
            </button>

            <KanjiRadicalTree
              decomposition={decompositions[selectedTreeModalChar]}
              onSelectKanji={(k) => {
                handleAddKanji(k);
                setSelectedTreeModalChar(null);
              }}
            />
          </div>
        </div>
      )}
        </>
      )}
    </div>
  );
};
