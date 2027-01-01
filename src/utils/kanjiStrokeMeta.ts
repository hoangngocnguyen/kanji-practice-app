import { parseKanjiVgSvgXml, findRadicalInfo } from './kanjiSubElementParser';
import { sampleSvgPathPoints, Point } from './strokeMatcher';
import { RadicalComponent } from '../types/radical';

export interface StrokeTypeInfo {
  symbol: string;
  nameVi: string;
  nameEn: string;
  tipVi?: string;
  tipEn?: string;
}

export interface RadicalChunkPaletteItem {
  id: string;
  light: string;
  dark: string;
  bgLight: string;
  bgDark: string;
  borderLight: string;
  borderDark: string;
  textLight: string;
  textDark: string;
}

export interface RadicalChunk {
  index: number;
  char: string; // Preferred display char (variant if present, e.g., 亻, 氵, 辶)
  canonical: string; // Canonical Kangxi radical char (e.g., 人, 水, 辵)
  hanViet: string;
  meaning: string;
  positionName: string;
  positionType?: string;
  isPrimaryRadical: boolean;
  strokeIndices: number[]; // 0-based stroke indices belonging to this chunk
  palette: RadicalChunkPaletteItem;
}

export interface PracticeStrokeMeta {
  id: string;
  d: string;
  index: number; // 0-based
  startPoint: Point;
  kvgType: string;
  strokeInfo: StrokeTypeInfo | null;
  chunkIndex: number; // 0-based index into RadicalChunk[]
}

export interface ParsedPracticeKanji {
  strokes: PracticeStrokeMeta[];
  chunks: RadicalChunk[];
}

/**
 * Optimal glance-and-fade duration when finishing a radical chunk:
 * ~160ms pop-in + ~980ms readable hold + ~310ms smooth fade-out = 1450ms.
 */
export const CHUNK_NOTICE_DURATION_MS = 1450;

/**
 * Harmonious accessible palette for grouping strokes by radical/component.
 * Reads crisply on both Light white paper and Dark slate writing canvases.
 */
export const RADICAL_CHUNK_PALETTE: RadicalChunkPaletteItem[] = [
  {
    id: 'teal',
    light: '#0f766e',
    dark: '#2dd4bf',
    bgLight: 'bg-teal-50',
    bgDark: 'dark:bg-teal-950/60',
    borderLight: 'border-teal-300',
    borderDark: 'dark:border-teal-700/80',
    textLight: 'text-teal-800',
    textDark: 'dark:text-teal-300',
  },
  {
    id: 'blue',
    light: '#2563eb',
    dark: '#60a5fa',
    bgLight: 'bg-blue-50',
    bgDark: 'dark:bg-blue-950/50',
    borderLight: 'border-blue-300',
    borderDark: 'dark:border-blue-700/80',
    textLight: 'text-blue-800',
    textDark: 'dark:text-blue-300',
  },
  {
    id: 'amber',
    light: '#d97706',
    dark: '#fbbf24',
    bgLight: 'bg-amber-50',
    bgDark: 'dark:bg-amber-950/45',
    borderLight: 'border-amber-300',
    borderDark: 'dark:border-amber-700/80',
    textLight: 'text-amber-800',
    textDark: 'dark:text-amber-300',
  },
  {
    id: 'violet',
    light: '#7c3aed',
    dark: '#a78bfa',
    bgLight: 'bg-violet-50',
    bgDark: 'dark:bg-violet-950/45',
    borderLight: 'border-violet-300',
    borderDark: 'dark:border-violet-700/80',
    textLight: 'text-violet-800',
    textDark: 'dark:text-violet-300',
  },
  {
    id: 'rose',
    light: '#be123c',
    dark: '#fb7185',
    bgLight: 'bg-rose-50',
    bgDark: 'dark:bg-rose-950/45',
    borderLight: 'border-rose-300',
    borderDark: 'dark:border-rose-700/80',
    textLight: 'text-rose-800',
    textDark: 'dark:text-rose-300',
  },
  {
    id: 'cyan',
    light: '#0369a1',
    dark: '#38bdf8',
    bgLight: 'bg-sky-50',
    bgDark: 'dark:bg-sky-950/45',
    borderLight: 'border-sky-300',
    borderDark: 'dark:border-sky-700/80',
    textLight: 'text-sky-800',
    textDark: 'dark:text-sky-300',
  },
];

