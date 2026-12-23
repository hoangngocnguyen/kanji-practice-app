export interface UiFontOption {
  id: string;
  name: string;
  familyCss: string;
  googleQuery: string;
  tag: string;
  tagEn: string;
  desc: string;
  recommended?: boolean;
}

export interface JpFontOption {
  id: string;
  name: string;
  familyCss: string;
  googleQuery: string;
  tag: string;
  tagEn: string;
  desc: string;
  styleType: 'Gothic' | 'Handwriting' | 'Mincho';
  recommended?: boolean;
}

export interface FontPreset {
  id: string;
  name: string;
  badge: string;
  desc: string;
  uiId: string;
  jpId: string;
  syncFallback: boolean;
}

export const DEFAULT_UI_FONT_ID = 'plus-jakarta';
export const DEFAULT_JP_FONT_ID = 'zen-kaku';

export const UI_FONT_OPTIONS: UiFontOption[] = [
  {
    id: 'plus-jakarta',
    name: 'Plus Jakarta Sans',
    familyCss: "'Plus Jakarta Sans'",
    googleQuery: 'Plus+Jakarta+Sans:wght@400;500;600;700;800',
    tag: 'Hiện đại · Mặc định',
    tagEn: 'Modern · Default',
    desc: 'Geometric hiện đại, nét hơi rộng, đang dùng trên web.',
  },
  {
    id: 'be-vietnam-pro',
    name: 'Be Vietnam Pro',
    familyCss: "'Be Vietnam Pro'",
    googleQuery: 'Be+Vietnam+Pro:wght@400;500;600;700;800',
    tag: 'Sắc nét · Thoáng dấu Việt',
    tagEn: 'Crisp & balanced',
    desc: 'Thiết kế riêng cho dấu tiếng Việt, cực thoáng và sắc nét ở chữ nhỏ trên mobile.',
    recommended: true,
  },
  {
    id: 'inter',
    name: 'Inter',
    familyCss: "'Inter'",
    googleQuery: 'Inter:wght@400;500;600;700;800',
    tag: 'Gọn gàng · Chuẩn mực',
    tagEn: 'Compact & clean',
    desc: 'Gọn gàng, tối ưu bảng biểu, số liệu SRS và chữ đậm trên nền tối.',
  },
  {
    id: 'lexend',
    name: 'Lexend',
    familyCss: "'Lexend'",
    googleQuery: 'Lexend:wght@400;500;600;700;800',
    tag: 'Thoáng chữ · Đọc lâu đỡ mỏi',
    tagEn: 'Spacious · Easy reading',
    desc: 'Khoảng cách chữ mở rộng khoa học, giảm mỏi mắt khi học từ vựng và nghĩa dài.',
  },
  {
    id: 'nunito-sans',
    name: 'Nunito Sans',
    familyCss: "'Nunito Sans'",
    googleQuery: 'Nunito+Sans:wght@400;500;600;700;800',
    tag: 'Mềm mại · Thân thiện',
    tagEn: 'Soft & friendly',
    desc: 'Thân thiện, dễ gần trên di động nhưng vẫn giữ form chữ gọn.',
  },
  {
    id: 'ibm-plex-sans',
    name: 'IBM Plex Sans',
    familyCss: "'IBM Plex Sans'",
    googleQuery: 'IBM+Plex+Sans:wght@400;500;600;700',
    tag: 'Vuông vắn · Sắc sảo',
    tagEn: 'Technical & sharp',
    desc: 'Độ tương phản rõ ràng, ghép đôi 1:1 hoàn hảo với IBM Plex Sans JP.',
  },
  {
    id: 'public-sans',
    name: 'Public Sans',
    familyCss: "'Public Sans'",
    googleQuery: 'Public+Sans:wght@400;500;600;700;800',
    tag: 'Chắc nét · Trung tính',
    tagEn: 'Sturdy & neutral',
    desc: 'Cân đối, trung tính, dấu mũ và dấu thanh tiếng Việt rõ ràng.',
  },
  {
    id: 'noto-sans',
    name: 'Noto Sans',
    familyCss: "'Noto Sans'",
    googleQuery: 'Noto+Sans:wght@400;500;600;700;800',
    tag: 'Cân đối · Dễ nhìn',
    tagEn: 'Balanced · Classic Sans',
    desc: 'Đồng bộ tuyệt đối về chiều cao nét và độ dày với Noto Sans JP.',
  },
];

