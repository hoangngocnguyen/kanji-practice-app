import React, { useState, useEffect } from 'react';
import {
  Settings,
  X,
  Palette,
  History,
  BookOpen,
  Check,
  RotateCcw,
  Trash2,
  SlidersHorizontal,
  Gauge,
  AlertTriangle,
  Bell,
  BellOff,
  Flame,
  Smartphone,
  Sun,
  Moon,
  Monitor,
  Languages,
} from 'lucide-react';
import {
  DEFAULT_STROKE_SPEED_KEY,
  MAZII_STROKE_COLORS,
  STROKE_SPEED_OPTIONS,
  getSavedDefaultStrokeSpeed,
} from './StrokeAnimation';
import { KanjiItem } from '../types/kanji';
import { useNotifications } from '../context/NotificationContext';
import { useTheme, ThemeMode } from '../context/ThemeContext';
import { useLocale } from '../context/LocaleContext';
import {
  loadLocalStudyStats,
  setStreakReminderSettings,
  STUDY_STATS_UPDATED_EVENT,
} from '../services/studyStatsService';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  historyCount: number;
  historyItems?: KanjiItem[];
  historyLimit?: number | null;
  onChangeHistoryLimit?: (limit: number | null) => void;
  onRemoveHistoryChars?: (chars: string[]) => void;
  onTrimHistoryToLimit?: (limit: number) => void;
  onClearHistory: () => void;
  showToast?: (msg: string, type?: 'success' | 'info' | 'error') => void;
}

