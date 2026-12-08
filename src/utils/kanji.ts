import { KanjiItem, SamplePreset } from '../types/kanji';
import { getKanjiInfo } from '../data/kanjiDictionary';

export const SAMPLE_PRESETS: SamplePreset[] = [
  {
    title: 'Tục ngữ & Danh ngôn',
    desc: 'Thất chuyển bát khởi, Kiên trì là sức mạnh',
    text: '七転び八起き。継続は力なり。初心忘るべからず。日進月歩で学問を修める。',
  },
  {
    title: 'Thành ngữ Yojijukugo (4 chữ)',
    desc: 'Nhất kì nhất hội, Nằm gai nếm mật',
    text: '一期一会、臥薪嘗胆、温故知新、弱肉強食、泰然自若、臨機応変、風林火山、十人十色。',
  },
  {
    title: 'Đoạn văn JLPT N3/N2',
    desc: 'Luyện tập tiếng Nhật đời sống & công việc',
    text: '日本語を勉強するとき、漢字の書き順や意味を理解することはとても大切です。日常の生活や仕事で使われる語彙を増やすために、毎日少しずつ練習しましょう。',
  },
  {
    title: 'Từ vựng cao cấp N1',
    desc: 'Chữ Hán nâng cao, từ ghép trừu tượng',
    text: '曖昧な返答を避け、躊躇することなく迅速かつ緻密に計画を推進する必要がある。脆弱、顕著、齟齬、洗練。',
  },
];

/**
 * Quét lọc các ký tự Kanji chuẩn Unicode (\p{Script=Han})
 * Loại bỏ trùng lặp, bảo toàn thứ tự xuất hiện đầu tiên
 */
export function extractUniqueKanji(text: string): KanjiItem[] {
  if (!text) return [];

  const seen = new Set<string>();
  const list: KanjiItem[] = [];
  const matches = text.match(/\p{Script=Han}/gu) || [];

  for (const char of matches) {
    if (!seen.has(char)) {
      seen.add(char);
      const codePoint = char.codePointAt(0) ?? char.charCodeAt(0);
      const hex = codePoint.toString(16).toLowerCase().padStart(5, '0');
      const svgUrl = `https://cdn.jsdelivr.net/gh/kanjivg/kanjivg/kanji/${hex}.svg`;

      list.push({
        id: list.length + 1,
        kanji: char,
        hex,
        svgUrl,
        unicodeDecimal: codePoint,
        detail: getKanjiInfo(char),
      });
    }
  }

  return list;
}

import { MAZII_STROKE_COLORS } from '../components/StrokeAnimation';

// Global SVG XML cache across all components to eliminate duplicate requests and synchronize instantly
export const globalKanjiSvgCache = new Map<string, string>();

export function saveKanjiSvgToCache(urlOrHex: string, rawSvg: string) {
  if (!rawSvg || !rawSvg.includes('<svg')) return;
  globalKanjiSvgCache.set(urlOrHex, rawSvg);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent('kanji-svg-cached', {
        detail: { key: urlOrHex, rawSvg },
      })
    );
  }
}

export async function fetchKanjiSvg(svgUrl: string, hex?: string): Promise<string> {
  let cached = globalKanjiSvgCache.get(svgUrl);
  if (cached) return cached;
  if (hex) {
    cached = globalKanjiSvgCache.get(hex);
    if (cached) return cached;
  }

  const urlsToTry = [svgUrl];
  if (hex) {
    urlsToTry.push(`https://cdn.jsdelivr.net/gh/kanjivg/kanjivg/kanji/${hex}.svg`);
    urlsToTry.push(`https://raw.githubusercontent.com/KanjiVG/kanjivg/master/kanji/${hex}.svg`);
  }

  for (const url of urlsToTry) {
    try {
      const res = await fetch(url);
      if (res.ok) {
        const text = await res.text();
        if (text && text.includes('<svg')) {
          saveKanjiSvgToCache(svgUrl, text);
          if (hex) saveKanjiSvgToCache(hex, text);
          return text;
        }
      }
    } catch {}
  }
  throw new Error(`Không thể tải hình ảnh nét vẽ SVG: ${svgUrl}`);
}