export function getChunkPalette(chunkIndex: number): RadicalChunkPaletteItem {
  const safeIdx = Math.max(0, chunkIndex) % RADICAL_CHUNK_PALETTE.length;
  return RADICAL_CHUNK_PALETTE[safeIdx];
}

export function getRadicalChunkColor(chunkIndex: number, isDark: boolean): string {
  const pal = getChunkPalette(chunkIndex);
  return isDark ? pal.dark : pal.light;
}

/**
 * Complete KanjiVG kvg:type stroke symbol glossary (Vietnamese + English).
 * Covers standard CJK strokes (U+31C0..U+31EF) and KanjiVG compound notations.
 */
const CJK_STROKE_TYPE_MAP: Record<string, StrokeTypeInfo> = {
  '㇐': {
    symbol: '㇐',
    nameVi: 'Nét ngang',
    nameEn: 'Horizontal',
    tipVi: 'Kéo trái → phải',
    tipEn: 'Left → right',
  },
  '㇑': {
    symbol: '㇑',
    nameVi: 'Nét sổ',
    nameEn: 'Vertical',
    tipVi: 'Kéo thẳng trên → dưới',
    tipEn: 'Top → bottom',
  },
  '㇒': {
    symbol: '㇒',
    nameVi: 'Nét phẩy',
    nameEn: 'Left-sweep',
    tipVi: 'Xổ cong xuống trái',
    tipEn: 'Sweep down-left',
  },
  '㇔': {
    symbol: '㇔',
    nameVi: 'Nét chấm',
    nameEn: 'Dot',
    tipVi: 'Ấn nhẹ ngắn xuống',
    tipEn: 'Short press dot',
  },
  '㇏': {
    symbol: '㇏',
    nameVi: 'Nét mác',
    nameEn: 'Right-falling',
    tipVi: 'Kéo thoải xuống phải',
    tipEn: 'Sweep down-right',
  },
  '㇀': {
    symbol: '㇀',
    nameVi: 'Nét hất',
    nameEn: 'Rising',
    tipVi: 'Hất nhanh lên phải',
    tipEn: 'Flick up-right',
  },
  '㇕': {
    symbol: '㇕',
    nameVi: 'Ngang gập',
    nameEn: 'Horizontal-turn',
    tipVi: 'Ngang rồi gập sổ xuống',
    tipEn: 'Right then down',
  },
  '㇖': {
    symbol: '㇖',
    nameVi: 'Ngang móc',
    nameEn: 'Horizontal-hook',
    tipVi: 'Ngang rồi móc gọn xuống trái',
    tipEn: 'Right with small hook',
  },
  '㇇': {
    symbol: '㇇',
    nameVi: 'Ngang phẩy',
    nameEn: 'Horizontal-sweep',
    tipVi: 'Ngang rồi phẩy xuống trái',
    tipEn: 'Right then sweep left',
  },
  '㇆': {
    symbol: '㇆',
    nameVi: 'Ngang gập móc',
    nameEn: 'Horizontal-down-hook',
    tipVi: 'Ngang, gập xuống rồi móc lên',
    tipEn: 'Right, down, hook left',
  },
  '㇈': {
    symbol: '㇈',
    nameVi: 'Ngang gập cong móc',
    nameEn: 'Horizontal-curve-hook',
    tipVi: 'Ngang, gập cong phải rồi móc',
    tipEn: 'Right, curve, hook up',
  },
  '㇉': {
    symbol: '㇉',
    nameVi: 'Sổ gập gập móc',
    nameEn: 'Double-turn-hook',
    tipVi: 'Sổ, ngang, gập xuống móc',
    tipEn: 'Down, right, down-hook',
  },
  '㇊': {
    symbol: '㇊',
    nameVi: 'Ngang gập hất',
    nameEn: 'Horizontal-turn-rise',
    tipVi: 'Ngang, xuống rồi hất lên',
    tipEn: 'Right, down, flick up',
  },
  '㇋': {
    symbol: '㇋',
    nameVi: 'Ngang xước gập (阝/辶)',
    nameEn: 'Zigzag-sweep',
    tipVi: 'Uốn lượn ngang-xổ-cong',
    tipEn: 'Stepped curving stroke',
  },
  '㇌': {
    symbol: '㇌',
    nameVi: 'Ngang phẩy cong móc',
    nameEn: 'Sweep-curve-hook',
    tipVi: 'Uốn lượn hai nhịp có móc',
    tipEn: 'Double curve with hook',
  },
  '㇍': {
    symbol: '㇍',
    nameVi: 'Ngang xiên cong móc',
    nameEn: 'Slant-curve-hook',
    tipVi: 'Xiên xuống rồi móc lên',
    tipEn: 'Slant down then hook',
  },
  '㇎': {
    symbol: '㇎',
    nameVi: 'Ngang gập ngang gập',
    nameEn: 'Triple-turn',
    tipVi: 'Gập liên tiếp nhiều nhịp',
    tipEn: 'Stepped horizontal turn',
  },
  '㇗': {
    symbol: '㇗',
    nameVi: 'Sổ gập',
    nameEn: 'Vertical-turn',
    tipVi: 'Sổ xuống rồi bẻ ngang phải',
    tipEn: 'Down then right',
  },
  '㇘': {
    symbol: '㇘',
    nameVi: 'Sổ gập trái',
    nameEn: 'Vertical-left-turn',
    tipVi: 'Sổ xuống rồi bẻ nhẹ sang trái',
    tipEn: 'Down then turn left',
  },
  '㇙': {
    symbol: '㇙',
    nameVi: 'Sổ hất',
    nameEn: 'Vertical-rise',
    tipVi: 'Sổ xuống rồi hất nhanh lên',
    tipEn: 'Down then flick up',
  },
  '㇚': {
    symbol: '㇚',
    nameVi: 'Sổ móc',
    nameEn: 'Vertical-hook',
    tipVi: 'Sổ thẳng rồi móc lên trái',
    tipEn: 'Down with upward hook',
  },
  '㇛': {
    symbol: '㇛',
    nameVi: 'Phẩy chấm (gập nữ)',
    nameEn: 'Sweep-dot',
    tipVi: 'Phẩy xuống trái rồi chéo phải',
    tipEn: 'Sweep left then dot-right',
  },
  '㇜': {
    symbol: '㇜',
    nameVi: 'Phẩy gập (mũi tên 厶)',
    nameEn: 'Sweep-turn',
    tipVi: 'Phẩy xiên rồi bẻ ngang phải',
    tipEn: 'Slant left then right',
  },
  '㇝': {
    symbol: '㇝',
    nameVi: 'Phẩy ngắn cong',
    nameEn: 'Short-curved-sweep',
    tipVi: 'Phẩy cong nhẹ xuống trái',
    tipEn: 'Gentle curved sweep',
  },
  '㇞': {
    symbol: '㇞',
    nameVi: 'Sổ gập gập',
    nameEn: 'Vertical-double-turn',
    tipVi: 'Sổ, ngang rồi gập sổ xuống',
    tipEn: 'Down, right, down',
  },
  '㇟': {
    symbol: '㇟',
    nameVi: 'Sổ cong móc',
    nameEn: 'Vertical-curve-hook',
    tipVi: 'Sổ xuống, uốn cong phải rồi móc lên',
    tipEn: 'Down, curve right, hook up',
  },
  '㇠': {
    symbol: '㇠',
    nameVi: 'Ngang gập cong móc',
    nameEn: 'Curved-sweep-hook',
    tipVi: 'Ngang, gập xiên cong rồi móc',
    tipEn: 'Right, curve down, hook',
  },
  '㇡': {
    symbol: '㇡',
    nameVi: 'Ngang phẩy cong',
    nameEn: 'Slant-zigzag',
    tipVi: 'Ngang phẩy rồi gập xuống',
    tipEn: 'Horizontal sweep turn',
  },
  '㇢': {
    symbol: '㇢',
    nameVi: 'Mác cong móc',
    nameEn: 'Hooked-sweep',
    tipVi: 'Uốn xiên rồi móc ngắn',
    tipEn: 'Curved slant with hook',
  },
  '㇣': {
    symbol: '㇣',
    nameVi: 'Nét vòng tròn',
    nameEn: 'Circle stroke',
    tipVi: 'Vẽ khép vòng tròn',
    tipEn: 'Closed circular stroke',
  },
  '㇂': {
    symbol: '㇂',
    nameVi: 'Nghiêng móc (Qua/Tâm)',
    nameEn: 'Slant-hook',
    tipVi: 'Uốn nghiêng xuống phải rồi móc lên',
    tipEn: 'Curve down-right, hook up',
  },
  '㇁': {
    symbol: '㇁',
    nameVi: 'Cong móc (Khuyển/Thú)',
    nameEn: 'Curved-hook',
    tipVi: 'Cong nhẹ xuống rồi móc lên trái',
    tipEn: 'Bow down then hook left',
  },
  '㇃': {
    symbol: '㇃',
    nameVi: 'Nằm móc (Tâm)',
    nameEn: 'Lying-hook',
    tipVi: 'Nằm thoải sang phải rồi móc lên',
    tipEn: 'Flat curve then hook up',
  },
  '㇄': {
    symbol: '㇄',
    nameVi: 'Sổ cong (không móc)',
    nameEn: 'Vertical-curve',
    tipVi: 'Sổ rồi uốn ngang sang phải',
    tipEn: 'Down then curve right',
  },
  '㇅': {
    symbol: '㇅',
    nameVi: 'Ngang gập đôi',
    nameEn: 'Horizontal-double-turn',
    tipVi: 'Ngang, xổ rồi bẻ ngang tiếp',
    tipEn: 'Right, down, right',
  },
  '㇏a': {
    symbol: '㇏',
    nameVi: 'Mác nằm (quai xước 辶)',
    nameEn: 'Flat right-sweep',
    tipVi: 'Đỡ chân phải thoải sang',
    tipEn: 'Long flat base sweep',
  },
  '㇒a': {
    symbol: '㇒',
    nameVi: 'Phẩy ngang (trên đầu)',
    nameEn: 'Flat left-sweep',
    tipVi: 'Phẩy ngắn ngang sang trái',
    tipEn: 'Short flat left sweep',
  },
};