const HISTORY_PRESETS: Array<{ label: string; value: number | null }> = [
  { label: '25 từ', value: 25 },
  { label: '50 từ', value: 50 },
  { label: '100 từ', value: 100 },
  { label: '200 từ', value: 200 },
  { label: 'Không giới hạn', value: null },
];

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  historyCount,
  historyItems = [],
  historyLimit = 50,
  onChangeHistoryLimit,
  onRemoveHistoryChars,
  onTrimHistoryToLimit,
  onClearHistory,
  showToast,
}) => {
  const { mode: themeMode, resolvedTheme, setMode: setThemeMode } = useTheme();
  const { locale, isEn, setLocale, t } = useLocale();
  // 1. Color mode ('multi' | 'single')
  const [colorMode, setColorMode] = useState<'multi' | 'single'>(() => {
    try {
      return (localStorage.getItem('kanji_stroke_color_mode') as 'multi' | 'single') || 'multi';
    } catch {
      return 'multi';
    }
  });

  // 2. Single stroke color
  const [singleColor, setSingleColor] = useState<string>(() => {
    try {
      return localStorage.getItem('kanji_stroke_single_color') || '#dc2626';
    } catch {
      return '#dc2626';
    }
  });

  // 3. Default stroke animation speed
  const [defaultStrokeSpeed, setDefaultStrokeSpeed] = useState<number>(() =>
    getSavedDefaultStrokeSpeed()
  );

  // 4. List Furigana setting
  const [showListFurigana, setShowListFurigana] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('kanji_setting_list_furigana');
      return saved !== null ? saved === 'true' : false;
    } catch {
      return false;
    }
  });

  // 5. Input & Romaji Font Size setting
  const [fontSize, setFontSize] = useState<string>(() => {
    try {
      return localStorage.getItem('kanji_setting_input_font_size') || 'md';
    } catch {
      return 'md';
    }
  });

  // 6. History limit editor & 2-option reduction confirmation state
  const [customLimitInput, setCustomLimitInput] = useState<string>(() =>
    historyLimit === null ? '' : String(historyLimit)
  );
  const [pendingLimit, setPendingLimit] = useState<number | null>(null);
  const [isSelectingToDelete, setIsSelectingToDelete] = useState<boolean>(false);
  const [selectedCharsToDelete, setSelectedCharsToDelete] = useState<string[]>([]);
  const [historyFeedback, setHistoryFeedback] = useState<string | null>(null);
  const [historyLimitError, setHistoryLimitError] = useState<string | null>(null);

  const {
    pushSupported,
    pushServerConfigured,
    pushPermission,
    isPushSubscribed,
    isPushBusy,
    needsIosHomeScreenInstall,
    enableWebPush,
    disableWebPush,
  } = useNotifications();

  const [reminderEnabled, setReminderEnabled] = useState<boolean>(
    () => loadLocalStudyStats().reminderEnabled
  );
  const [reminderHourVn, setReminderHourVn] = useState<number>(
    () => loadLocalStudyStats().reminderHourVn
  );

  useEffect(() => {
    if (isOpen) {
      setDefaultStrokeSpeed(getSavedDefaultStrokeSpeed());
      setCustomLimitInput(historyLimit === null ? '' : String(historyLimit));
      setPendingLimit(null);
      setIsSelectingToDelete(false);
      setSelectedCharsToDelete([]);
      setHistoryFeedback(null);
      setHistoryLimitError(null);
      const st = loadLocalStudyStats();
      setReminderEnabled(st.reminderEnabled);
      setReminderHourVn(st.reminderHourVn);
    }
  }, [isOpen, historyLimit]);

  useEffect(() => {
    const syncReminderState = () => {
      const st = loadLocalStudyStats();
      setReminderEnabled(st.reminderEnabled);
      setReminderHourVn(st.reminderHourVn);
    };
    window.addEventListener(STUDY_STATS_UPDATED_EVENT, syncReminderState);
    return () => window.removeEventListener(STUDY_STATS_UPDATED_EVENT, syncReminderState);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleToggleReminder = async (val: boolean) => {
    setReminderEnabled(val);
    await setStreakReminderSettings(val, reminderHourVn);
    showToast?.(
      val
        ? isEn
          ? 'Daily streak reminder turned ON'
          : 'Đã BẬT nhắc học giữ Streak mỗi ngày'
        : isEn
        ? 'Daily streak reminder turned OFF'
        : 'Đã TẮT nhắc học giữ Streak',
      'info'
    );
  };

  const handleChangeReminderHour = async (hour: number) => {
    setReminderHourVn(hour);
    await setStreakReminderSettings(reminderEnabled, hour);
    showToast?.(
      isEn
        ? `Reminder time set to ${String(hour).padStart(2, '0')}:00 (GMT+7)`
        : `Đã đặt giờ nhắc học lúc ${String(hour).padStart(2, '0')}:00 (giờ VN)`,
      'info'
    );
  };

  const handleSelectColorMode = (mode: 'multi' | 'single') => {
    setColorMode(mode);
    try {
      localStorage.setItem('kanji_stroke_color_mode', mode);
      window.dispatchEvent(new Event('storage'));
      if (showToast) {
        showToast(
          isEn
            ? `Switched stroke mode to ${mode === 'multi' ? 'Multi-color' : 'Single color'}`
            : `Đã chuyển sang chế độ nét ${mode === 'multi' ? 'Đa màu (Mazii)' : 'Đơn màu'}`,
          'info'
        );
      }
    } catch {}
  };

  const handleSelectSingleColor = (color: string) => {
    setSingleColor(color);
    try {
      localStorage.setItem('kanji_stroke_single_color', color);
      window.dispatchEvent(new Event('storage'));
      if (showToast) showToast(isEn ? 'Single stroke color saved' : 'Đã lưu màu nét vẽ đơn', 'info');
    } catch {}
  };

  const handleSelectDefaultStrokeSpeed = (speed: number) => {
    setDefaultStrokeSpeed(speed);
    try {
      localStorage.setItem(DEFAULT_STROKE_SPEED_KEY, String(speed));
      window.dispatchEvent(
        new CustomEvent('kanji-stroke-speed-change', { detail: { speed } })
      );
      window.dispatchEvent(new Event('storage'));
      if (showToast) {
        showToast(
          isEn
            ? `Applied ${speed}x stroke speed to all animations`
            : `Đã áp dụng tốc độ nét vẽ ${speed}x cho mọi hoạt ảnh`,
          'info'
        );
      }
    } catch {}
  };

  const handleToggleListFurigana = (val: boolean) => {
    setShowListFurigana(val);
    try {
      localStorage.setItem('kanji_setting_list_furigana', String(val));
      window.dispatchEvent(new Event('storage'));
      if (showToast) {
        showToast(
          isEn
            ? `Turned ${val ? 'ON' : 'OFF'} Furigana above kanji`
            : `Đã ${val ? 'BẬT' : 'TẮT'} phiên âm Hiragana trên đầu chữ Kanji`,
          'info'
        );
      }
    } catch {}
  };

  const handleSelectFontSize = (size: string) => {
    setFontSize(size);
    try {
      localStorage.setItem('kanji_setting_input_font_size', size);
      window.dispatchEvent(new Event('storage'));
      if (showToast) {
        const px = size === 'sm' ? '12px' : size === 'lg' ? '16px' : size === 'xl' ? '18px' : '14px';
        showToast(
          isEn
            ? `Input font size changed to ${px}`
            : `Đã đổi cỡ chữ ô nhập liệu sang ${px}`,
          'info'
        );
      }
    } catch {}
  };

  const applyRequestedHistoryLimit = (nextLimit: number | null) => {
    setHistoryLimitError(null);
    setHistoryFeedback(null);

    if (nextLimit === null) {
      onChangeHistoryLimit?.(null);
      setCustomLimitInput('');
      setPendingLimit(null);
      setIsSelectingToDelete(false);
      setSelectedCharsToDelete([]);
      setHistoryFeedback(
        isEn ? 'History limit set to Unlimited.' : 'Đã chuyển bộ nhớ lịch sử sang Không giới hạn.'
      );
      return;
    }

    if (Number.isNaN(nextLimit) || nextLimit < 5) {
      setHistoryLimitError(
        isEn
          ? 'Please enter a minimum limit of 5 kanji.'
          : 'Vui lòng nhập giới hạn tối thiểu 5 chữ Kanji.'
      );
      return;
    }

    const safeLimit = Math.min(5000, Math.floor(nextLimit));
    setCustomLimitInput(String(safeLimit));

    if (historyCount > safeLimit) {
      // Prompt user with 2 options instead of silently deleting history
      setPendingLimit(safeLimit);
      setIsSelectingToDelete(false);
      setSelectedCharsToDelete([]);
      return;
    }

    onChangeHistoryLimit?.(safeLimit);
    setPendingLimit(null);
    setIsSelectingToDelete(false);
    setSelectedCharsToDelete([]);
    setHistoryFeedback(
      isEn
        ? `Saved maximum limit of ${safeLimit} kanji.`
        : `Đã lưu giới hạn tối đa ${safeLimit} chữ Kanji.`
    );
  };

  const handleApplyCustomLimit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseInt(customLimitInput.trim(), 10);
    if (Number.isNaN(parsed)) {
      setHistoryLimitError(
        isEn
          ? 'Please enter a valid number (minimum 5).'
          : 'Vui lòng nhập một số hợp lệ (tối thiểu 5).'
      );
      return;
    }
    applyRequestedHistoryLimit(parsed);
  };

  const excessCount =
    pendingLimit !== null ? Math.max(0, historyItems.length - pendingLimit) : 0;

  const handleTrimOldestConfirm = () => {
    if (pendingLimit === null) return;
    onTrimHistoryToLimit?.(pendingLimit);
    setHistoryFeedback(
      isEn
        ? `Removed ${excessCount} oldest kanji and set limit to ${pendingLimit}.`
        : `Đã xóa ${excessCount} chữ cũ nhất và đặt giới hạn mới ${pendingLimit} chữ.`
    );
    setPendingLimit(null);
    setIsSelectingToDelete(false);
    setSelectedCharsToDelete([]);
  };

  const toggleSelectCharToDelete = (char: string) => {
    setSelectedCharsToDelete((prev) =>
      prev.includes(char) ? prev.filter((c) => c !== char) : [...prev, char]
    );
  };

  const handleQuickSelectOldest = () => {
    if (pendingLimit === null || excessCount <= 0) return;
    const oldest = historyItems.slice(pendingLimit).map((k) => k.kanji);
    setSelectedCharsToDelete(oldest);
  };

  const handleConfirmSelectedDeletes = () => {
    if (pendingLimit === null || selectedCharsToDelete.length < excessCount) return;
    const removedCount = selectedCharsToDelete.length;
    onRemoveHistoryChars?.(selectedCharsToDelete);
    onChangeHistoryLimit?.(pendingLimit);
    setHistoryFeedback(
      isEn
        ? `Removed ${removedCount} selected kanji and set limit to ${pendingLimit}.`
        : `Đã xóa ${removedCount} chữ đã chọn và đặt giới hạn mới ${pendingLimit} chữ.`
    );
    setPendingLimit(null);
    setIsSelectingToDelete(false);
    setSelectedCharsToDelete([]);
  };

  const handleCancelPendingLimit = () => {
    setPendingLimit(null);
    setIsSelectingToDelete(false);
    setSelectedCharsToDelete([]);
    setCustomLimitInput(historyLimit === null ? '' : String(historyLimit));
  };

  const handleResetDefaults = () => {
    try {
      localStorage.setItem('kanji_stroke_color_mode', 'multi');
      localStorage.setItem('kanji_stroke_single_color', '#dc2626');
      localStorage.setItem(DEFAULT_STROKE_SPEED_KEY, '1');
      localStorage.setItem('kanji_setting_grid', 'true');
      localStorage.setItem('kanji_setting_list_furigana', 'false');
      localStorage.setItem('kanji_setting_input_font_size', 'md');
      setColorMode('multi');
      setSingleColor('#dc2626');
      setDefaultStrokeSpeed(1.0);
      setShowListFurigana(false);
      setFontSize('md');
      onChangeHistoryLimit?.(50);
      setCustomLimitInput('50');
      setPendingLimit(null);
      setIsSelectingToDelete(false);
      setSelectedCharsToDelete([]);
      setReminderEnabled(true);
      setReminderHourVn(20);
      void setStreakReminderSettings(true, 20);
      window.dispatchEvent(
        new CustomEvent('kanji-stroke-speed-change', { detail: { speed: 1.0 } })
      );
      window.dispatchEvent(new Event('storage'));
      if (showToast) {
        showToast(
          isEn ? 'All settings restored to defaults!' : 'Đã khôi phục cài đặt mặc định ban đầu!',
          'success'
        );
      }
    } catch {}
  };

  return (
    <div
      className="fixed inset-0 max-h-[100dvh] z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-2.5 sm:p-4 overflow-hidden overscroll-contain animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-[#131c2e] rounded-xl sm:rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700/80 max-w-lg w-full max-h-full sm:max-h-[90dvh] min-h-0 flex flex-col overflow-hidden animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="shrink-0 flex items-center justify-between px-4 sm:px-6 py-3.5 sm:py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-400 rounded-xl border border-teal-200/80 dark:border-teal-800/70">
              <Settings className="w-5 h-5 text-teal-700 dark:text-teal-400" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
                {t('settings.title')}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {isEn
                  ? 'Customize language, theme, stroke order colors, speed & history'
                  : 'Tùy chỉnh ngôn ngữ, giao diện, nét vẽ, tốc độ hoạt ảnh & lịch sử'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-700 rounded-xl transition-colors cursor-pointer"
            aria-label={t('common.close')}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-4 sm:p-6 overflow-y-auto overscroll-contain flex-1 min-h-0 space-y-5 text-xs sm:text-sm">
          {/* DISPLAY LANGUAGE: VI / EN */}
          <div className="space-y-2.5 pb-4 border-b border-slate-100 dark:border-slate-700/70">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-bold text-slate-800 dark:text-slate-100">
                <Languages className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                <span>{t('settings.languageTitle')}</span>
              </div>
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                {isEn ? 'KanjiFlow (EN)' : 'Luyện Kanji Pro (VI)'}
              </span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
              {t('settings.languageDesc')}
            </p>
            <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 dark:bg-slate-800/90 rounded-xl border border-slate-200/80 dark:border-slate-700/70">
              {(
                [
                  { id: 'vi', label: 'Tiếng Việt' },
                  { id: 'en', label: 'English' },
                ] as const
              ).map(({ id, label }) => {
                const active = locale === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setLocale(id)}
                    aria-pressed={active}
                    className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-white dark:bg-[#131c2e] text-teal-800 dark:text-teal-300 shadow-2xs ring-1 ring-slate-200/80 dark:ring-slate-600/70'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                    }`}
                  >
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* APPEARANCE: LIGHT / DARK / SYSTEM */}
          <div className="space-y-2.5 pb-4 border-b border-slate-100 dark:border-slate-700/70">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-bold text-slate-800 dark:text-slate-100">
                {resolvedTheme === 'dark' ? (
                  <Moon className="w-4 h-4 text-teal-400" />
                ) : (
                  <Sun className="w-4 h-4 text-amber-500" />
                )}
                <span>{t('settings.themeTitle')}</span>
              </div>
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                {themeMode === 'system'
                  ? isEn
                    ? `System (${resolvedTheme === 'dark' ? 'Dark' : 'Light'})`
                    : `Đang theo máy (${resolvedTheme === 'dark' ? 'Tối' : 'Sáng'})`
                  : themeMode === 'dark'
                    ? t('settings.themeResolvedDark')
                    : t('settings.themeResolvedLight')}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-100 dark:bg-slate-800/90 rounded-xl border border-slate-200/80 dark:border-slate-700/70">
              {(
                [
                  { id: 'light', label: t('common.themeLight'), Icon: Sun },
                  { id: 'dark', label: t('common.themeDark'), Icon: Moon },
                  { id: 'system', label: t('common.themeSystem'), Icon: Monitor },
                ] as Array<{ id: ThemeMode; label: string; Icon: React.ComponentType<{ className?: string }> }>
              ).map(({ id, label, Icon }) => {
                const active = themeMode === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setThemeMode(id)}
                    aria-pressed={active}
                    className={`min-h-[38px] px-2.5 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-white dark:bg-[#131c2e] text-teal-800 dark:text-teal-300 shadow-2xs ring-1 ring-slate-200/80 dark:ring-slate-600/70'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* SECTION 1: KANJI STROKE COLOR & SPEED */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 font-bold text-slate-800 dark:text-slate-100">
              <Palette className="w-4 h-4 text-teal-600 dark:text-teal-400" />
              <span>
                {isEn
                  ? '1. Kanji stroke colors & animation speed'
                  : '1. Màu sắc & Tốc độ hoạt ảnh nét vẽ Kanji'}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => handleSelectColorMode('multi')}
                className={`p-3 rounded-2xl border text-left flex flex-col gap-2 transition-all cursor-pointer ${
                  colorMode === 'multi'
                    ? 'bg-teal-50/90 dark:bg-teal-950/60 border-teal-500 ring-2 ring-teal-500/20 font-bold text-teal-950 dark:text-teal-100 shadow-2xs'
                    : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700/80 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-xs sm:text-sm">
                    {isEn ? 'Multi-color strokes' : 'Đa màu nét (Mazii)'}
                  </span>
                  {colorMode === 'multi' && <Check className="w-4 h-4 text-teal-600" />}
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 font-normal leading-relaxed">
                  {isEn
                    ? 'Each stroke has a distinct color to follow stroke order easily'
                    : 'Mỗi nét có một màu sinh động riêng biệt để dễ phân biệt thứ tự'}
                </p>
                <div className="flex items-center gap-1 mt-1">
                  {MAZII_STROKE_COLORS.slice(0, 8).map((c) => (
                    <span
                      key={c}
                      className="w-3 h-3 rounded-full shadow-2xs"
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleSelectColorMode('single')}
                className={`p-3 rounded-2xl border text-left flex flex-col gap-2 transition-all cursor-pointer ${
                  colorMode === 'single'
                    ? 'bg-teal-50/90 dark:bg-teal-950/60 border-teal-500 ring-2 ring-teal-500/20 font-bold text-teal-950 dark:text-teal-100 shadow-2xs'
                    : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700/80 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-xs sm:text-sm">
                    {isEn ? 'Single solid color' : 'Đơn màu đồng nhất'}
                  </span>
                  {colorMode === 'single' && <Check className="w-4 h-4 text-teal-600" />}
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 font-normal leading-relaxed">
                  {isEn
                    ? 'Use one consistent color for every stroke'
                    : 'Tất cả các nét sử dụng 1 màu chủ đạo tùy chọn'}
                </p>
                <div className="flex items-center gap-1.5 mt-1">
                  <span
                    className="w-3.5 h-3.5 rounded-full border border-slate-300 dark:border-slate-600"
                    style={{ backgroundColor: singleColor }}
                  />
                  <span className="text-[11px] text-slate-600 dark:text-slate-300 font-semibold">{singleColor}</span>
                </div>
              </button>
            </div>

            {/* Single color swatches selector */}
            {colorMode === 'single' && (
              <div className="p-3 bg-slate-50 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700/80 rounded-2xl space-y-2">
                <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                  {isEn ? 'Pick primary stroke color:' : 'Chọn màu đơn chủ đạo:'}
                </span>
                <div className="flex items-center gap-2 flex-wrap">
                  {[
                    { color: '#dc2626', label: isEn ? 'Vermilion red' : 'Đỏ chu sa truyền thống' },
                    { color: '#0f766e', label: isEn ? 'Teal jade' : 'Xanh ngọc bích' },
                    { color: '#2563eb', label: isEn ? 'Ocean blue' : 'Xanh dương đại dương' },
                    { color: '#16a34a', label: isEn ? 'Calligraphy green' : 'Xanh lá thư pháp' },
                    { color: '#9333ea', label: isEn ? 'Deep violet' : 'Tím đậm' },
                    { color: '#0f172a', label: isEn ? 'Sumi ink black' : 'Đen mực tàu' },
                  ].map(({ color, label }) => (
                    <button
                      key={color}
                      type="button"
                      onClick={() => handleSelectSingleColor(color)}
                      style={{ backgroundColor: color }}
                      className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full border-2 transition-all cursor-pointer ${
                        singleColor === color
                          ? 'scale-110 border-white ring-2 ring-teal-600 shadow-xs'
                          : 'border-transparent opacity-85 hover:opacity-100'
                      }`}
                      title={label}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Default Stroke Animation Speed */}
            <div className="p-3.5 bg-slate-50 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700/80 rounded-2xl space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="font-bold text-xs sm:text-sm text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                    <Gauge className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
                    <span>{isEn ? 'Default stroke speed' : 'Tốc độ nét vẽ mặc định'}</span>
                  </span>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 block mt-0.5">
                    {isEn
                      ? 'Applies immediately to all open and newly opened stroke animations'
                      : 'Áp dụng ngay cho mọi khung hoạt ảnh nét đang mở và khi mở chữ mới'}
                  </span>
                </div>
                <span className="text-xs font-mono font-bold text-teal-800 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800/70 px-2 py-0.5 rounded-lg shrink-0 tabular-nums">
                  {defaultStrokeSpeed}x
                </span>
              </div>

              <div className="grid grid-cols-5 gap-1.5">
                {STROKE_SPEED_OPTIONS.map((spd) => {
                  const isActive = defaultStrokeSpeed === spd;
                  const subLabel =
                    spd === 0.5
                      ? isEn
                        ? 'Slow'
                        : 'Chậm rõ'
                      : spd === 1.0
                        ? isEn
                          ? 'Normal'
                          : 'Chuẩn'
                        : spd === 2.0
                          ? isEn
                            ? 'Fast'
                            : 'Nhanh'
                          : '';
                  return (
                    <button
                      key={spd}
                      type="button"
                      onClick={() => handleSelectDefaultStrokeSpeed(spd)}
                      className={`py-2 px-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer text-center border flex flex-col items-center justify-center ${
                        isActive
                          ? 'bg-teal-700 text-white border-teal-700 shadow-2xs'
                          : 'bg-white dark:bg-[#131c2e] text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700/80 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      <span className="font-mono tabular-nums">{spd}x</span>
                      {subLabel && (
                        <span
                          className={`text-[9px] font-medium leading-tight mt-0.5 ${
                            isActive ? 'text-teal-100' : 'text-slate-400'
                          }`}
                        >
                          {subLabel}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* SECTION 2: DISPLAY OPTIONS */}
          <div className="space-y-3 pt-3 border-t border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-2 font-bold text-slate-800 dark:text-slate-100">
              <BookOpen className="w-4 h-4 text-teal-600" />
              <span>
                {isEn
                  ? '2. Display options & input font size'
                  : '2. Tùy chọn hiển thị & Cỡ chữ ô nhập'}
              </span>
            </div>

            {/* Font size selector for input & romaji text */}
            <div className="p-3 bg-slate-50 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700/80 rounded-2xl space-y-2">
              <div>
                <span className="font-bold text-xs sm:text-sm text-slate-800 dark:text-slate-100 block">
                  {isEn
                    ? 'Input & Romaji font size'
                    : 'Kích cỡ chữ ô nhập liệu & phiên âm Romaji'}
                </span>
                <span className="text-[11px] text-slate-500 dark:text-slate-400 block mt-0.5">
                  {isEn
                    ? 'Adjust Japanese text and Romaji line size'
                    : 'Tùy chỉnh cỡ chữ văn bản tiếng Nhật & dòng phiên âm Romaji'}
                </span>
              </div>

              <div className="grid grid-cols-4 gap-1.5 pt-1">
                {[
                  { id: 'sm', label: isEn ? '12px (S)' : '12px (Nhỏ)' },
                  { id: 'md', label: isEn ? '14px (M)' : '14px (Vừa)' },
                  { id: 'lg', label: isEn ? '16px (L)' : '16px (Lớn)' },
                  { id: 'xl', label: isEn ? '18px (XL)' : '18px (Rất lớn)' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleSelectFontSize(opt.id)}
                    className={`py-1.5 px-2 rounded-xl text-xs font-bold transition-all cursor-pointer text-center border ${
                      fontSize === opt.id
                        ? 'bg-teal-700 text-white border-teal-700 shadow-2xs'
                        : 'bg-white dark:bg-[#131c2e] text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700/80 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="p-3 bg-slate-50 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700/80 rounded-2xl flex items-center justify-between gap-3">
              <div>
                <span className="font-bold text-xs sm:text-sm text-slate-800 dark:text-slate-100 block">
                  {isEn
                    ? 'Show Hiragana (Furigana) above kanji'
                    : 'Hiện Hiragana (Furigana) trên đầu chữ Kanji'}
                </span>
                <span className="text-[11px] text-slate-500 dark:text-slate-400 block mt-0.5">
                  {isEn
                    ? 'Display small Hiragana readings above each kanji in lists'
                    : 'Hiển thị phiên âm Hiragana nhỏ trên đầu mỗi chữ Hán trong danh sách tra cứu'}
                </span>
              </div>

              <button
                type="button"
                onClick={() => handleToggleListFurigana(!showListFurigana)}
                className={`px-3 py-1.5 rounded-xl font-bold transition-all cursor-pointer shadow-2xs active:scale-95 text-xs shrink-0 ${
                  showListFurigana
                    ? 'bg-teal-700 text-white shadow-xs'
                    : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-300'
                }`}
              >
                {showListFurigana ? (isEn ? '✓ ON' : '✓ BẬT') : isEn ? '○ OFF' : '○ TẮT'}
              </button>
            </div>
          </div>

          {/* SECTION 3: RECENT HISTORY & CONFIGURABLE MEMORY LIMIT */}
          <div className="space-y-3 pt-3 border-t border-slate-100 dark:border-slate-800">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                <History className="w-4 h-4 text-teal-600" />
                <span>
                  {isEn ? '3. Kanji search history limit' : '3. Bộ nhớ Lịch sử tra cứu Kanji'}
                </span>
              </span>
              <span className="text-xs font-semibold text-teal-800 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800/70 px-2.5 py-0.5 rounded-full tabular-nums">
                {historyLimit === null
                  ? isEn
                    ? `Saved ${historyCount} / Unlimited`
                    : `Đang lưu ${historyCount} / Không giới hạn`
                  : isEn
                  ? `Saved ${historyCount} / ${historyLimit}`
                  : `Đang lưu ${historyCount} / ${historyLimit} từ`}
              </span>
            </div>

            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              {isEn
                ? 'Choose how many recent kanji are stored in your browser for quick reopen.'
                : 'Chọn số lượng chữ Kanji tối đa muốn lưu tự động vào lịch sử trình duyệt để mở lại tức thì.'}
            </p>

            {/* Quick Presets */}
            <div className="flex flex-wrap items-center gap-1.5">
              {HISTORY_PRESETS.map((preset) => {
                const isActive =
                  pendingLimit !== null
                    ? pendingLimit === preset.value
                    : historyLimit === preset.value;
                const displayLabel = isEn
                  ? preset.value === null
                    ? 'Unlimited'
                    : `${preset.value} items`
                  : preset.label;
                return (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => applyRequestedHistoryLimit(preset.value)}
                    className={`px-2.5 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer tabular-nums ${
                      isActive
                        ? 'bg-teal-700 text-white border-teal-700 shadow-2xs'
                        : 'bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700/80 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    {displayLabel}
                  </button>
                );
              })}
            </div>

            {/* Custom numeric input */}
            <form onSubmit={handleApplyCustomLimit} className="flex items-center gap-2">
              <label className="text-xs text-slate-600 dark:text-slate-300 font-medium shrink-0" htmlFor="custom-history-limit">
                {isEn ? 'Or enter limit:' : 'Hoặc nhập số lượng:'}
              </label>
              <input
                id="custom-history-limit"
                type="number"
                min={5}
                max={5000}
                value={customLimitInput}
                onChange={(e) => {
                  setCustomLimitInput(e.target.value);
                  setHistoryLimitError(null);
                }}
                placeholder={isEn ? 'e.g. 25' : 'VD: 25'}
                className="w-24 px-2.5 py-1.5 text-xs font-bold tabular-nums bg-slate-50 dark:bg-slate-900 focus:bg-white dark:focus:bg-slate-900 border border-slate-200 dark:border-slate-700/80 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-700"
              />
              <button
                type="submit"
                className="px-3 py-1.5 text-xs font-bold text-teal-800 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/50 border border-teal-200 dark:border-teal-800/70 rounded-xl transition-colors cursor-pointer"
              >
                {isEn ? 'Apply' : 'Áp dụng'}
              </button>
            </form>

            {historyLimitError && (
              <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{historyLimitError}</p>
            )}

            {historyFeedback && (
              <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800/70 text-xs font-medium text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5 shrink-0" />
                <span>{historyFeedback}</span>
              </div>
            )}

            {/* Confirmation Card when lowering limit below current saved items */}
            {pendingLimit !== null && excessCount > 0 && (
              <div className="p-3.5 rounded-2xl bg-amber-50/90 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700/80 space-y-3 animate-in fade-in duration-150">
                <div className="flex items-start gap-2.5">
                  <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                  <div className="space-y-1 text-xs">
                    <p className="font-bold text-amber-950 dark:text-amber-100">
                      {isEn
                        ? `History has ${historyItems.length} kanji, exceeding the new limit of ${pendingLimit}`
                        : `Lịch sử hiện có ${historyItems.length} chữ, vượt mức mới ${pendingLimit} chữ`}
                    </p>
                    <p className="text-amber-800 dark:text-amber-300 leading-relaxed">
                      {isEn ? (
                        <>
                          Remove at least <strong className="tabular-nums">{excessCount}</strong> kanji
                          to shrink history. How would you like to proceed?
                        </>
                      ) : (
                        <>
                          Cần xóa tối thiểu <strong className="tabular-nums">{excessCount}</strong> chữ
                          để thu gọn bộ nhớ. Bạn muốn xử lý theo cách nào?
                        </>
                      )}
                    </p>
                  </div>
                </div>

                {!isSelectingToDelete ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleTrimOldestConfirm}
                      className="px-3 py-2 text-xs font-bold text-white bg-amber-700 hover:bg-amber-800 rounded-xl transition-colors cursor-pointer"
                    >
                      {isEn ? `Remove ${excessCount} oldest` : `Xóa ${excessCount} từ cũ nhất`}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsSelectingToDelete(true);
                        setSelectedCharsToDelete([]);
                      }}
                      className="px-3 py-2 text-xs font-bold text-slate-800 dark:text-slate-100 bg-white dark:bg-[#131c2e] hover:bg-slate-50 dark:hover:bg-slate-800/70 border border-slate-300 dark:border-slate-600 rounded-xl transition-colors cursor-pointer"
                    >
                      {isEn ? 'Choose items to remove' : 'Chọn từ để xóa'}
                    </button>
                    <button
                      type="button"
                      onClick={handleCancelPendingLimit}
                      className="px-3 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white rounded-xl cursor-pointer ml-auto"
                    >
                      {isEn ? 'Cancel' : 'Hủy'}
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2.5 pt-2 border-t border-amber-200/80 dark:border-amber-800/70">
                    <div className="flex items-center justify-between gap-2 flex-wrap text-[11px]">
                      <span className="font-semibold text-amber-950 dark:text-amber-100 tabular-nums">
                        {isEn ? 'Selected ' : 'Đã chọn '}
                        <strong
                          className={
                            selectedCharsToDelete.length >= excessCount
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : 'text-rose-700 dark:text-rose-400'
                          }
                        >
                          {selectedCharsToDelete.length}
                        </strong>{' '}
                        {isEn ? `/ need at least ${excessCount}` : `/ cần tối thiểu ${excessCount} chữ`}
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={handleQuickSelectOldest}
                          className="font-semibold text-teal-800 dark:text-teal-300 hover:underline cursor-pointer"
                        >
                          {isEn
                            ? `Select ${excessCount} oldest`
                            : `Chọn nhanh ${excessCount} chữ cũ nhất`}
                        </button>
                        {selectedCharsToDelete.length > 0 && (
                          <button
                            type="button"
                            onClick={() => setSelectedCharsToDelete([])}
                            className="font-semibold text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-100 cursor-pointer"
                          >
                            {isEn ? 'Clear' : 'Bỏ chọn'}
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="max-h-44 overflow-y-auto grid grid-cols-2 sm:grid-cols-3 gap-1.5 pr-1">
                      {historyItems.map((hItem, idx) => {
                        const checked = selectedCharsToDelete.includes(hItem.kanji);
                        const isOverLimit = idx >= pendingLimit;
                        return (
                          <button
                            key={hItem.kanji}
                            type="button"
                            onClick={() => toggleSelectCharToDelete(hItem.kanji)}
                            className={`p-2 rounded-xl border text-left flex items-center gap-2 transition-colors cursor-pointer ${
                              checked
                                ? 'bg-rose-50 dark:bg-rose-950/45 border-rose-400 text-rose-900 dark:text-rose-200'
                                : 'bg-white dark:bg-[#131c2e] border-slate-200 dark:border-slate-700/80 hover:border-slate-300 dark:hover:border-slate-600 text-slate-800 dark:text-slate-100'
                            }`}
                          >
                            <span
                              className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                                checked
                                  ? 'bg-rose-600 border-rose-600 text-white'
                                  : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-[#131c2e]'
                              }`}
                            >
                              {checked && <Check className="w-3 h-3" />}
                            </span>
                            <span className="font-kanji font-bold text-base leading-none shrink-0">
                              {hItem.kanji}
                            </span>
                            <div className="min-w-0 flex-1">
                              <div className="text-[10px] font-semibold truncate">
                                {isEn ? `#${idx + 1}` : hItem.detail?.hanViet || `#${idx + 1}`}
                              </div>
                              {isOverLimit && (
                                <div className="text-[9px] text-amber-700 font-semibold">
                                  {isEn ? 'Old' : 'Cũ'}
                                </div>
                              )}
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex items-center justify-end gap-2 pt-1">
                      <button
                        type="button"
                        onClick={handleCancelPendingLimit}
                        className="px-3 py-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-[#131c2e] rounded-xl cursor-pointer"
                      >
                        {isEn ? 'Cancel' : 'Hủy'}
                      </button>
                      <button
                        type="button"
                        disabled={selectedCharsToDelete.length < excessCount}
                        onClick={handleConfirmSelectedDeletes}
                        className="px-3.5 py-1.5 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 disabled:bg-slate-300 disabled:cursor-not-allowed rounded-xl transition-colors cursor-pointer"
                      >
                        {isEn
                          ? `Delete ${selectedCharsToDelete.length} & Save`
                          : `Xóa ${selectedCharsToDelete.length} chữ & Lưu`}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {historyCount > 0 && (
              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => {
                    onClearHistory();
                    setPendingLimit(null);
                    setIsSelectingToDelete(false);
                    setSelectedCharsToDelete([]);
                    if (showToast) {
                      showToast(
                        isEn ? 'Cleared all search history' : 'Đã xóa toàn bộ lịch sử tra cứu',
                        'info'
                      );
                    }
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-rose-700 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/45 hover:bg-rose-100 border border-rose-200 dark:border-rose-800/70 rounded-xl transition-all cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>
                    {isEn
                      ? `Clear all history (${historyCount})`
                      : `Xóa toàn bộ lịch sử (${historyCount} từ)`}
                  </span>
                </button>
              </div>
            )}
          </div>

          {/* SECTION 4: STREAK REMINDERS & WEB PUSH */}
          <div className="space-y-3 pt-3 border-t border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-2 font-bold text-slate-800 dark:text-slate-100">
              <Flame className="w-4 h-4 text-amber-600" />
              <span>
                {isEn ? '4. Streak reminders & Web Push' : '4. Nhắc học giữ Streak & Web Push'}
              </span>
            </div>

            <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-900 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <div className="font-semibold text-slate-800 dark:text-slate-100 text-xs sm:text-sm">
                    {isEn
                      ? 'Evening reminder to keep your streak'
                      : 'Nhắc học mỗi tối khi chưa giữ Streak'}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    {isEn
                      ? 'Shows a subtle in-app banner from 18:00 and browser notifications at your chosen time.'
                      : 'Hiển thị banner nhẹ trong ứng dụng từ 18:00 và thông báo trình duyệt theo giờ bạn chọn.'}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void handleToggleReminder(!reminderEnabled)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer shrink-0 ${
                    reminderEnabled
                      ? 'bg-teal-700 border-teal-700 text-white'
                      : 'bg-white dark:bg-[#131c2e] border-slate-300 dark:border-slate-600 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {reminderEnabled
                    ? isEn
                      ? 'ON'
                      : 'Đang BẬT'
                    : isEn
                    ? 'OFF'
                    : 'Đang TẮT'}
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200/70 dark:border-slate-700/80">
                <label
                  htmlFor="lk-reminder-hour-select"
                  className="text-xs font-semibold text-slate-700 dark:text-slate-200"
                >
                  {isEn ? 'Reminder hour (GMT+7)' : 'Khung giờ nhắc (Giờ Việt Nam)'}
                </label>
                <select
                  id="lk-reminder-hour-select"
                  value={reminderHourVn}
                  disabled={!reminderEnabled}
                  onChange={(e) => void handleChangeReminderHour(Number(e.target.value))}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#131c2e] text-xs font-semibold text-slate-800 dark:text-slate-100 disabled:opacity-50"
                >
                  {[17, 18, 19, 20, 21, 22, 23].map((h) => (
                    <option key={h} value={h}>
                      {String(h).padStart(2, '0')}:00{' '}
                      {h === 20 ? (isEn ? '(Default)' : '(Mặc định)') : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200/70 dark:border-slate-700/80">
                <div className="space-y-0.5">
                  <div className="text-xs font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                    {isPushSubscribed ? (
                      <Bell className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
                    ) : (
                      <BellOff className="w-3.5 h-3.5 text-slate-400" />
                    )}
                    <span>
                      {isEn ? 'Browser / PWA Push Notifications' : 'Thông báo đẩy trình duyệt / PWA'}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    {!pushSupported
                      ? isEn
                        ? 'Your browser does not support Web Push.'
                        : 'Trình duyệt hiện tại chưa hỗ trợ Web Push.'
                      : pushPermission === 'denied'
                      ? isEn
                        ? 'Notification permission is blocked in browser settings.'
                        : 'Bạn đang chặn quyền thông báo trong cài đặt trình duyệt.'
                      : isPushSubscribed
                      ? isEn
                        ? 'This device is subscribed to push reminders.'
                        : 'Thiết bị này đã đăng ký nhận thông báo đẩy.'
                      : pushServerConfigured
                      ? isEn
                        ? 'Enable to receive reminders even when the tab is closed.'
                        : 'Bật để nhận nhắc nhở ngay cả khi không mở tab.'
                      : isEn
                      ? 'Using in-app study reminders & local alerts.'
                      : 'Đang dùng nhắc học trong ứng dụng & thông báo nội bộ.'}
                  </div>
                </div>

                {pushSupported && pushPermission !== 'denied' && pushServerConfigured && (
                  <button
                    type="button"
                    disabled={isPushBusy}
                    onClick={() => {
                      if (isPushSubscribed) {
                        void disableWebPush();
                      } else {
                        void enableWebPush();
                      }
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer disabled:opacity-50 ${
                      isPushSubscribed
                        ? 'bg-white dark:bg-[#131c2e] border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                        : 'bg-teal-50 dark:bg-teal-950/60 border-teal-300 dark:border-teal-700/80 text-teal-800 dark:text-teal-300 hover:bg-teal-100 dark:hover:bg-teal-900/50'
                    }`}
                  >
                    {isPushBusy
                      ? isEn
                        ? 'Processing...'
                        : 'Đang xử lý...'
                      : isPushSubscribed
                      ? isEn
                        ? 'Disable Web Push'
                        : 'Tắt Web Push'
                      : isEn
                      ? 'Enable Web Push'
                      : 'Bật Web Push'}
                  </button>
                )}
              </div>

              {needsIosHomeScreenInstall && (
                <div className="p-2.5 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 text-[11px] text-amber-900 dark:text-amber-200 flex items-start gap-2">
                  <Smartphone className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                  <span>
                    {isEn ? (
                      <>
                        On iPhone/iPad, tap <strong>Share</strong> then choose{' '}
                        <strong>Add to Home Screen</strong> to enable push notifications.
                      </>
                    ) : (
                      <>
                        Trên iPhone/iPad, hãy nhấn nút <strong>Chia sẻ</strong> rồi chọn{' '}
                        <strong>Thêm vào Màn hình chính (PWA)</strong> để kích hoạt nhận thông báo đẩy.
                      </>
                    )}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* SECTION 5: SYSTEM INFO & RESET */}
          <div className="space-y-2.5 pt-3 border-t border-slate-100 dark:border-slate-800">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-teal-600" />
                <span>{isEn ? '5. Data & Reset' : '5. Dữ liệu & Khôi phục'}</span>
              </span>

              <button
                type="button"
                onClick={handleResetDefaults}
                className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-100 transition-colors px-2 py-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                title={
                  isEn
                    ? 'Restore all settings to defaults'
                    : 'Khôi phục lại toàn bộ cài đặt về mặc định'
                }
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{isEn ? 'Reset defaults' : 'Đặt lại mặc định'}</span>
              </button>
            </div>
            <p className="text-xs text-slate-400">
              {isEn
                ? 'Display preferences are stored on this device; streak reminder settings sync to the cloud when signed in.'
                : 'Cài đặt hiển thị được lưu trên thiết bị; cấu hình nhắc giữ Streak sẽ được đồng bộ Cloud khi bạn đăng nhập.'}
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="shrink-0 px-4 sm:px-6 py-3 sm:py-3.5 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 flex items-center justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 bg-teal-700 hover:bg-teal-800 text-white rounded-xl text-xs font-bold cursor-pointer transition-colors shadow-2xs"
          >
            {isEn ? 'Done' : 'Hoàn tất'}
          </button>
        </div>
      </div>
    </div>
  );
};