export function sanitizeSvgDocument(doc: Document): SVGSVGElement | null {
  if (!doc || doc.querySelector('parsererror')) return null;
  const svgEl = doc.querySelector('svg');
  if (!svgEl) return null;

  const forbiddenTags = new Set([
    'script',
    'foreignobject',
    'iframe',
    'object',
    'embed',
    'style',
    'link',
    'meta',
    'use',
    'audio',
    'video',
  ]);

  const allNodes = Array.from(doc.querySelectorAll('*'));
  for (const el of allNodes) {
    const tag = el.tagName.toLowerCase();
    if (forbiddenTags.has(tag)) {
      el.remove();
      continue;
    }

    const attrs = Array.from(el.attributes);
    for (const attr of attrs) {
      const name = attr.name.toLowerCase();
      const val = attr.value.trim().toLowerCase();
      if (name.startsWith('on')) {
        el.removeAttribute(attr.name);
        continue;
      }
      if (
        (name === 'href' || name === 'xlink:href' || name === 'src') &&
        (val.startsWith('javascript:') || val.startsWith('data:') || /^https?:/i.test(val))
      ) {
        el.removeAttribute(attr.name);
      }
    }
  }

  return svgEl;
}

/**
 * Chuyển SVG từ KanjiVG CDN sang PNG Blob với nền trắng tinh khiết (#FFFFFF)
 * Áp dụng chế độ Đa màu nét (Mazii style) hoặc Đơn màu người dùng cấu hình
 */