export function getStrokeTypeInfo(kvgType?: string | null): StrokeTypeInfo | null {
  if (!kvgType) return null;
  const trimmed = kvgType.trim();
  if (!trimmed) return null;

  // Direct hit first (handles variants like ㇏a, ㇒a)
  if (CJK_STROKE_TYPE_MAP[trimmed]) {
    return CJK_STROKE_TYPE_MAP[trimmed];
  }

  // Try stripping trailing ASCII modifiers or slash fallbacks (e.g. "㇕b", "㇑/㇒", "㇐a")
  const primary = trimmed.split('/')[0].replace(/[a-zA-Z0-9\s]+$/g, '');
  if (primary && CJK_STROKE_TYPE_MAP[primary]) {
    return CJK_STROKE_TYPE_MAP[primary];
  }

  // First code point fallback
  const firstChar = Array.from(trimmed)[0];
  if (firstChar && CJK_STROKE_TYPE_MAP[firstChar]) {
    return CJK_STROKE_TYPE_MAP[firstChar];
  }

  return null;
}

function readKvgType(el: Element): string {
  const direct = el.getAttribute('kvg:type') || el.getAttribute('type');
  if (direct) return direct;
  try {
    const ns = el.getAttributeNS('http://kanjivg.tagaini.net', 'type');
    if (ns) return ns;
  } catch {
    // Ignore namespace error
  }
  if (el.attributes) {
    for (let i = 0; i < el.attributes.length; i++) {
      const attr = el.attributes[i];
      if (attr.localName === 'type' || attr.name.endsWith(':type')) {
        return attr.value;
      }
    }
  }
  return '';
}