export const JP_FONT_OPTIONS: JpFontOption[] = [
  {
    id: 'zen-kaku',
    name: 'Zen Kaku Gothic New',
    familyCss: "'Zen Kaku Gothic New'",
    googleQuery: 'Zen+Kaku+Gothic+New:wght@400;500;700;900',
    tag: 'Nét thanh hiện đại · Mặc định',
    tagEn: 'Sleek Gothic · Default',
    desc: 'Gothic hiện đại thanh thoát, đang dùng cho .font-kanji.',
    styleType: 'Gothic',
  },
  {
    id: 'ibm-plex-jp',
    name: 'IBM Plex Sans JP',
    familyCss: "'IBM Plex Sans JP'",
    googleQuery: 'IBM+Plex+Sans+JP:wght@400;500;600;700',
    tag: 'Sắc gọn · Rõ từng bộ thủ',
    tagEn: 'Sharp · Crisp radicals',
    desc: 'Nét gọn, hiện đại, giữ hình khối Kanji cực rõ trên cả Dark Mode lẫn chữ nhỏ.',
    styleType: 'Gothic',
    recommended: true,
  },
  {
    id: 'noto-sans-jp',
    name: 'Noto Sans JP',
    familyCss: "'Noto Sans JP'",
    googleQuery: 'Noto+Sans+JP:wght@400;500;700;900',
    tag: 'Chuẩn mực · Phổ biến',
    tagEn: 'Standard Gothic',
    desc: 'Phổ biến nhất cho web học tiếng Nhật, đầy đủ glyph và bộ thủ hiếm.',
    styleType: 'Gothic',
  },
  {
    id: 'klee-one',
    name: 'Klee One',
    familyCss: "'Klee One'",
    googleQuery: 'Klee+One:wght@400;600',
    tag: 'Viết tay chuẩn sách giáo khoa',
    tagEn: 'Textbook handwriting',
    desc: 'Kiểu chữ bút chì/bút bi sách giáo khoa Nhật — có phẩy, móc tự nhiên cực hợp luyện viết Kanji.',
    styleType: 'Handwriting',
    recommended: true,
  },
  {
    id: 'm-plus-1p',
    name: 'M PLUS 1p',
    familyCss: "'M PLUS 1p'",
    googleQuery: 'M+PLUS+1p:wght@400;500;700;800',
    tag: 'Nhẹ nhàng · Dễ đọc ví dụ',
    tagEn: 'Gentle & readable',
    desc: 'Gothic nhẹ nhàng, hiện đại, dễ đọc câu ví dụ có Furigana.',
    styleType: 'Gothic',
  },
  {
    id: 'm-plus-rounded',
    name: 'M PLUS Rounded 1c',
    familyCss: "'M PLUS Rounded 1c'",
    googleQuery: 'M+PLUS+Rounded+1c:wght@400;500;700;800',
    tag: 'Bo tròn mềm mại',
    tagEn: 'Soft & rounded',
    desc: 'Đầu nét bo tròn thân thiện kiểu ứng dụng flashcard trẻ trung.',
    styleType: 'Gothic',
  },
  {
    id: 'shippori-mincho',
    name: 'Shippori Mincho',
    familyCss: "'Shippori Mincho'",
    googleQuery: 'Shippori+Mincho:wght@400;500;600;700;800',
    tag: 'Từ điển cổ điển thanh lịch',
    tagEn: 'Elegant dictionary serif',
    desc: 'Nét có chân thanh lịch như sách văn học và từ điển in Nhật Bản.',
    styleType: 'Mincho',
  },
  {
    id: 'noto-serif-jp',
    name: 'Noto Serif JP',
    familyCss: "'Noto Serif JP'",
    googleQuery: 'Noto+Serif+JP:wght@400;500;700;900',
    tag: 'Có chân trang trọng',
    tagEn: 'Formal serif',
    desc: 'Mincho chuẩn mực, nét đậm nhạt rõ rệt cho chữ Kanji cỡ lớn.',
    styleType: 'Mincho',
  },
];

