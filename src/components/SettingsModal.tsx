import React, { useState, useEffect } from 'react';
import { Trans, useTranslation } from 'react-i18next';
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
  Type,
  ArrowUpRight,
  ChevronDown,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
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
import {
  UI_FONT_OPTIONS,
  JP_FONT_OPTIONS,
  DEFAULT_UI_FONT_ID,
  DEFAULT_JP_FONT_ID,
  SavedFontLabConfig,
  readSavedFontLabConfig,
  applyGlobalFontLabConfig,
  resetGlobalFontLabConfig,
  ensureFontLabFontsLoaded,
  getUiFontById,
  getJpFontById,
  isDefaultFontConfig,
  FONT_CONFIG_UPDATED_EVENT,
} from '../utils/fontLab';
import {
  DEFAULT_UI_SCALE,
  UI_SCALE_OPTIONS,
  UI_SCALE_UPDATED_EVENT,
  UiScaleId,
  applyUiScale,
  readSavedUiScale,
  resetUiScale,
} from '../utils/uiScale';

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

const HISTORY_PRESETS: Array<number | null> = [25, 50, 100, 200, null];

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
  const { locale, isEn, setLocale, toLocalePath } = useLocale();
  const navigate = useNavigate();
  const { t } = useTranslation(['settings', 'common']);
  const [fontConfig, setFontConfig] = useState<SavedFontLabConfig>(() =>
    readSavedFontLabConfig()
  );
  const [openFontDropdown, setOpenFontDropdown] = useState<'ui' | 'jp' | null>(null);
  const fontPickerRef = React.useRef<HTMLDivElement>(null);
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

  // 5. Global UI Text Scale (rem-based)
  const [uiScale, setUiScale] = useState<UiScaleId>(() => readSavedUiScale());

  // 6. Input & Romaji Font Size setting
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
      ensureFontLabFontsLoaded(true);
      setFontConfig(readSavedFontLabConfig());
      setOpenFontDropdown(null);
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
    if (!openFontDropdown) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (fontPickerRef.current && !fontPickerRef.current.contains(e.target as Node)) {
        setOpenFontDropdown(null);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    return () => document.removeEventListener('mousedown', handlePointerDown);
  }, [openFontDropdown]);

  useEffect(() => {
    const handleFontSync = (e: Event) => {
      const custom = e as CustomEvent<SavedFontLabConfig>;
      if (custom.detail) setFontConfig(custom.detail);
    };
    window.addEventListener(FONT_CONFIG_UPDATED_EVENT, handleFontSync);
    return () => window.removeEventListener(FONT_CONFIG_UPDATED_EVENT, handleFontSync);
  }, []);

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
    const handleUiScaleSync = (e: Event) => {
      const next = (e as CustomEvent<UiScaleId>).detail;
      if (next) setUiScale(next);
    };
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener(UI_SCALE_UPDATED_EVENT, handleUiScaleSync);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener(UI_SCALE_UPDATED_EVENT, handleUiScaleSync);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleToggleReminder = async (val: boolean) => {
    setReminderEnabled(val);
    await setStreakReminderSettings(val, reminderHourVn);
    showToast?.(val ? t('toastReminderOn') : t('toastReminderOff'), 'info');
  };

  const handleChangeReminderHour = async (hour: number) => {
    setReminderHourVn(hour);
    await setStreakReminderSettings(reminderEnabled, hour);
    showToast?.(
      t('toastReminderHour', { hour: String(hour).padStart(2, '0') }),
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
          t('toastColorMode', {
            mode: mode === 'multi' ? t('multiTitle') : t('singleTitle'),
          }),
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
      if (showToast) showToast(t('toastSingleColor'), 'info');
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
        showToast(t('toastSpeed', { speed }), 'info');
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
          t('toastFurigana', {
            state: val ? t('toastFuriganaOn') : t('toastFuriganaOff'),
          }),
          'info'
        );
      }
    } catch {}
  };

  const handleUpdateFontConfig = (next: SavedFontLabConfig, notify = true) => {
    setFontConfig(next);
    applyGlobalFontLabConfig(next, true);
    if (notify && showToast) {
      showToast(t('toastFontUpdated'), 'info');
    }
  };

  const getUiScaleLabel = (id: UiScaleId) => {
    if (id === 'sm') return t('uiScaleSm');
    if (id === 'lg') return t('uiScaleLg');
    if (id === 'xl') return t('uiScaleXl');
    return t('uiScaleMd');
  };

  const handleSelectUiScale = (scale: UiScaleId) => {
    setUiScale(scale);
    applyUiScale(scale, true);
    if (showToast) {
      showToast(t('toastUiScale', { label: getUiScaleLabel(scale) }), 'info');
    }
  };

  const handleSelectFontSize = (size: string) => {
    setFontSize(size);
    try {
      localStorage.setItem('kanji_setting_input_font_size', size);
      window.dispatchEvent(new Event('storage'));
      if (showToast) {
        const px = size === 'sm' ? '12px' : size === 'lg' ? '16px' : size === 'xl' ? '18px' : '14px';
        showToast(t('toastFontSize', { px }), 'info');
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
      setHistoryFeedback(t('historySetUnlimited'));
      return;
    }

    if (Number.isNaN(nextLimit) || nextLimit < 5) {
      setHistoryLimitError(t('historyMinError'));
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
    setHistoryFeedback(t('historySavedMax', { limit: safeLimit }));
  };

  const handleApplyCustomLimit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseInt(customLimitInput.trim(), 10);
    if (Number.isNaN(parsed)) {
      setHistoryLimitError(t('historyInvalidNumber'));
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
      t('historyTrimmed', { excess: excessCount, limit: pendingLimit })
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
      t('historyRemovedSelected', { removed: removedCount, limit: pendingLimit })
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
      setUiScale(DEFAULT_UI_SCALE);
      resetUiScale();
      setFontSize('md');
      setFontConfig(resetGlobalFontLabConfig());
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
        showToast(t('toastResetDone'), 'success');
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
                {t('title')}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t('subtitle')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-700 rounded-xl transition-colors cursor-pointer"
            aria-label={t('common:close')}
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
                <span>{t('languageTitle')}</span>
              </div>
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {t('brandBadge')}
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              {t('languageDesc')}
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
                <span>{t('themeTitle')}</span>
              </div>
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {themeMode === 'system'
                  ? t('themeSystemResolved', {
                      theme:
                        resolvedTheme === 'dark'
                          ? t('common:themeDark')
                          : t('common:themeLight'),
                    })
                  : themeMode === 'dark'
                    ? t('themeResolvedDark')
                    : t('themeResolvedLight')}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-100 dark:bg-slate-800/90 rounded-xl border border-slate-200/80 dark:border-slate-700/70">
              {(
                [
                  { id: 'light', label: t('common:themeLight'), Icon: Sun },
                  { id: 'dark', label: t('common:themeDark'), Icon: Moon },
                  { id: 'system', label: t('common:themeSystem'), Icon: Monitor },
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

          {/* TYPOGRAPHY: USER-SELECTABLE UI & KANJI FONTS */}
          <div className="space-y-3 pb-4 border-b border-slate-100 dark:border-slate-700/70">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-bold text-slate-800 dark:text-slate-100">
                <Type className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                <span>{t('fontTitle')}</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  navigate(toLocalePath('/fonts'));
                }}
                className="text-xs font-bold text-teal-700 dark:text-teal-400 hover:text-teal-800 dark:hover:text-teal-300 inline-flex items-center gap-0.5 cursor-pointer whitespace-nowrap"
              >
                <span>{t('fontCompareBtn')}</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              {t('fontDesc')}
            </p>

            {/* Quick Curated Preset Chips */}
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  {
                    id: 'default',
                    label: t('fontPresetDefault'),
                    uiId: DEFAULT_UI_FONT_ID,
                    jpId: DEFAULT_JP_FONT_ID,
                    syncFallback: false,
                  },
                  {
                    id: 'sharp',
                    label: t('fontPresetSharp'),
                    uiId: 'be-vietnam-pro',
                    jpId: 'ibm-plex-jp',
                    syncFallback: true,
                  },
                  {
                    id: 'klee',
                    label: t('fontPresetHandwriting'),
                    uiId: 'be-vietnam-pro',
                    jpId: 'klee-one',
                    syncFallback: true,
                  },
                  {
                    id: 'relaxed',
                    label: t('fontPresetRelaxed'),
                    uiId: 'lexend',
                    jpId: 'm-plus-1p',
                    syncFallback: true,
                  },
                  {
                    id: 'classic',
                    label: t('fontPresetClassic'),
                    uiId: 'inter',
                    jpId: 'shippori-mincho',
                    syncFallback: true,
                  },
                ] as const
              ).map((preset) => {
                const active =
                  fontConfig.uiId === preset.uiId &&
                  fontConfig.jpId === preset.jpId &&
                  fontConfig.syncFallback === preset.syncFallback;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() =>
                      handleUpdateFontConfig({
                        uiId: preset.uiId,
                        jpId: preset.jpId,
                        syncFallback: preset.syncFallback,
                      })
                    }
                    className={`lk-preview-pair-${preset.uiId}--${preset.jpId} px-2.5 py-1.5 min-h-[34px] rounded-lg text-xs font-bold border transition-all cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-teal-700 border-teal-700 text-white shadow-2xs'
                        : 'bg-slate-50 dark:bg-slate-800/80 border-slate-200/90 dark:border-slate-700/80 text-slate-700 dark:text-slate-200 hover:border-teal-400'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>

            {/* Visual Specimen Selectors (Demo rendered directly inside each dropdown option) */}
            <div ref={fontPickerRef} className="space-y-2.5">
              {/* UI Font Custom Select */}
              <div className="space-y-1">
                <span className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  {t('fontUiLabel')}
                </span>
                <button
                  type="button"
                  aria-expanded={openFontDropdown === 'ui'}
                  aria-haspopup="listbox"
                  onClick={() =>
                    setOpenFontDropdown((prev) => (prev === 'ui' ? null : 'ui'))
                  }
                  className={`w-full px-3 py-2 rounded-xl border text-left flex items-center justify-between gap-2 transition-all cursor-pointer ${
                    openFontDropdown === 'ui'
                      ? 'border-teal-600 dark:border-teal-500 ring-2 ring-teal-700/15 bg-white dark:bg-slate-900'
                      : 'border-slate-200 dark:border-slate-700/80 bg-slate-50 dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-600'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div
                      className={`lk-preview-ui-${fontConfig.uiId} text-xs sm:text-[13px] font-bold text-slate-900 dark:text-slate-100 truncate`}
                    >
                      {t('fontDemoUi')}
                    </div>
                    <div className="text-xs font-medium text-slate-500 dark:text-slate-400 truncate">
                      {isEn
                        ? getUiFontById(fontConfig.uiId).tagEn
                        : getUiFontById(fontConfig.uiId).tag}
                    </div>
                  </div>
                  <ChevronDown
                    className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-150 ${
                      openFontDropdown === 'ui' ? 'rotate-180 text-teal-600' : ''
                    }`}
                  />
                </button>

                {openFontDropdown === 'ui' && (
                  <div
                    role="listbox"
                    aria-label={t('fontUiLabel')}
                    className="mt-1.5 max-h-56 overflow-y-auto overscroll-contain rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#0f172a] p-1 space-y-1 shadow-lg animate-in fade-in duration-100"
                  >
                    {UI_FONT_OPTIONS.map((opt) => {
                      const selected = fontConfig.uiId === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          role="option"
                          aria-selected={selected}
                          onClick={() => {
                            handleUpdateFontConfig({
                              ...fontConfig,
                              uiId: opt.id,
                              syncFallback:
                                opt.id !== DEFAULT_UI_FONT_ID ||
                                fontConfig.jpId !== DEFAULT_JP_FONT_ID
                                  ? true
                                  : fontConfig.syncFallback,
                            });
                            setOpenFontDropdown(null);
                          }}
                          className={`lk-preview-ui-${opt.id} w-full px-3 py-2 rounded-lg text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                            selected
                              ? 'bg-teal-50 dark:bg-teal-950/60 text-teal-900 dark:text-teal-100 ring-1 ring-teal-500/40'
                              : 'hover:bg-slate-50 dark:hover:bg-slate-800/80 text-slate-800 dark:text-slate-100'
                          }`}
                        >
                          <div className="min-w-0 flex-1">
                            <div className="text-xs sm:text-[13px] font-bold truncate">
                              {t('fontDemoUi')}
                            </div>
                            <div className="text-xs font-sans font-medium text-slate-500 dark:text-slate-400 truncate">
                              {isEn ? opt.tagEn : opt.tag}
                            </div>
                          </div>
                          {selected && (
                            <Check className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Japanese & Kanji Font Custom Select */}
              <div className="space-y-1">
                <span className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  {t('fontJpLabel')}
                </span>
                <button
                  type="button"
                  aria-expanded={openFontDropdown === 'jp'}
                  aria-haspopup="listbox"
                  onClick={() =>
                    setOpenFontDropdown((prev) => (prev === 'jp' ? null : 'jp'))
                  }
                  className={`w-full px-3 py-2 rounded-xl border text-left flex items-center justify-between gap-2 transition-all cursor-pointer ${
                    openFontDropdown === 'jp'
                      ? 'border-teal-600 dark:border-teal-500 ring-2 ring-teal-700/15 bg-white dark:bg-slate-900'
                      : 'border-slate-200 dark:border-slate-700/80 bg-slate-50 dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-600'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div
                      className={`lk-preview-jp-${fontConfig.jpId} text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100 truncate leading-snug`}
                    >
                      {t('fontDemoJp')}
                    </div>
                    <div className="text-xs font-medium text-slate-500 dark:text-slate-400 truncate">
                      {isEn
                        ? getJpFontById(fontConfig.jpId).tagEn
                        : getJpFontById(fontConfig.jpId).tag}
                    </div>
                  </div>
                  <ChevronDown
                    className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-150 ${
                      openFontDropdown === 'jp' ? 'rotate-180 text-teal-600' : ''
                    }`}
                  />
                </button>

                {openFontDropdown === 'jp' && (
                  <div
                    role="listbox"
                    aria-label={t('fontJpLabel')}
                    className="mt-1.5 max-h-56 overflow-y-auto overscroll-contain rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#0f172a] p-1 space-y-1 shadow-lg animate-in fade-in duration-100"
                  >
                    {JP_FONT_OPTIONS.map((opt) => {
                      const selected = fontConfig.jpId === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          role="option"
                          aria-selected={selected}
                          onClick={() => {
                            handleUpdateFontConfig({
                              ...fontConfig,
                              jpId: opt.id,
                              syncFallback:
                                opt.id !== DEFAULT_JP_FONT_ID ||
                                fontConfig.uiId !== DEFAULT_UI_FONT_ID
                                  ? true
                                  : fontConfig.syncFallback,
                            });
                            setOpenFontDropdown(null);
                          }}
                          className={`w-full px-3 py-2 rounded-lg text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                            selected
                              ? 'bg-teal-50 dark:bg-teal-950/60 text-teal-900 dark:text-teal-100 ring-1 ring-teal-500/40'
                              : 'hover:bg-slate-50 dark:hover:bg-slate-800/80 text-slate-800 dark:text-slate-100'
                          }`}
                        >
                          <div className="min-w-0 flex-1">
                            <div
                              className={`lk-preview-jp-${opt.id} text-base font-bold truncate leading-snug`}
                            >
                              {t('fontDemoJp')}
                            </div>
                            <div className="text-xs font-medium text-slate-500 dark:text-slate-400 truncate">
                              {isEn ? opt.tagEn : opt.tag}
                            </div>
                          </div>
                          {selected && (
                            <Check className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Sync Examples Toggle */}
            <label className="flex items-center justify-between gap-2.5 px-3 py-2 rounded-xl bg-slate-50/80 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-700/70 cursor-pointer">
              <span className="text-xs font-medium text-slate-700 dark:text-slate-200">
                {t('fontSyncExamples')}
              </span>
              <input
                type="checkbox"
                checked={fontConfig.syncFallback}
                onChange={(e) =>
                  handleUpdateFontConfig(
                    { ...fontConfig, syncFallback: e.target.checked },
                    false
                  )
                }
                className="w-4 h-4 accent-teal-700 rounded cursor-pointer shrink-0"
              />
            </label>

            {/* Compact Live Mini Preview */}
            <div
              className={`${
                fontConfig.syncFallback
                  ? `lk-preview-pair-${fontConfig.uiId}--${fontConfig.jpId}`
                  : `lk-preview-ui-${fontConfig.uiId}`
              } p-3 rounded-xl border border-slate-200/90 dark:border-slate-700/80 bg-slate-50/50 dark:bg-slate-900/50 space-y-1.5`}
            >
              <div className="flex items-center justify-between gap-2 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <span>{t('fontPreviewLabel')}</span>
                {!isDefaultFontConfig(fontConfig) && (
                  <button
                    type="button"
                    onClick={() => handleUpdateFontConfig(resetGlobalFontLabConfig())}
                    className="normal-case tracking-normal text-teal-700 dark:text-teal-400 hover:underline cursor-pointer"
                  >
                    {t('fontPresetDefault')}
                  </button>
                )}
              </div>
              <div className="flex items-center gap-2.5">
                <span
                  className={`lk-preview-jp-${fontConfig.jpId} text-2xl font-bold text-slate-900 dark:text-slate-100 leading-none shrink-0`}
                >
                  修理
                </span>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">
                    {t('fontPreviewSampleVi')}
                  </div>
                  <div className="text-xs font-semibold text-teal-700 dark:text-teal-300 truncate">
                    {t('fontPreviewSampleJp')}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* SECTION 1: KANJI STROKE COLOR & SPEED */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 font-bold text-slate-800 dark:text-slate-100">
              <Palette className="w-4 h-4 text-teal-600 dark:text-teal-400" />
              <span>{t('strokeSectionTitle')}</span>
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
                    {t('multiTitle')}
                  </span>
                  {colorMode === 'multi' && <Check className="w-4 h-4 text-teal-600" />}
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 font-normal leading-relaxed">
                  {t('multiDesc')}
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
                    {t('singleTitle')}
                  </span>
                  {colorMode === 'single' && <Check className="w-4 h-4 text-teal-600" />}
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 font-normal leading-relaxed">
                  {t('singleDesc')}
                </p>
                <div className="flex items-center gap-1.5 mt-1">
                  <span
                    className="w-3.5 h-3.5 rounded-full border border-slate-300 dark:border-slate-600"
                    style={{ backgroundColor: singleColor }}
                  />
                  <span className="text-xs text-slate-600 dark:text-slate-300 font-semibold">{singleColor}</span>
                </div>
              </button>
            </div>

            {/* Single color swatches selector */}
            {colorMode === 'single' && (
              <div className="p-3 bg-slate-50 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700/80 rounded-2xl space-y-2">
                <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                  {t('pickPrimaryColor')}
                </span>
                <div className="flex items-center gap-2 flex-wrap">
                  {[
                    { color: '#dc2626', label: t('colorRed') },
                    { color: '#0f766e', label: t('colorTeal') },
                    { color: '#2563eb', label: t('colorBlue') },
                    { color: '#16a34a', label: t('colorGreen') },
                    { color: '#9333ea', label: t('colorPurple') },
                    { color: '#0f172a', label: t('colorInk') },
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
                    <span>{t('defaultSpeedTitle')}</span>
                  </span>
                  <span className="text-xs text-slate-500 dark:text-slate-400 block mt-0.5">
                    {t('defaultSpeedDesc')}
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
                      ? t('speedSlow')
                      : spd === 1.0
                        ? t('speedNormal')
                        : spd === 2.0
                          ? t('speedFast')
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
                          className={`text-xs font-medium leading-tight mt-0.5 ${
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
              <span>{t('displaySectionTitle')}</span>
            </div>

            {/* Global UI Text Scale Selector (4 tiers, rem-based) */}
            <div className="p-3.5 bg-slate-50 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700/80 rounded-2xl space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="font-bold text-sm text-slate-800 dark:text-slate-100 block">
                    {t('uiScaleTitle')}
                  </span>
                  <span className="text-xs text-slate-500 dark:text-slate-400 block mt-0.5 leading-relaxed">
                    {t('uiScaleDesc')}
                  </span>
                </div>
                {uiScale !== DEFAULT_UI_SCALE && (
                  <button
                    type="button"
                    onClick={() => handleSelectUiScale(DEFAULT_UI_SCALE)}
                    className="text-xs font-semibold text-teal-700 dark:text-teal-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {t('uiScaleDefaultBadge')}
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-0.5">
                {UI_SCALE_OPTIONS.map((opt) => {
                  const isActive = uiScale === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handleSelectUiScale(opt.id)}
                      aria-pressed={isActive}
                      className={`py-2 px-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer text-center border flex flex-col items-center justify-center gap-0.5 whitespace-nowrap ${
                        isActive
                          ? 'bg-teal-700 text-white border-teal-700 shadow-2xs'
                          : 'bg-white dark:bg-[#131c2e] text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700/80 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      <span>{getUiScaleLabel(opt.id)}</span>
                      <span
                        className={`text-xs font-medium tabular-nums ${
                          isActive ? 'text-teal-100' : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        <span className="lg:hidden">{opt.mobilePercent}</span>
                        <span className="hidden lg:inline">{opt.desktopPercent}</span>
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Compact live reading preview */}
              <div className="p-3 rounded-xl border border-slate-200/90 dark:border-slate-700/80 bg-white dark:bg-[#131c2e] space-y-1.5">
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {t('uiScalePreviewLabel')}
                </div>
                <div className="flex items-start gap-3">
                  <span className="font-kanji text-3xl font-bold text-slate-900 dark:text-slate-100 leading-none shrink-0">
                    歴
                  </span>
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="text-sm font-extrabold text-slate-900 dark:text-slate-100 truncate">
                      {t('uiScalePreviewTitle')}
                    </div>
                    <div className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                      {t('uiScalePreviewMeaning')}
                    </div>
                    <div className="text-xs font-medium text-teal-700 dark:text-teal-300">
                      {t('uiScalePreviewWord')}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Font size selector for input & romaji text */}
            <div className="p-3.5 bg-slate-50 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700/80 rounded-2xl space-y-2">
              <div>
                <span className="font-bold text-sm text-slate-800 dark:text-slate-100 block">
                  {t('fontSizeTitle')}
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-400 block mt-0.5">
                  {t('fontSizeDesc')}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 pt-1">
                {[
                  { id: 'sm', label: t('fontSm') },
                  { id: 'md', label: t('fontMd') },
                  { id: 'lg', label: t('fontLg') },
                  { id: 'xl', label: t('fontXl') },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleSelectFontSize(opt.id)}
                    className={`py-1.5 px-2 rounded-xl text-xs font-bold transition-all cursor-pointer text-center border whitespace-nowrap ${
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

            <div className="p-3.5 bg-slate-50 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700/80 rounded-2xl flex items-center justify-between gap-3">
              <div>
                <span className="font-bold text-sm text-slate-800 dark:text-slate-100 block">
                  {t('furiganaTitle')}
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-400 block mt-0.5">
                  {t('furiganaDesc')}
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
                {showListFurigana ? t('toggleOn') : t('toggleOff')}
              </button>
            </div>
          </div>

          {/* SECTION 3: RECENT HISTORY & CONFIGURABLE MEMORY LIMIT */}
          <div className="space-y-3 pt-3 border-t border-slate-100 dark:border-slate-800">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                <History className="w-4 h-4 text-teal-600" />
                <span>{t('historySectionTitle')}</span>
              </span>
              <span className="text-xs font-semibold text-teal-800 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800/70 px-2.5 py-0.5 rounded-full tabular-nums">
                {historyLimit === null
                  ? t('historySavedUnlimited', { count: historyCount })
                  : t('historySavedLimit', { count: historyCount, limit: historyLimit })}
              </span>
            </div>

            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              {t('historyDesc')}
            </p>

            {/* Quick Presets */}
            <div className="flex flex-wrap items-center gap-1.5">
              {HISTORY_PRESETS.map((presetValue) => {
                const isActive =
                  pendingLimit !== null
                    ? pendingLimit === presetValue
                    : historyLimit === presetValue;
                const displayLabel =
                  presetValue === null
                    ? t('presetUnlimited')
                    : t('presetItems', { count: presetValue });
                return (
                  <button
                    key={String(presetValue)}
                    type="button"
                    onClick={() => applyRequestedHistoryLimit(presetValue)}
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
                {t('customLimitLabel')}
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
                placeholder={t('customLimitPlaceholder')}
                className="w-24 px-2.5 py-1.5 text-xs font-bold tabular-nums bg-slate-50 dark:bg-slate-900 focus:bg-white dark:focus:bg-slate-900 border border-slate-200 dark:border-slate-700/80 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-700"
              />
              <button
                type="submit"
                className="px-3 py-1.5 text-xs font-bold text-teal-800 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/50 border border-teal-200 dark:border-teal-800/70 rounded-xl transition-colors cursor-pointer"
              >
                {t('apply')}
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
                  <AlertTriangle className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" />
                  <div className="space-y-1 text-xs">
                    <p className="font-bold text-amber-950 dark:text-amber-100">
                      {t('pendingTitle', {
                        count: historyItems.length,
                        limit: pendingLimit,
                      })}
                    </p>
                    <p className="text-amber-800 dark:text-amber-300 leading-relaxed">
                      <Trans
                        i18nKey="pendingDesc"
                        ns="settings"
                        values={{ excess: excessCount }}
                        components={{ strong: <strong className="tabular-nums" /> }}
                      />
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
                      {t('removeOldest', { count: excessCount })}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsSelectingToDelete(true);
                        setSelectedCharsToDelete([]);
                      }}
                      className="px-3 py-2 text-xs font-bold text-slate-800 dark:text-slate-100 bg-white dark:bg-[#131c2e] hover:bg-slate-50 dark:hover:bg-slate-800/70 border border-slate-300 dark:border-slate-600 rounded-xl transition-colors cursor-pointer"
                    >
                      {t('chooseToRemove')}
                    </button>
                    <button
                      type="button"
                      onClick={handleCancelPendingLimit}
                      className="px-3 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white rounded-xl cursor-pointer ml-auto"
                    >
                      {t('common:cancel')}
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2.5 pt-2 border-t border-amber-200/80 dark:border-amber-800/70">
                    <div className="flex items-center justify-between gap-2 flex-wrap text-xs">
                      <span className="font-semibold text-amber-950 dark:text-amber-100 tabular-nums">
                        {t('selectedPrefix')}
                        <strong
                          className={
                            selectedCharsToDelete.length >= excessCount
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : 'text-rose-700 dark:text-rose-400'
                          }
                        >
                          {selectedCharsToDelete.length}
                        </strong>{' '}
                        {t('needAtLeast', { count: excessCount })}
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={handleQuickSelectOldest}
                          className="font-semibold text-teal-800 dark:text-teal-300 hover:underline cursor-pointer"
                        >
                          {t('selectOldest', { count: excessCount })}
                        </button>
                        {selectedCharsToDelete.length > 0 && (
                          <button
                            type="button"
                            onClick={() => setSelectedCharsToDelete([])}
                            className="font-semibold text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-100 cursor-pointer"
                          >
                            {t('clearSelection')}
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
                              <div className="text-xs font-semibold truncate">
                                {isEn ? `#${idx + 1}` : hItem.detail?.hanViet || `#${idx + 1}`}
                              </div>
                              {isOverLimit && (
                                <div className="text-xs text-amber-700 dark:text-amber-300 font-semibold">
                                  {t('oldTag')}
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
                        {t('common:cancel')}
                      </button>
                      <button
                        type="button"
                        disabled={selectedCharsToDelete.length < excessCount}
                        onClick={handleConfirmSelectedDeletes}
                        className="px-3.5 py-1.5 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 disabled:bg-slate-300 dark:disabled:bg-slate-800 dark:disabled:text-slate-500 disabled:cursor-not-allowed rounded-xl transition-colors cursor-pointer"
                      >
                        {t('deleteAndSave', { count: selectedCharsToDelete.length })}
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
                      showToast(t('clearedAllHistory'), 'info');
                    }
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-rose-700 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/45 hover:bg-rose-100 border border-rose-200 dark:border-rose-800/70 rounded-xl transition-all cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{t('clearAllHistory', { count: historyCount })}</span>
                </button>
              </div>
            )}
          </div>

          {/* SECTION 4: STREAK REMINDERS & WEB PUSH */}
          <div className="space-y-3 pt-3 border-t border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-2 font-bold text-slate-800 dark:text-slate-100">
              <Flame className="w-4 h-4 text-amber-600" />
              <span>{t('notificationsSectionTitle')}</span>
            </div>

            <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-900 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <div className="font-semibold text-slate-800 dark:text-slate-100 text-xs sm:text-sm">
                    {t('eveningReminderTitle')}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {t('eveningReminderDesc')}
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
                  {reminderEnabled ? t('stateOn') : t('stateOff')}
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200/70 dark:border-slate-700/80">
                <label
                  htmlFor="lk-reminder-hour-select"
                  className="text-xs font-semibold text-slate-700 dark:text-slate-200"
                >
                  {t('reminderHourLabel')}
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
                      {h === 20 ? t('defaultSuffix') : ''}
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
                    <span>{t('pushTitle')}</span>
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {!pushSupported
                      ? t('pushUnsupported')
                      : pushPermission === 'denied'
                      ? t('pushDenied')
                      : isPushSubscribed
                      ? t('pushSubscribed')
                      : pushServerConfigured
                      ? t('pushReady')
                      : t('pushFallback')}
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
                      ? t('pushBusy')
                      : isPushSubscribed
                      ? t('pushDisable')
                      : t('pushEnable')}
                  </button>
                )}
              </div>

              {needsIosHomeScreenInstall && (
                <div className="p-2.5 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2">
                  <Smartphone className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" />
                  <span>
                    <Trans
                      i18nKey="iosInstallHint"
                      ns="settings"
                      components={{ strong: <strong /> }}
                    />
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
                <span>{t('resetSectionTitle')}</span>
              </span>

              <button
                type="button"
                onClick={handleResetDefaults}
                className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-100 transition-colors px-2 py-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                title={t('resetTitle')}
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{t('resetDefaults')}</span>
              </button>
            </div>
            <p className="text-xs text-slate-400">{t('storageNote')}</p>
          </div>
        </div>

        {/* Footer */}
        <div className="shrink-0 px-4 sm:px-6 py-3 sm:py-3.5 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 flex items-center justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 bg-teal-700 hover:bg-teal-800 text-white rounded-xl text-xs font-bold cursor-pointer transition-colors shadow-2xs"
          >
            {t('done')}
          </button>
        </div>
      </div>
    </div>
  );
};