function formatShortPosition(posType?: string, isEn?: boolean): string {
  if (!posType) return '';
  switch (posType) {
    case 'hen':
      return isEn ? 'Left' : 'Trái';
    case 'tsukuri':
      return isEn ? 'Right' : 'Phải';
    case 'kanmuri':
      return isEn ? 'Top' : 'Trên';
    case 'ashi':
      return isEn ? 'Bottom' : 'Dưới';
    case 'kamae':
      return isEn ? 'Enclosure' : 'Bao ngoài';
    case 'tare':
      return isEn ? 'Top-left' : 'Góc trên trái';
    case 'nyo':
      return isEn ? 'Bottom-left' : 'Góc dưới trái';
    default:
      return '';
  }
}

export function getChunkPositionLabel(chunk: RadicalChunk, isEn: boolean): string {
  return formatShortPosition(chunk.positionType, isEn);
}

/**
 * Cleanly shortens radical meaning to a crisp 2-4 word gloss for live writing HUD.
 */
export function getShortChunkMeaning(meaning: string): string {
  if (!meaning) return '';
  const firstClause = meaning.split(/[;:.]/)[0]?.trim() || meaning.trim();
  const parts = firstClause.split(',').map((s) => s.trim()).filter(Boolean);
  if (parts.length <= 2) {
    const joined = parts.join(', ');
    return joined.length > 34 ? joined.slice(0, 32).trimEnd() + '…' : joined;
  }
  const short = parts.slice(0, 2).join(', ');
  return short.length > 34 ? short.slice(0, 32).trimEnd() + '…' : short;
}

