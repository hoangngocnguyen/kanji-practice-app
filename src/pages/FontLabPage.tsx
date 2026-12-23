import React, { useEffect, useState } from 'react';
import {
  Type,
  Sparkles,
  RotateCcw,
  Check,
  Columns2,
  Volume2,
  FolderPlus,
  Flame,
  Eye,
  SlidersHorizontal,
} from 'lucide-react';
import {
  UI_FONT_OPTIONS,
  JP_FONT_OPTIONS,
  FONT_PRESETS,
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

const SAMPLE_SENTENCE_VI_DEFAULT =
  'Nghĩa & Cách dùng · Tối ưu dấu tiếng Việt: ẵ, ệ, ộ, ư, ợ, ỹ — Luyện viết Kanji chuẩn thứ tự nét.';
const SAMPLE_SENTENCE_JP_DEFAULT = 'この壊れた花瓶の修理は不可能だ。';

export const FontLabPage: React.FC = () => {
  const [activeConfig, setActiveConfig] = useState<SavedFontLabConfig>(() =>
    readSavedFontLabConfig()
  );
  const [compareRightUiId, setCompareRightUiId] = useState<string>('be-vietnam-pro');
  const [compareRightJpId, setCompareRightJpId] = useState<string>('ibm-plex-jp');
  const [activeTab, setActiveTab] = useState<'presets' | 'custom' | 'compare'>('presets');
  const [customViText, setCustomViText] = useState<string>(SAMPLE_SENTENCE_VI_DEFAULT);
  const [customJpText, setCustomJpText] = useState<string>(SAMPLE_SENTENCE_JP_DEFAULT);
  const [previewSize, setPreviewSize] = useState<'sm' | 'md' | 'lg'>('md');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    ensureFontLabFontsLoaded(true);
    const handleFontSync = (e: Event) => {
      const custom = e as CustomEvent<SavedFontLabConfig>;
      if (custom.detail) setActiveConfig(custom.detail);
    };
    window.addEventListener(FONT_CONFIG_UPDATED_EVENT, handleFontSync);
    return () => window.removeEventListener(FONT_CONFIG_UPDATED_EVENT, handleFontSync);
  }, []);

  const currentUi = getUiFontById(activeConfig.uiId);
  const currentJp = getJpFontById(activeConfig.jpId);
  const isDefault = isDefaultFontConfig(activeConfig);

  const applyConfig = (next: SavedFontLabConfig) => {
    setActiveConfig(next);
    applyGlobalFontLabConfig(next, true);
  };

  const handleReset = () => {
    const def = resetGlobalFontLabConfig();
    setActiveConfig(def);
  };

  const handleCopyChoice = async () => {
    const summary = `UI: ${currentUi.name} | Nhật/Kanji: ${currentJp.name} | Đồng bộ câu ví dụ: ${
      activeConfig.syncFallback ? 'Có' : 'Không'
    }`;
    try {
      await navigator.clipboard.writeText(summary);
      setCopiedId('summary');
      window.setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  const bodySizeClass =
    previewSize === 'sm' ? 'text-xs' : previewSize === 'lg' ? 'text-base' : 'text-sm';
  const jpSentenceSizeClass =
    previewSize === 'sm' ? 'text-base' : previewSize === 'lg' ? 'text-xl' : 'text-lg';

  const renderRealisticCard = (uiId: string, jpId: string, syncFallback: boolean, label: string) => {
    const uiFont = getUiFontById(uiId);
    const jpFont = getJpFontById(jpId);
    const pairClass = syncFallback
      ? `lk-preview-pair-${uiId}--${jpId}`
      : `lk-preview-ui-${uiId}`;
    const jpClass = `lk-preview-jp-${jpId}`;

    return (
      <div
        className={`${pairClass} rounded-2xl border border-slate-200/90 dark:border-slate-700/80 bg-white dark:bg-[#131c2e] overflow-hidden shadow-xs`}
      >
        {/* Mock Mobile Header Bar */}
        <div className="px-4 py-2.5 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-emerald-600 to-teal-800 text-white flex items-center justify-center shrink-0">
              <span className={`${jpClass} font-black text-sm leading-none`}>漢</span>
            </div>
            <span className="font-black text-slate-900 dark:text-slate-100 text-sm tracking-tight truncate">
              Luyện Kanji
            </span>
            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-400 border border-teal-200 dark:border-teal-800/70 shrink-0">
              {label}
            </span>
          </div>
          <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-600 dark:text-amber-400 text-xs font-extrabold tabular-nums shrink-0">
            <Flame className="w-3.5 h-3.5" />
            <span>30</span>
          </div>
        </div>

        <div className="p-4 space-y-4">
          {/* Kanji Cards Row */}
          <div className="grid grid-cols-2 gap-2.5">
            {[
              { char: '修', hv: 'TU', level: 'N2', strokes: 10, mean: 'Tu sửa' },
              { char: '理', hv: 'LÝ', level: 'N4', strokes: 11, mean: 'Lý lẽ' },
            ].map((k) => (
              <div
                key={k.char}
                className="rounded-xl border border-slate-200/90 dark:border-slate-700/80 bg-slate-50/60 dark:bg-slate-900/40 p-3 text-center space-y-1.5"
              >
                <div className={`${jpClass} text-3xl font-bold text-slate-900 dark:text-slate-100 leading-none`}>
                  {k.char}
                </div>
                <div className="flex items-center justify-center gap-1.5 text-xs">
                  <span className="font-extrabold text-teal-700 dark:text-teal-400">{k.hv}</span>
                  <span className="text-slate-500 dark:text-slate-400 font-semibold">{k.level}</span>
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  {k.strokes} nét · {k.mean}
                </div>
                <div className="pt-0.5">
                  <span className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-teal-50 dark:bg-teal-950/60 border border-teal-200/80 dark:border-teal-800/70 text-teal-800 dark:text-teal-300 text-[11px] font-bold">
                    <FolderPlus className="w-3 h-3" />
                    <span>Lưu</span>
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* Meaning & Usage Section */}
          <div className="rounded-xl border border-slate-200/80 dark:border-slate-700/70 p-3.5 space-y-2">
            <div className="text-xs font-bold text-slate-500 dark:text-slate-400">
              Nghĩa & Cách dùng
            </div>
            <div className={`flex items-baseline gap-2 font-bold text-slate-900 dark:text-slate-100 ${bodySizeClass}`}>
              <span className="text-teal-600 dark:text-teal-400">1.</span>
              <span>Sửa chữa</span>
            </div>
            <div className={`text-slate-600 dark:text-slate-300 leading-relaxed ${bodySizeClass}`}>
              <span className="font-bold text-emerald-600 dark:text-emerald-400 mr-2">
                Danh từ · Động từ <span className={jpClass}>する</span>
              </span>
              <span>repair; mending; fixing; servicing</span>
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400 pt-1">
              Cách viết khác:{' '}
              <span className={`${jpClass} font-semibold text-slate-800 dark:text-slate-200`}>
                修理
              </span>{' '}
              (しゅり) ·{' '}
              <span className={`${jpClass} font-semibold text-slate-800 dark:text-slate-200`}>
                修理
              </span>{' '}
              (すり)
            </div>
          </div>

          {/* Example Sentence Section */}
          <div className="rounded-xl border border-slate-200/80 dark:border-slate-700/70 p-3.5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                Câu ví dụ (1)
              </span>
              <span className="inline-flex rounded-lg bg-slate-100 dark:bg-slate-800 p-0.5 text-[11px] font-bold">
                <span className="px-2 py-0.5 rounded-md bg-white dark:bg-[#131c2e] text-teal-700 dark:text-teal-300 shadow-2xs">
                  Furigana
                </span>
                <span className="px-2 py-0.5 text-slate-500 dark:text-slate-400">Romaji</span>
              </span>
            </div>
            <div className="flex items-start justify-between gap-2">
              <p className={`font-bold text-slate-900 dark:text-slate-100 leading-snug ${jpSentenceSizeClass}`}>
                {customJpText || SAMPLE_SENTENCE_JP_DEFAULT}
              </p>
              <Volume2 className="w-4 h-4 text-slate-400 shrink-0 mt-1" />
            </div>
            <p className={`text-emerald-600 dark:text-emerald-400 leading-relaxed ${bodySizeClass}`}>
              このこわれたかびんのしゅうりはふかのうだ。
            </p>
            <p className={`text-slate-600 dark:text-slate-300 leading-relaxed ${bodySizeClass}`}>
              Cái bình hoa vỡ này không thể sửa được.
            </p>
          </div>

          {/* Vietnamese Diacritic & SRS Button Stress Test */}
          <div className="rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/70 dark:border-slate-700/60 p-3 space-y-2.5">
            <p className={`text-slate-700 dark:text-slate-200 leading-relaxed ${bodySizeClass}`}>
              {customViText || SAMPLE_SENTENCE_VI_DEFAULT}
            </p>
            <div className="grid grid-cols-4 gap-1.5">
              <span className="py-1.5 rounded-lg bg-rose-500/10 text-rose-600 dark:text-rose-400 text-[11px] font-bold text-center">
                Quên
              </span>
              <span className="py-1.5 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400 text-[11px] font-bold text-center">
                Khó
              </span>
              <span className="py-1.5 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-[11px] font-bold text-center">
                Nhớ
              </span>
              <span className="py-1.5 rounded-lg bg-sky-500/10 text-sky-600 dark:text-sky-400 text-[11px] font-bold text-center">
                Dễ
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400 pt-0.5">
            <span>
              UI: <strong className="text-slate-700 dark:text-slate-200">{uiFont.name}</strong>
            </span>
            <span>
              Kanji/Nhật: <strong className="text-slate-700 dark:text-slate-200">{jpFont.name}</strong>
            </span>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="max-w-6xl mx-auto pb-12 space-y-5">
      {/* Top Sticky / Summary Control Banner */}
      <div className="rounded-2xl border border-slate-200/90 dark:border-slate-700/80 bg-white dark:bg-[#131c2e] p-4 sm:p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-teal-50 dark:bg-teal-950/70 border border-teal-200/80 dark:border-teal-800/70 flex items-center justify-center text-teal-700 dark:text-teal-300">
                <Type className="w-4 h-4" />
              </div>
              <h1 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-slate-100">
                Tùy chỉnh & So sánh Font chữ
              </h1>
              {!isDefault && (
                <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-teal-700 text-white">
                  Đang dùng font tùy chỉnh
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Chọn bộ phối sẵn, tự ghép font giao diện với font Kanji hoặc so sánh song song hai kiểu chữ. Mọi thay đổi được lưu tự động và áp dụng ngay cho toàn bộ ứng dụng.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleCopyChoice}
              className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              {copiedId === 'summary' ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-500" />
                  <span>Đã chép tên cặp font</span>
                </>
              ) : (
                <span>Chép tên cặp đang chọn</span>
              )}
            </button>

            <button
              type="button"
              onClick={handleReset}
              disabled={isDefault}
              className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-45 text-slate-700 dark:text-slate-200 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:cursor-not-allowed"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Khôi phục mặc định</span>
            </button>
          </div>
        </div>

        {/* Active Font Summary + Sync Toggle + Mode Tabs */}
        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-slate-500 dark:text-slate-400">Đang dùng toàn web:</span>
            <span className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 font-bold text-slate-800 dark:text-slate-100">
              UI: {currentUi.name}
            </span>
            <span className="text-slate-400">+</span>
            <span className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 font-bold text-slate-800 dark:text-slate-100">
              Nhật: {currentJp.name}
            </span>
            <button
              type="button"
              onClick={() =>
                applyConfig({ ...activeConfig, syncFallback: !activeConfig.syncFallback })
              }
              className={`px-2.5 py-1 rounded-lg border text-xs font-semibold cursor-pointer transition-colors ${
                activeConfig.syncFallback
                  ? 'bg-teal-50 dark:bg-teal-950/60 border-teal-200 dark:border-teal-800 text-teal-800 dark:text-teal-300'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
              }`}
              title="Bật để câu ví dụ tiếng Nhật không có class .font-kanji vẫn ăn theo font Nhật đã chọn thay vì font hệ thống"
            >
              Đồng bộ câu ví dụ Nhật: {activeConfig.syncFallback ? 'BẬT' : 'TẮT'}
            </button>
          </div>

          <div className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700/80 self-start">
            {(
              [
                { id: 'presets', label: 'Bộ gợi ý sẵn', Icon: Sparkles },
                { id: 'custom', label: 'Tự ghép UI + Nhật', Icon: SlidersHorizontal },
                { id: 'compare', label: 'So sánh song song', Icon: Columns2 },
              ] as const
            ).map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-all ${
                  activeTab === id
                    ? 'bg-white dark:bg-[#131c2e] text-teal-800 dark:text-teal-300 shadow-2xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Custom Test Inputs + Preview Size */}
      <div className="rounded-2xl border border-slate-200/90 dark:border-slate-700/80 bg-white dark:bg-[#131c2e] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-bold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5">
            <Eye className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
            <span>Chỉnh văn bản thử (áp dụng vào khung xem mẫu bên dưới)</span>
          </span>
          <div className="inline-flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-0.5 rounded-lg text-[11px] font-bold">
            {(['sm', 'md', 'lg'] as const).map((sz) => (
              <button
                key={sz}
                type="button"
                onClick={() => setPreviewSize(sz)}
                className={`px-2 py-0.5 rounded-md cursor-pointer ${
                  previewSize === sz
                    ? 'bg-white dark:bg-[#131c2e] text-teal-700 dark:text-teal-300 shadow-2xs'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {sz === 'sm' ? 'Nhỏ' : sz === 'md' ? 'Chuẩn' : 'Lớn'}
              </button>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          <input
            type="text"
            value={customViText}
            onChange={(e) => setCustomViText(e.target.value)}
            placeholder="Nhập câu tiếng Việt có dấu để test..."
            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs sm:text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-700/20 focus:border-teal-600"
          />
          <input
            type="text"
            value={customJpText}
            onChange={(e) => setCustomJpText(e.target.value)}
            placeholder="Nhập câu tiếng Nhật / Kanji để test..."
            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs sm:text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-700/20 focus:border-teal-600"
          />
        </div>
      </div>

      {/* TAB 1: CURATED PRESETS */}
      {activeTab === 'presets' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-6 space-y-2.5">
            {FONT_PRESETS.map((preset) => {
              const isSelected =
                activeConfig.uiId === preset.uiId &&
                activeConfig.jpId === preset.jpId &&
                activeConfig.syncFallback === preset.syncFallback;
              const uiObj = getUiFontById(preset.uiId);
              const jpObj = getJpFontById(preset.jpId);
              const pairClass = preset.syncFallback
                ? `lk-preview-pair-${preset.uiId}--${preset.jpId}`
                : `lk-preview-ui-${preset.uiId}`;

              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() =>
                    applyConfig({
                      uiId: preset.uiId,
                      jpId: preset.jpId,
                      syncFallback: preset.syncFallback,
                    })
                  }
                  className={`${pairClass} w-full text-left rounded-2xl border p-4 transition-all cursor-pointer space-y-2 ${
                    isSelected
                      ? 'border-teal-600 dark:border-teal-500 bg-teal-50/50 dark:bg-teal-950/30 ring-2 ring-teal-600/20'
                      : 'border-slate-200/90 dark:border-slate-700/80 bg-white dark:bg-[#131c2e] hover:border-teal-400 dark:hover:border-teal-700'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-extrabold text-sm text-slate-900 dark:text-slate-100">
                          {preset.name}
                        </span>
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-teal-700 dark:text-teal-300">
                          {preset.badge}
                        </span>
                      </div>
                      <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                        {uiObj.name} + {jpObj.name}
                      </div>
                    </div>
                    {isSelected && (
                      <span className="w-6 h-6 rounded-full bg-teal-600 text-white flex items-center justify-center shrink-0">
                        <Check className="w-3.5 h-3.5" />
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {preset.desc}
                  </p>

                  <div className="pt-1.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
                    <span className="text-xs font-semibold text-slate-800 dark:text-slate-100 truncate">
                      Nghĩa & Cách dùng · Sửa chữa
                    </span>
                    <span className={`lk-preview-jp-${preset.jpId} text-sm font-bold text-teal-700 dark:text-teal-300 shrink-0`}>
                      修理・花瓶・不可能
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Sticky Live Realistic Preview Card */}
          <div className="lg:col-span-6 lg:sticky lg:top-20 space-y-2">
            <div className="text-xs font-bold text-slate-500 dark:text-slate-400 px-1">
              Xem trước trực tiếp với bộ đang chọn ({currentUi.name} + {currentJp.name})
            </div>
            {renderRealisticCard(
              activeConfig.uiId,
              activeConfig.jpId,
              activeConfig.syncFallback,
              'Đang áp dụng'
            )}
          </div>
        </div>
      )}

      {/* TAB 2: CUSTOM MIX (PICK ANY UI FONT + ANY JP FONT) */}
      {activeTab === 'custom' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-6 space-y-4">
            {/* UI Fonts List */}
            <div className="rounded-2xl border border-slate-200/90 dark:border-slate-700/80 bg-white dark:bg-[#131c2e] p-4 space-y-2.5">
              <div className="text-xs font-extrabold text-slate-800 dark:text-slate-100 uppercase tracking-wider">
                1. Chọn Font Tiếng Việt / Anh (Giao diện)
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {UI_FONT_OPTIONS.map((font) => {
                  const selected = activeConfig.uiId === font.id;
                  return (
                    <button
                      key={font.id}
                      type="button"
                      onClick={() => applyConfig({ ...activeConfig, uiId: font.id })}
                      className={`lk-preview-ui-${font.id} text-left p-3 rounded-xl border transition-all cursor-pointer space-y-1 ${
                        selected
                          ? 'border-teal-600 dark:border-teal-500 bg-teal-50/60 dark:bg-teal-950/40 ring-1 ring-teal-600/20'
                          : 'border-slate-200 dark:border-slate-700/80 hover:border-teal-400'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="font-bold text-xs text-slate-900 dark:text-slate-100 truncate">
                          {font.name}
                        </span>
                        {selected && <Check className="w-3.5 h-3.5 text-teal-600 shrink-0" />}
                      </div>
                      <div className="text-[10px] font-semibold text-teal-700 dark:text-teal-400">
                        {font.tag}
                      </div>
                      <div className="text-xs text-slate-700 dark:text-slate-300 truncate pt-0.5">
                        Luyện Kanji · Sửa chữa · Ẵ Ệ Ộ
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* JP Fonts List */}
            <div className="rounded-2xl border border-slate-200/90 dark:border-slate-700/80 bg-white dark:bg-[#131c2e] p-4 space-y-2.5">
              <div className="text-xs font-extrabold text-slate-800 dark:text-slate-100 uppercase tracking-wider">
                2. Chọn Font Tiếng Nhật (Kanji & Câu ví dụ)
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {JP_FONT_OPTIONS.map((font) => {
                  const selected = activeConfig.jpId === font.id;
                  return (
                    <button
                      key={font.id}
                      type="button"
                      onClick={() => applyConfig({ ...activeConfig, jpId: font.id })}
                      className={`lk-preview-jp-${font.id} text-left p-3 rounded-xl border transition-all cursor-pointer space-y-1 ${
                        selected
                          ? 'border-teal-600 dark:border-teal-500 bg-teal-50/60 dark:bg-teal-950/40 ring-1 ring-teal-600/20'
                          : 'border-slate-200 dark:border-slate-700/80 hover:border-teal-400'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="font-bold text-xs text-slate-900 dark:text-slate-100 truncate">
                          {font.name}
                        </span>
                        {selected && <Check className="w-3.5 h-3.5 text-teal-600 shrink-0" />}
                      </div>
                      <div className="text-[10px] font-semibold text-teal-700 dark:text-teal-400">
                        {font.tag}
                      </div>
                      <div className="text-base font-bold text-slate-800 dark:text-slate-100 pt-0.5 truncate">
                        修理・花瓶・不可能だ
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 lg:sticky lg:top-20 space-y-2">
            <div className="text-xs font-bold text-slate-500 dark:text-slate-400 px-1">
              Xem trước cặp tự ghép ({currentUi.name} + {currentJp.name})
            </div>
            {renderRealisticCard(
              activeConfig.uiId,
              activeConfig.jpId,
              activeConfig.syncFallback,
              'Tự ghép'
            )}
          </div>
        </div>
      )}

      {/* TAB 3: SIDE-BY-SIDE COMPARISON */}
      {activeTab === 'compare' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
          {/* Left: Current Global Selection */}
          <div className="space-y-3">
            <div className="rounded-xl border border-slate-200/90 dark:border-slate-700/80 bg-white dark:bg-[#131c2e] p-3 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-extrabold text-slate-800 dark:text-slate-100">
                Mẫu A (Đang chọn)
              </span>
              <div className="flex flex-wrap gap-2">
                <select
                  aria-label="Mẫu A Font UI"
                  value={activeConfig.uiId}
                  onChange={(e) => applyConfig({ ...activeConfig, uiId: e.target.value })}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-800 dark:text-slate-100"
                >
                  {UI_FONT_OPTIONS.map((f) => (
                    <option key={f.id} value={f.id}>
                      UI: {f.name}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Mẫu A Font Nhật"
                  value={activeConfig.jpId}
                  onChange={(e) => applyConfig({ ...activeConfig, jpId: e.target.value })}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-800 dark:text-slate-100"
                >
                  {JP_FONT_OPTIONS.map((f) => (
                    <option key={f.id} value={f.id}>
                      Nhật: {f.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            {renderRealisticCard(
              activeConfig.uiId,
              activeConfig.jpId,
              activeConfig.syncFallback,
              'Mẫu A'
            )}
          </div>

          {/* Right: Competitor B */}
          <div className="space-y-3">
            <div className="rounded-xl border border-slate-200/90 dark:border-slate-700/80 bg-white dark:bg-[#131c2e] p-3 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-extrabold text-slate-800 dark:text-slate-100">
                Mẫu B (So sánh)
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label="Mẫu B Font UI"
                  value={compareRightUiId}
                  onChange={(e) => setCompareRightUiId(e.target.value)}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-800 dark:text-slate-100"
                >
                  {UI_FONT_OPTIONS.map((f) => (
                    <option key={f.id} value={f.id}>
                      UI: {f.name}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Mẫu B Font Nhật"
                  value={compareRightJpId}
                  onChange={(e) => setCompareRightJpId(e.target.value)}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-800 dark:text-slate-100"
                >
                  {JP_FONT_OPTIONS.map((f) => (
                    <option key={f.id} value={f.id}>
                      Nhật: {f.name}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() =>
                    applyConfig({
                      uiId: compareRightUiId,
                      jpId: compareRightJpId,
                      syncFallback: true,
                    })
                  }
                  className="px-2.5 py-1.5 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold cursor-pointer"
                >
                  Áp dụng Mẫu B
                </button>
              </div>
            </div>
            {renderRealisticCard(compareRightUiId, compareRightJpId, true, 'Mẫu B')}
          </div>
        </div>
      )}
    </div>
  );
};
