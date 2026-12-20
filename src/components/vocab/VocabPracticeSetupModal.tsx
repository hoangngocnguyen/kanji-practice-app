import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Headphones,
  HelpCircle,
  Layers,
  PenLine,
  Play,
  Shuffle,
  X,
} from 'lucide-react';
import { VocabCard, VocabPracticeMode } from '../../types/vocab';
import { isVocabCardDue } from '../../context/VocabContext';

export interface VocabPracticeLaunchConfig {
  modes: VocabPracticeMode[];
  onlyDue: boolean;
  shuffleCards: boolean;
  shuffleModes: boolean;
}

interface VocabPracticeSetupModalProps {
  isOpen: boolean;
  title: string;
  cards: VocabCard[];
  defaultOnlyDue?: boolean;
  onClose: () => void;
  onStart: (config: VocabPracticeLaunchConfig) => void;
}

interface StoredSetupPrefs {
  isMixMode: boolean;
  singleMode: VocabPracticeMode;
  mixModes: VocabPracticeMode[];
  shuffleCards: boolean;
  shuffleModes: boolean;
}

const SETUP_PREFS_KEY = 'luyenkanji_vocab_setup_modal_v1';

const MODE_OPTIONS: Array<{
  id: VocabPracticeMode;
  label: string;
  desc: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    id: 'flashcard',
    label: 'Flashcard',
    desc: 'Lật thẻ 2 mặt, tự chấm mức nhớ SRS',
    icon: Layers,
  },
  {
    id: 'quiz',
    label: 'Quiz trắc nghiệm',
    desc: 'Chọn nhanh 1 trong 4 đáp án đúng',
    icon: HelpCircle,
  },
  {
    id: 'cloze',
    label: 'Điền từ / Cloze',
    desc: 'Đoán chữ Kanji thiếu & điền vào câu',
    icon: PenLine,
  },
  {
    id: 'dictation',
    label: 'Nghe chép',
    desc: 'Nghe phát âm tiếng Nhật và gõ lại',
    icon: Headphones,
  },
];

const ALL_MODES: VocabPracticeMode[] = ['flashcard', 'quiz', 'cloze', 'dictation'];