/**
 * Friendly display override for radicals whose variant form is more recognizable to Vietnamese learners.
 */
function formatChunkDisplayChar(comp: RadicalComponent): string {
  if (comp.variant && Array.from(comp.variant).length === 1) {
    return comp.variant;
  }
  return comp.radical;
}

function formatFriendlyHanViet(comp: RadicalComponent): string {
  const hv = (comp.hanViet || '').trim();
  if (!hv) return '';
  // Title case nicely: "MỊCH" -> "Mịch", "QUAI XƯỚC" -> "Quai xước"
  const lower = hv.toLocaleLowerCase('vi');
  return lower.charAt(0).toLocaleUpperCase('vi') + lower.slice(1);
}

/**
 * Single-pass KanjiVG XML parser returning BOTH:
 *  - ordered practice strokes with kvg:type stroke names & start points
 *  - ordered radical/component chunks mapped via exact 0-based stroke indices
 */
export function parsePracticeKanjiSvg(
  xmlString: string,
  targetKanji: string,
  fallbackPrefix = 'stroke'
): ParsedPracticeKanji {
  if (!xmlString) {
    return { strokes: [], chunks: [] };
  }

  const parser = new DOMParser();
  const doc = parser.parseFromString(xmlString, 'image/svg+xml');
  const strokeGroup = doc.querySelector('g[id^="kvg:StrokePaths_"]') || doc;
  const pathElements = Array.from(strokeGroup.querySelectorAll('path[d]'));

  if (pathElements.length === 0) {
    return { strokes: [], chunks: [] };
  }

  // Extract raw stroke list and map KanjiVG 1-based SVG IDs to 0-based array indices
  const oneBasedToZeroBased = new Map<number, number>();
  const rawStrokes = pathElements.map((el, i) => {
    const id = el.getAttribute('id') || `${fallbackPrefix}-${i}`;
    const d = el.getAttribute('d') || '';
    const kvgType = readKvgType(el);
    const idMatch = id.match(/-s(\d+)$/);
    if (idMatch) {
      oneBasedToZeroBased.set(parseInt(idMatch[1], 10), i);
    } else {
      oneBasedToZeroBased.set(i + 1, i);
    }
    const pts = sampleSvgPathPoints(d, 4);
    return {
      id,
      d,
      index: i,
      startPoint: pts[0] || { x: 50, y: 50 },
      kvgType,
      strokeInfo: getStrokeTypeInfo(kvgType),
    };
  });

  // Parse structural radical decomposition from the SAME SVG XML string
  const parsed = parseKanjiVgSvgXml(xmlString, targetKanji);
  let candidateComponents = parsed.directComponents;

  // Unwrap if top-level only has 1 component that itself decomposes cleanly into >= 2 sub-components
  while (
    candidateComponents.length === 1 &&
    candidateComponents[0].subComponents &&
    candidateComponents[0].subComponents.length >= 2
  ) {
    candidateComponents = candidateComponents[0].subComponents;
  }

  const totalCount = rawStrokes.length;
  const chunks: RadicalChunk[] = [];
  const strokeChunkOwner = new Array<number>(totalCount).fill(-1);

  if (candidateComponents.length > 0) {
    candidateComponents.forEach((comp) => {
      const zeroIndices = (comp.pathIndices || [])
        .map((oneIdx) => oneBasedToZeroBased.get(oneIdx))
        .filter((z): z is number => typeof z === 'number' && z >= 0 && z < totalCount)
        .sort((a, b) => a - b);

      if (zeroIndices.length === 0) return;

      const chunkIdx = chunks.length;
      const canonical = comp.radical;
      const displayChar = formatChunkDisplayChar(comp);
      const hvFormatted = formatFriendlyHanViet(comp);

      // Give clearer label for 辶 (Sách / Quai xước) since Vietnamese learners know "Quai xước"
      const isChakuny = canonical === '辵' || displayChar === '辶' || displayChar === '⻌';
      const displayHv = isChakuny ? 'Quai xước' : hvFormatted;

      chunks.push({
        index: chunkIdx,
        char: isChakuny ? '辶' : displayChar,
        canonical,
        hanViet: displayHv,
        meaning: isChakuny ? 'Bước đi, đường xá' : getShortChunkMeaning(comp.meaning),
        positionName: comp.positionName || '',
        positionType: comp.positionType,
        isPrimaryRadical: Boolean(comp.isPrimaryRadical),
        strokeIndices: zeroIndices,
        palette: getChunkPalette(chunkIdx),
      });

      zeroIndices.forEach((sIdx) => {
        if (strokeChunkOwner[sIdx] === -1) {
          strokeChunkOwner[sIdx] = chunkIdx;
        }
      });
    });
  }

  // Fallback for single-radical / primitive kanji (e.g., 木, 日, 口, 言)
  if (chunks.length === 0) {
    const info = findRadicalInfo(targetKanji);
    const hvRaw = (info.hanViet || '').trim();
    const hv = hvRaw
      ? hvRaw.toLocaleLowerCase('vi').charAt(0).toLocaleUpperCase('vi') +
        hvRaw.toLocaleLowerCase('vi').slice(1)
      : '';
    chunks.push({
      index: 0,
      char: targetKanji,
      canonical: targetKanji,
      hanViet: hv,
      meaning: getShortChunkMeaning(info.meaning),
      positionName: '',
      positionType: 'center',
      isPrimaryRadical: true,
      strokeIndices: rawStrokes.map((s) => s.index),
      palette: getChunkPalette(0),
    });
    strokeChunkOwner.fill(0);
  } else {
    // Assign any unmapped orphan strokes to the nearest preceding chunk
    for (let i = 0; i < totalCount; i++) {
      if (strokeChunkOwner[i] === -1) {
        const nearest = i > 0 ? Math.max(0, strokeChunkOwner[i - 1]) : 0;
        strokeChunkOwner[i] = nearest;
        if (!chunks[nearest].strokeIndices.includes(i)) {
          chunks[nearest].strokeIndices.push(i);
          chunks[nearest].strokeIndices.sort((a, b) => a - b);
        }
      }
    }

    // Order chunks naturally by their FIRST stroke index so the progress strip reads left→right in writing order
    const reordered = [...chunks].sort(
      (a, b) => (a.strokeIndices[0] ?? 0) - (b.strokeIndices[0] ?? 0)
    );
    const oldToNew = new Map<number, number>();
    reordered.forEach((c, newIdx) => {
      oldToNew.set(c.index, newIdx);
      c.index = newIdx;
      c.palette = getChunkPalette(newIdx);
    });
    chunks.splice(0, chunks.length, ...reordered);
    for (let i = 0; i < totalCount; i++) {
      strokeChunkOwner[i] = oldToNew.get(strokeChunkOwner[i]) ?? 0;
    }
  }

  const strokes: PracticeStrokeMeta[] = rawStrokes.map((rs, i) => ({
    ...rs,
    chunkIndex: strokeChunkOwner[i] ?? 0,
  }));

  return { strokes, chunks };
}