export const FONT_PRESETS: FontPreset[] = [
  {
    id: 'viet-crisp',
    name: 'Sắc nét Chuẩn Việt + Nhật',
    badge: 'Đề xuất #1',
    desc: 'Be Vietnam Pro làm mượt toàn bộ dấu tiếng Việt; IBM Plex Sans JP giữ Kanji & câu ví dụ sắc gọn.',
    uiId: 'be-vietnam-pro',
    jpId: 'ibm-plex-jp',
    syncFallback: true,
  },
  {
    id: 'klee-writing',
    name: 'Giáo trình Luyện Viết (Klee One)',
    badge: 'Độc đáo cho Luyện Kanji',
    desc: 'UI sạch sẽ với Be Vietnam Pro, kết hợp Kanji & câu mẫu viết tay Klee One chuẩn nét bút.',
    uiId: 'be-vietnam-pro',
    jpId: 'klee-one',
    syncFallback: true,
  },
  {
    id: 'ibm-duo',
    name: 'Đồng bộ Kỹ thuật (IBM Plex Duo)',
    badge: 'Đồng nhất nét',
    desc: 'Cùng một họ font cho cả Latin, tiếng Việt và tiếng Nhật — tỷ lệ cân đối tuyệt đối.',
    uiId: 'ibm-plex-sans',
    jpId: 'ibm-plex-jp',
    syncFallback: true,
  },
  {
    id: 'inter-noto',
    name: 'Từ điển Hiện đại (Inter + Noto)',
    badge: 'Gọn & Đa dụng',
    desc: 'Giao diện gọn gàng kiểu SaaS/Anki kết hợp Noto Sans JP chuẩn xác.',
    uiId: 'inter',
    jpId: 'noto-sans-jp',
    syncFallback: true,
  },
  {
    id: 'lexend-relaxed',
    name: 'Thoáng mắt Học lâu',
    badge: 'Dễ đọc',
    desc: 'Lexend giảm mỏi mắt kết hợp M PLUS 1p thân thiện cho phiên ôn flashcard dài.',
    uiId: 'lexend',
    jpId: 'm-plus-1p',
    syncFallback: true,
  },
  {
    id: 'editorial-mincho',
    name: 'Sách Từ điển Nhật (Mincho)',
    badge: 'Cổ điển',
    desc: 'UI hiện đại Inter đi cùng Kanji có chân Shippori Mincho sang trọng.',
    uiId: 'inter',
    jpId: 'shippori-mincho',
    syncFallback: true,
  },
  {
    id: 'default',
    name: 'Mặc định hiện tại',
    badge: 'Original',
    desc: 'Plus Jakarta Sans + Zen Kaku Gothic New (không đồng bộ fallback vào câu ví dụ).',
    uiId: DEFAULT_UI_FONT_ID,
    jpId: DEFAULT_JP_FONT_ID,
    syncFallback: false,
  },
];

export const FONT_LAB_STORAGE_KEY = 'luyen_kanji_font_lab_v1';

export interface SavedFontLabConfig {
  uiId: string;
  jpId: string;
  syncFallback: boolean;
}

const DEFAULT_CONFIG: SavedFontLabConfig = {
  uiId: DEFAULT_UI_FONT_ID,
  jpId: DEFAULT_JP_FONT_ID,
  syncFallback: false,
};

export function getUiFontById(id: string): UiFontOption {
  return UI_FONT_OPTIONS.find((f) => f.id === id) ?? UI_FONT_OPTIONS[0];
}

export function getJpFontById(id: string): JpFontOption {
  return JP_FONT_OPTIONS.find((f) => f.id === id) ?? JP_FONT_OPTIONS[0];
}

export function readSavedFontLabConfig(): SavedFontLabConfig {
  if (typeof window === 'undefined') return DEFAULT_CONFIG;
  try {
    const raw = window.localStorage.getItem(FONT_LAB_STORAGE_KEY);
    if (!raw) return DEFAULT_CONFIG;
    const parsed = JSON.parse(raw) as Partial<SavedFontLabConfig>;
    const uiExists = UI_FONT_OPTIONS.some((f) => f.id === parsed.uiId);
    const jpExists = JP_FONT_OPTIONS.some((f) => f.id === parsed.jpId);
    return {
      uiId: uiExists && parsed.uiId ? parsed.uiId : DEFAULT_UI_FONT_ID,
      jpId: jpExists && parsed.jpId ? parsed.jpId : DEFAULT_JP_FONT_ID,
      syncFallback: typeof parsed.syncFallback === 'boolean' ? parsed.syncFallback : true,
    };
  } catch {
    return DEFAULT_CONFIG;
  }
}

export function isDefaultFontConfig(cfg: SavedFontLabConfig): boolean {
  return (
    cfg.uiId === DEFAULT_UI_FONT_ID &&
    cfg.jpId === DEFAULT_JP_FONT_ID &&
    !cfg.syncFallback
  );
}

const STYLESHEET_LINK_ID = 'lk-font-lab-google-fonts';
const CLASS_STYLE_ID = 'lk-font-lab-preview-classes';