export async function convertSvgToPngBlob(svgUrl: string, addPracticeGrid: boolean = false): Promise<Blob> {
  const rawSvg = await fetchKanjiSvg(svgUrl);

  let colorMode: 'multi' | 'single' = 'multi';
  let singleColor = '#0f172a';
  try {
    colorMode = (localStorage.getItem('kanji_stroke_color_mode') as 'multi' | 'single') || 'multi';
    singleColor = localStorage.getItem('kanji_stroke_single_color') || '#0f172a';
  } catch {}

  // Parse SVG XML và làm sạch trước khi áp dụng màu sắc nét vẽ theo cấu hình hệ thống
  const parser = new DOMParser();
  const doc = parser.parseFromString(rawSvg, 'image/svg+xml');
  if (!sanitizeSvgDocument(doc)) {
    throw new Error('Tệp SVG không hợp lệ hoặc bị chặn vì lý do bảo mật');
  }
  const paths = Array.from(doc.querySelectorAll('path[d]'));

  paths.forEach((path, idx) => {
    const strokeColor = colorMode === 'multi'
      ? MAZII_STROKE_COLORS[idx % MAZII_STROKE_COLORS.length]
      : singleColor;
    path.setAttribute('stroke', strokeColor);
    path.setAttribute('style', `stroke: ${strokeColor} !important; stroke-width: 3.3px !important; stroke-linecap: round; stroke-linejoin: round; fill: none;`);
  });

  // Áp dụng màu tương ứng cho các số thứ tự nét 1, 2, 3...
  const numberGroup = doc.querySelector('g[id*="StrokeNumbers"]');
  if (numberGroup) {
    numberGroup.setAttribute('style', 'display: block;');
    const textElements = Array.from(numberGroup.querySelectorAll('text'));
    textElements.forEach((textEl, idx) => {
      const numColor = colorMode === 'multi'
        ? MAZII_STROKE_COLORS[idx % MAZII_STROKE_COLORS.length]
        : '#475569';

      textEl.setAttribute('fill', numColor);
      textEl.setAttribute('style', `fill: ${numColor} !important; font-size: 6.5px !important; font-weight: 500 !important; font-family: system-ui, -apple-system, sans-serif !important; fill-opacity: 0.82 !important;`);
    });
  }

  const serializer = new XMLSerializer();
  const cleanSvg = serializer.serializeToString(doc);

  return new Promise<Blob>((resolve, reject) => {
    const svgBlob = new Blob([cleanSvg], { type: 'image/svg+xml;charset=utf-8' });
    const objectUrl = URL.createObjectURL(svgBlob);
    const img = new Image();
    img.crossOrigin = 'anonymous';

    img.onload = () => {
      try {
        const size = 600; // Độ phân giải 600x600 siêu sắc nét cho in ấn và màn hình Retina
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');

        if (!ctx) {
          URL.revokeObjectURL(objectUrl);
          reject(new Error('Trình duyệt không thể khởi tạo Canvas 2D'));
          return;
        }

        // Tô nền trắng tinh (#FFFFFF) tránh nền đen khi dán vào Word/Anki/Obsidian Dark Mode
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, size, size);

        // Kèm lưới ô vuông chữ điền / chữ Mễ nếu người dùng bật (+ Grid) - Lưới mảnh tinh tế
        if (addPracticeGrid) {
          const margin = 20;

          // 1. Đường chéo chữ Mễ (Mizi ge) nét chấm mờ siêu mảnh
          ctx.strokeStyle = '#F1F5F9';
          ctx.lineWidth = 0.8;
          ctx.setLineDash([4, 6]);
          ctx.beginPath();
          ctx.moveTo(margin, margin);
          ctx.lineTo(size - margin, size - margin);
          ctx.moveTo(size - margin, margin);
          ctx.lineTo(margin, size - margin);
          ctx.stroke();

          // 2. Trục ngang & dọc chữ Điền (Tianzi ge) nét đứt thanh mảnh
          ctx.strokeStyle = '#CBD5E1';
          ctx.lineWidth = 1.0;
          ctx.setLineDash([6, 6]);

          // Kẻ trục ngang giữa
          ctx.beginPath();
          ctx.moveTo(margin, size / 2);
          ctx.lineTo(size - margin, size / 2);
          ctx.stroke();

          // Kẻ trục dọc giữa
          ctx.beginPath();
          ctx.moveTo(size / 2, margin);
          ctx.lineTo(size / 2, size - margin);
          ctx.stroke();

          // 3. Viền khung chữ điền
          ctx.setLineDash([]);
          ctx.strokeStyle = '#E2E8F0';
          ctx.lineWidth = 1.2;
          ctx.strokeRect(margin, margin, size - margin * 2, size - margin * 2);

          // 4. Tâm giao nhau tinh tế
          ctx.fillStyle = '#CBD5E1';
          ctx.beginPath();
          ctx.arc(size / 2, size / 2, 1.8, 0, Math.PI * 2);
          ctx.fill();
        }

        // Vẽ ảnh nét vẽ ở giữa với lề thoáng
        const padding = 36;
        ctx.drawImage(img, padding, padding, size - padding * 2, size - padding * 2);

        URL.revokeObjectURL(objectUrl);

        canvas.toBlob(
          (pngBlob) => {
            if (pngBlob) {
              resolve(pngBlob);
            } else {
              reject(new Error('Chuyển đổi Canvas sang PNG Blob thất bại'));
            }
          },
          'image/png',
          1.0
        );
      } catch (err) {
        URL.revokeObjectURL(objectUrl);
        reject(err);
      }
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Lỗi nạp hình ảnh SVG vào bộ nhớ'));
    };

    img.src = objectUrl;
  });
}

/**
 * Tải file Blob về máy tính người dùng
 */
export function downloadBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Chuyển chuỗi Katakana sang Hiragana
 */
export function katakanaToHiragana(str: string): string {
  if (!str) return '';
  return str.replace(/[\u30a1-\u30f6]/g, (match) => {
    const chr = match.charCodeAt(0) - 0x60;
    return String.fromCharCode(chr);
  });
}

/**
 * Kiểm tra xem một ký tự có phải là Kanji hay không
 */
export function isKanjiChar(char: string): boolean {
  if (!char) return false;
  return /\p{Script=Han}/u.test(char);
}

/**
 * Lấy âm Hiragana chính (Furigana) đại diện cho một chữ Kanji từ dữ liệu Kun/On
 */
export function getPrimaryHiragana(detail?: { on?: string[]; kun?: string[] } | null): string {
  if (!detail) return '';
  // Ưu tiên âm Kun (vốn đã là Hiragana thông dụng)
  if (detail.kun && detail.kun.length > 0) {
    const kun = detail.kun[0].replace(/\./g, '').trim();
    if (kun) return kun;
  }
  // Nếu không có âm Kun, dùng âm On và chuyển Katakana sang Hiragana
  if (detail.on && detail.on.length > 0) {
    const on = detail.on[0].trim();
    if (on) return katakanaToHiragana(on);
  }
  return '';
}