function loadSetupPrefs(): StoredSetupPrefs {
  const defaults: StoredSetupPrefs = {
    isMixMode: false,
    singleMode: 'flashcard',
    mixModes: ['flashcard', 'quiz', 'cloze', 'dictation'],
    shuffleCards: true,
    shuffleModes: true,
  };
  try {
    const raw = localStorage.getItem(SETUP_PREFS_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<StoredSetupPrefs>;
    const validSingle: VocabPracticeMode =
      parsed.singleMode === 'quiz' ||
      parsed.singleMode === 'cloze' ||
      parsed.singleMode === 'dictation'
        ? parsed.singleMode
        : 'flashcard';
    const validMix = Array.isArray(parsed.mixModes)
      ? parsed.mixModes.filter((m): m is VocabPracticeMode =>
          ALL_MODES.includes(m as VocabPracticeMode)
        )
      : defaults.mixModes;
    return {
      isMixMode: Boolean(parsed.isMixMode),
      singleMode: validSingle,
      mixModes: validMix.length > 0 ? validMix : defaults.mixModes,
      shuffleCards: typeof parsed.shuffleCards === 'boolean' ? parsed.shuffleCards : true,
      shuffleModes: typeof parsed.shuffleModes === 'boolean' ? parsed.shuffleModes : true,
    };
  } catch {
    return defaults;
  }
}

export const VocabPracticeSetupModal: React.FC<VocabPracticeSetupModalProps> = ({
  isOpen,
  title,
  cards,
  defaultOnlyDue = true,
  onClose,
  onStart,
}) => {
  const initialPrefs = useMemo(() => loadSetupPrefs(), []);
  const [isMixMode, setIsMixMode] = useState(initialPrefs.isMixMode);
  const [singleMode, setSingleMode] = useState<VocabPracticeMode>(initialPrefs.singleMode);
  const [mixModes, setMixModes] = useState<VocabPracticeMode[]>(initialPrefs.mixModes);
  const [shuffleCards, setShuffleCards] = useState(initialPrefs.shuffleCards);
  const [shuffleModes, setShuffleModes] = useState(initialPrefs.shuffleModes);

  const dueCount = useMemo(
    () => cards.filter((c) => isVocabCardDue(c)).length,
    [cards]
  );
  const [onlyDue, setOnlyDue] = useState<boolean>(() => defaultOnlyDue && dueCount > 0);

  // Sync due scope when modal opens for a different deck/subset
  useEffect(() => {
    if (!isOpen) return;
    setOnlyDue(defaultOnlyDue && dueCount > 0);
  }, [isOpen, defaultOnlyDue, dueCount]);

  // Persist user preferences
  useEffect(() => {
    try {
      const payload: StoredSetupPrefs = {
        isMixMode,
        singleMode,
        mixModes,
        shuffleCards,
        shuffleModes,
      };
      localStorage.setItem(SETUP_PREFS_KEY, JSON.stringify(payload));
    } catch {}
  }, [isMixMode, singleMode, mixModes, shuffleCards, shuffleModes]);

  // Escape to close
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const targetCount = onlyDue && dueCount > 0 ? dueCount : cards.length;
  const activeModes = isMixMode ? mixModes : [singleMode];

  const handleToggleMixItem = (id: VocabPracticeMode) => {
    setMixModes((prev) => {
      if (prev.includes(id)) {
        if (prev.length <= 1) return prev; // keep at least 1 selected
        return prev.filter((m) => m !== id);
      }
      return ALL_MODES.filter((m) => m === id || prev.includes(m));
    });
  };

  const handleSelectAllMix = () => {
    setIsMixMode(true);
    setMixModes([...ALL_MODES]);
  };

  const handleLaunch = () => {
    if (cards.length === 0) return;
    onStart({
      modes: activeModes,
      onlyDue: onlyDue && dueCount > 0,
      shuffleCards,
      shuffleModes: isMixMode ? shuffleModes : false,
    });
  };

  const summaryModeText =
    activeModes.length === 1
      ? MODE_OPTIONS.find((m) => m.id === activeModes[0])?.label || 'Flashcard'
      : shuffleModes
      ? `Xáo trộn ${activeModes.length} hình thức`
      : `Xoay vòng ${activeModes.length} hình thức`;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-xs flex items-center justify-center p-3.5 sm:p-5"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="vocab-setup-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200 dark:border-slate-700/80 shadow-2xl overflow-hidden flex flex-col max-h-[92dvh]"
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-start justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <h3 id="vocab-setup-title" className="text-base font-extrabold text-slate-900 dark:text-slate-100">
              Chọn hình thức ôn tập
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate tabular-nums">
              {title} · {dueCount > 0 ? `${dueCount} đến hạn / ` : ''}
              {cards.length} từ
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="w-9 h-9 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#131c2e] hover:bg-slate-50 dark:hover:bg-slate-800/70 text-slate-500 dark:text-slate-400 flex items-center justify-center cursor-pointer shrink-0 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-5 overflow-y-auto overscroll-contain">
          {/* Mode Type Toggle: Single vs Mix */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex p-1 bg-slate-100 dark:bg-slate-800 rounded-xl gap-1">
                <button
                  type="button"
                  onClick={() => setIsMixMode(false)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    !isMixMode
                      ? 'bg-white dark:bg-[#131c2e] text-teal-800 dark:text-teal-300 shadow-2xs'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  1 hình thức
                </button>
                <button
                  type="button"
                  onClick={() => setIsMixMode(true)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
                    isMixMode
                      ? 'bg-white dark:bg-[#131c2e] text-teal-800 dark:text-teal-300 shadow-2xs'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Shuffle className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
                  <span>Xáo trộn nhiều hình thức</span>
                </button>
              </div>

              {isMixMode && mixModes.length < ALL_MODES.length && (
                <button
                  type="button"
                  onClick={handleSelectAllMix}
                  className="text-xs font-semibold text-teal-700 dark:text-teal-400 hover:text-teal-800 dark:hover:text-teal-300 cursor-pointer whitespace-nowrap"
                >
                  Chọn cả 4 hình thức
                </button>
              )}
            </div>

            {/* 4 Mode Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {MODE_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                const isSelected = isMixMode
                  ? mixModes.includes(opt.id)
                  : singleMode === opt.id;

                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() =>
                      isMixMode ? handleToggleMixItem(opt.id) : setSingleMode(opt.id)
                    }
                    className={`p-3.5 rounded-xl border text-left transition-colors flex items-start gap-3 cursor-pointer ${
                      isSelected
                        ? 'bg-teal-50/70 dark:bg-teal-950/60 border-teal-500 text-slate-900 dark:text-slate-100'
                        : 'bg-slate-50/70 dark:bg-slate-900 hover:bg-slate-100/80 dark:hover:bg-slate-800 border-slate-200 dark:border-slate-700/80 text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border ${
                        isSelected
                          ? 'bg-white dark:bg-[#131c2e] border-teal-200 dark:border-teal-800/70 text-teal-700 dark:text-teal-400'
                          : 'bg-white dark:bg-[#131c2e] border-slate-200 dark:border-slate-700/80 text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="text-xs sm:text-[13px] font-bold text-slate-900 dark:text-slate-100">
                        {opt.label}
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
                        {opt.desc}
                      </p>
                    </div>

                    <div
                      className={`w-5 h-5 mt-0.5 flex items-center justify-center shrink-0 border transition-colors ${
                        isMixMode ? 'rounded-md' : 'rounded-full'
                      } ${
                        isSelected
                          ? 'bg-teal-700 border-teal-700 text-white'
                          : 'bg-white dark:bg-[#131c2e] border-slate-300 dark:border-slate-600'
                      }`}
                    >
                      {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Scope & Order Settings */}
          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
            {dueCount > 0 && dueCount < cards.length && (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">Phạm vi thẻ</span>
                <div className="inline-flex p-1 bg-slate-100 dark:bg-slate-800 rounded-xl gap-1">
                  <button
                    type="button"
                    onClick={() => setOnlyDue(true)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer tabular-nums whitespace-nowrap ${
                      onlyDue
                        ? 'bg-white dark:bg-[#131c2e] text-teal-800 dark:text-teal-300 shadow-2xs'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    Đến hạn ({dueCount})
                  </button>
                  <button
                    type="button"
                    onClick={() => setOnlyDue(false)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer tabular-nums whitespace-nowrap ${
                      !onlyDue
                        ? 'bg-white dark:bg-[#131c2e] text-teal-800 dark:text-teal-300 shadow-2xs'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    Toàn bộ ({cards.length})
                  </button>
                </div>
              </div>
            )}

            <div className="flex flex-col gap-2">
              <label className="inline-flex items-center gap-2.5 text-xs text-slate-700 dark:text-slate-200 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={shuffleCards}
                  onChange={(e) => setShuffleCards(e.target.checked)}
                  className="rounded border-slate-300 dark:border-slate-600 text-teal-700 dark:text-teal-400"
                />
                <span>Xáo trộn thứ tự các từ vựng</span>
              </label>

              {isMixMode && mixModes.length > 1 && (
                <label className="inline-flex items-center gap-2.5 text-xs text-slate-700 dark:text-slate-200 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={shuffleModes}
                    onChange={(e) => setShuffleModes(e.target.checked)}
                    className="rounded border-slate-300 dark:border-slate-600 text-teal-700 dark:text-teal-400"
                  />
                  <span>Xáo trộn ngẫu nhiên hình thức giữa các thẻ (thay vì xoay vòng đều)</span>
                </label>
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="text-xs text-slate-600 dark:text-slate-300 tabular-nums">
            <strong className="text-slate-900 dark:text-slate-100">{targetCount}</strong> từ · {summaryModeText}
          </div>

          <div className="flex items-center gap-2 ml-auto">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-[#131c2e] border border-slate-200 dark:border-slate-700/80 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl cursor-pointer min-h-[40px] whitespace-nowrap"
            >
              Hủy
            </button>
            <button
              type="button"
              disabled={cards.length === 0 || activeModes.length === 0}
              onClick={handleLaunch}
              className="px-4 py-2 text-xs font-bold text-white bg-teal-700 hover:bg-teal-800 disabled:opacity-45 rounded-xl inline-flex items-center gap-1.5 cursor-pointer min-h-[40px] whitespace-nowrap shadow-2xs"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Bắt đầu ôn tập</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
