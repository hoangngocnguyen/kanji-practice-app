import { RADICALS_LIST } from '../data/radicalsList';
import { RadicalInfo } from '../types/radical';

export const SITE_ORIGIN = 'https://luyenkanji.vercel.app';
export const PUBLIC_ROBOTS =
  'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';

export type JlptLevelLower = 'n5' | 'n4' | 'n3' | 'n2' | 'n1';
export type JlptLevelUpper = 'N5' | 'N4' | 'N3' | 'N2' | 'N1';

export const JLPT_LEVEL_LOWER_LIST: JlptLevelLower[] = ['n5', 'n4', 'n3', 'n2', 'n1'];

export interface RadicalWithSlug extends RadicalInfo {
  slug: string;
}

const HAN_CHAR_REGEX = /\p{Script=Han}/gu;

/**
 * Chuẩn hóa chuỗi tiếng Việt có dấu thành slug ASCII (vd: "NGUYỆT / NHỤC" -> "nguyet").
 */
export function normalizeVietnameseSlug(raw: string): string {
  if (!raw) return '';
  const primary = raw.split(/[\/,;()]/)[0] || raw;
  return primary
    .replace(/[đĐ]/g, 'd')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * Sinh slug duy nhất, ổn định cho toàn bộ 214 bộ thủ Khang Hy.
 * Bộ xuất hiện đầu tiên giữ nguyên tên Hán-Việt ngắn gọn (vd: "nhan", "thuy", "can"),
 * bộ trùng tên Hán-Việt tiếp theo gắn hậu tố số thứ tự (vd: "can-68").
 */
function buildRadicalSlugIndex(): {
  list: RadicalWithSlug[];
  bySlug: Map<string, RadicalWithSlug>;
  byNumber: Map<number, RadicalWithSlug>;
  byChar: Map<string, RadicalWithSlug>;
} {
  const usedSlugs = new Set<string>();
  const list: RadicalWithSlug[] = [];
  const bySlug = new Map<string, RadicalWithSlug>();
  const byNumber = new Map<number, RadicalWithSlug>();
  const byChar = new Map<string, RadicalWithSlug>();

  for (const rad of RADICALS_LIST) {
    const base = normalizeVietnameseSlug(rad.hanViet) || `bo-${rad.number}`;
    let slug = base;
    if (usedSlugs.has(slug)) {
      slug = `${base}-${rad.number}`;
    }
    usedSlugs.add(slug);

    const enriched: RadicalWithSlug = { ...rad, slug };
    list.push(enriched);
    bySlug.set(slug, enriched);
    byNumber.set(rad.number, enriched);
    byChar.set(rad.character, enriched);

    if (rad.variant) {
      const variants = rad.variant
        .split(/[,\s/]+/)
        .map((v) => v.trim())
        .filter(Boolean);
      for (const v of variants) {
        if (!byChar.has(v)) {
          byChar.set(v, enriched);
        }
      }
    }
  }

  return { list, bySlug, byNumber, byChar };
}

const RADICAL_INDEX = buildRadicalSlugIndex();

export const RADICALS_WITH_SLUG: RadicalWithSlug[] = RADICAL_INDEX.list;

export function getRadicalWithSlugByChar(char: string): RadicalWithSlug | undefined {
  if (!char) return undefined;
  return RADICAL_INDEX.byChar.get(char.trim());
}

export function getRadicalWithSlugByNumber(num: number): RadicalWithSlug | undefined {
  return RADICAL_INDEX.byNumber.get(num);
}

export function findRadicalBySlugOrParam(param?: string | null): RadicalWithSlug | undefined {
  if (!param) return undefined;
  let decoded = param.trim();
  try {
    decoded = decodeURIComponent(decoded);
  } catch {
    // Ignore malformed URI sequences
  }
  const lower = decoded.toLowerCase();

  const exactSlug = RADICAL_INDEX.bySlug.get(lower);
  if (exactSlug) return exactSlug;

  if (/^\d+$/.test(lower)) {
    const numMatch = RADICAL_INDEX.byNumber.get(Number(lower));
    if (numMatch) return numMatch;
  }

  const directChar = RADICAL_INDEX.byChar.get(decoded);
  if (directChar) return directChar;

  const normalizedSlug = normalizeVietnameseSlug(decoded);
  if (normalizedSlug && RADICAL_INDEX.bySlug.has(normalizedSlug)) {
    return RADICAL_INDEX.bySlug.get(normalizedSlug);
  }

  // Fallback for compound params like "9-nhan" or "nhan-人"
  const numPrefix = lower.match(/^(\d+)-/);
  if (numPrefix) {
    const foundByNum = RADICAL_INDEX.byNumber.get(Number(numPrefix[1]));
    if (foundByNum) return foundByNum;
  }

  const hanMatches = decoded.match(HAN_CHAR_REGEX);
  if (hanMatches && hanMatches.length > 0) {
    for (const ch of hanMatches) {
      const matched = RADICAL_INDEX.byChar.get(ch);
      if (matched) return matched;
    }
  }

  return undefined;
}

export function getRadicalCanonicalPath(radOrSlugOrChar: RadicalInfo | string | number): string {
  if (typeof radOrSlugOrChar === 'number') {
    const found = RADICAL_INDEX.byNumber.get(radOrSlugOrChar);
    return found ? `/bo-thu/${found.slug}` : '/bo-thu';
  }
  if (typeof radOrSlugOrChar === 'string') {
    const found = findRadicalBySlugOrParam(radOrSlugOrChar);
    return found ? `/bo-thu/${found.slug}` : '/bo-thu';
  }
  const found = RADICAL_INDEX.byNumber.get(radOrSlugOrChar.number);
  return found ? `/bo-thu/${found.slug}` : '/bo-thu';
}

/**
 * Tách ký tự Kanji duy nhất từ tham số URL như "休", "huu-休", "nghi-休", "%E4%BC%91".
 */
export function extractKanjiFromSlug(rawSlug?: string | null): string | null {
  if (!rawSlug) return null;
  let decoded = rawSlug.trim();
  try {
    decoded = decodeURIComponent(decoded);
  } catch {
    // Keep raw string if already decoded or malformed
  }
  const matches = decoded.match(HAN_CHAR_REGEX);
  if (!matches || matches.length === 0) return null;
  return matches[matches.length - 1] || null;
}

export function getKanjiCanonicalPath(kanji: string): string {
  const clean = Array.from((kanji || '').trim())[0] || '';
  return clean ? `/kanji/${encodeURIComponent(clean)}` : '/kanji';
}

export function getKanjiDisplayPath(kanji: string): string {
  const clean = Array.from((kanji || '').trim())[0] || '';
  return clean ? `/kanji/${clean}` : '/kanji';
}

export function getKanjiCanonicalUrl(kanji: string): string {
  return `${SITE_ORIGIN}${getKanjiCanonicalPath(kanji)}`;
}

export function normalizeJlptUpper(level?: string | null): JlptLevelUpper | null {
  if (!level) return null;
  const upper = level.trim().toUpperCase();
  if (upper === 'N5' || upper === 'N4' || upper === 'N3' || upper === 'N2' || upper === 'N1') {
    return upper;
  }
  return null;
}

export function getJlptCanonicalPath(level: string): string {
  const upper = normalizeJlptUpper(level);
  return upper ? `/jlpt/${upper.toLowerCase()}` : '/levels';
}

export function getOgImageUrl(
  target:
    | { type: 'kanji'; kanji: string }
    | { type: 'jlpt'; level: JlptLevelUpper }
    | { type: 'radical'; slug: string }
    | { type: 'radicals' }
): string {
  if (target.type === 'kanji') {
    return `${SITE_ORIGIN}/api/og?c=${encodeURIComponent(target.kanji)}`;
  }
  if (target.type === 'jlpt') {
    return `${SITE_ORIGIN}/api/og?type=jlpt&level=${encodeURIComponent(target.level)}`;
  }
  if (target.type === 'radical') {
    return `${SITE_ORIGIN}/api/og?type=radical&slug=${encodeURIComponent(target.slug)}`;
  }
  return `${SITE_ORIGIN}/api/og?type=radicals`;
}