/**
 * Checks if adding `justCompletedStrokeIdx` completed one or more radical chunks (handles interleaved strokes like 国 / 道).
 */
export function findNewlyCompletedChunk(
  chunks: RadicalChunk[],
  prevCompletedIndices: number[],
  justCompletedStrokeIdx: number
): RadicalChunk | null {
  if (chunks.length === 0) return null;
  const prevSet = new Set(prevCompletedIndices);
  const nextSet = new Set(prevCompletedIndices);
  nextSet.add(justCompletedStrokeIdx);

  for (const chunk of chunks) {
    if (!chunk.strokeIndices.includes(justCompletedStrokeIdx)) continue;
    const wasDone = chunk.strokeIndices.every((idx) => prevSet.has(idx));
    const isNowDone = chunk.strokeIndices.every((idx) => nextSet.has(idx));
    if (!wasDone && isNowDone) {
      return chunk;
    }
  }
  return null;
}

/**
 * Builds concise composition formula shown on completion overlay, e.g.:
 *   "紀 = 糸 (Mịch) + 己 (Kỷ)"
 */
export function formatChunkFormula(
  chunks: RadicalChunk[],
  targetKanji: string,
  isEn: boolean
): string {
  if (chunks.length < 2) return '';
  const parts = chunks.map((c) => {
    if (!isEn && c.hanViet) {
      return `${c.char} (${c.hanViet})`;
    }
    return c.char;
  });
  return `${targetKanji} = ${parts.join(' + ')}`;
}