/**
 * Loads Google Fonts stylesheets for the Font Lab (either all fonts in playground mode,
 * or only the currently selected custom preview pair when outside the playground).
 */
export function ensureFontLabFontsLoaded(loadAll = false, config?: SavedFontLabConfig): void {
  if (typeof document === 'undefined') return;

  const queries: string[] = [];
  if (loadAll) {
    UI_FONT_OPTIONS.forEach((f) => queries.push(`family=${f.googleQuery}`));
    JP_FONT_OPTIONS.forEach((f) => queries.push(`family=${f.googleQuery}`));
  } else if (config) {
    const ui = getUiFontById(config.uiId);
    const jp = getJpFontById(config.jpId);
    if (ui.id !== DEFAULT_UI_FONT_ID) queries.push(`family=${ui.googleQuery}`);
    if (jp.id !== DEFAULT_JP_FONT_ID) queries.push(`family=${jp.googleQuery}`);
  }

  if (queries.length > 0) {
    const href = `https://fonts.googleapis.com/css2?${Array.from(new Set(queries)).join('&')}&display=swap`;
    let link = document.getElementById(STYLESHEET_LINK_ID) as HTMLLinkElement | null;
    if (!link) {
      link = document.createElement('link');
      link.id = STYLESHEET_LINK_ID;
      link.rel = 'stylesheet';
      document.head.appendChild(link);
    }
    if (link.href !== href) {
      link.href = href;
    }
  }

  if (loadAll && !document.getElementById(CLASS_STYLE_ID)) {
    const styleEl = document.createElement('style');
    styleEl.id = CLASS_STYLE_ID;
    const uiRules = UI_FONT_OPTIONS.map(
      (f) => `.lk-preview-ui-${f.id} { font-family: ${f.familyCss}, system-ui, sans-serif; }`
    ).join('\n');
    const jpRules = JP_FONT_OPTIONS.map(
      (f) => `.lk-preview-jp-${f.id} { font-family: ${f.familyCss}, 'Noto Sans JP', sans-serif; }`
    ).join('\n');
    const pairRules = UI_FONT_OPTIONS.flatMap((ui) =>
      JP_FONT_OPTIONS.map(
        (jp) =>
          `.lk-preview-pair-${ui.id}--${jp.id} { font-family: ${ui.familyCss}, ${jp.familyCss}, system-ui, sans-serif; }`
      )
    ).join('\n');
    styleEl.textContent = `${uiRules}\n${jpRules}\n${pairRules}`;
    document.head.appendChild(styleEl);
  }
}

export const FONT_CONFIG_UPDATED_EVENT = 'lk-font-config-updated';

export function applyGlobalFontLabConfig(config: SavedFontLabConfig, persist = true): void {
  if (typeof document === 'undefined') return;
  const ui = getUiFontById(config.uiId);
  const jp = getJpFontById(config.jpId);

  if (!isDefaultFontConfig(config)) {
    ensureFontLabFontsLoaded(false, config);
  }

  const root = document.documentElement;
  const sansStack = config.syncFallback
    ? `${ui.familyCss}, ${jp.familyCss}, 'Noto Sans JP', system-ui, sans-serif`
    : `${ui.familyCss}, system-ui, sans-serif`;
  const kanjiStack = `${jp.familyCss}, 'Noto Sans JP', 'Hiragino Kaku Gothic ProN', 'Yu Gothic', sans-serif`;

  root.style.setProperty('--lk-font-sans', sansStack);
  root.style.setProperty('--lk-font-kanji', kanjiStack);

  if (persist) {
    try {
      if (isDefaultFontConfig(config)) {
        window.localStorage.removeItem(FONT_LAB_STORAGE_KEY);
      } else {
        window.localStorage.setItem(FONT_LAB_STORAGE_KEY, JSON.stringify(config));
      }
    } catch {
      // Ignore storage errors
    }
  }

  window.dispatchEvent(
    new CustomEvent<SavedFontLabConfig>(FONT_CONFIG_UPDATED_EVENT, { detail: config })
  );
}

export function hydrateSavedFontConfig(): void {
  const saved = readSavedFontLabConfig();
  if (!isDefaultFontConfig(saved)) {
    applyGlobalFontLabConfig(saved, false);
  }
}

export function resetGlobalFontLabConfig(): SavedFontLabConfig {
  applyGlobalFontLabConfig(DEFAULT_CONFIG, true);
  return DEFAULT_CONFIG;
}
