import { KanjiExample } from '../types/kanji';

export interface StaticCompoundItem {
  w: string;
  r: string;
  hv?: string;
  m: string;
}

export interface CleanCommonWord {
  word: string;
  reading: string;
  meaning: string;
}

let cachedCompounds: Record<string, StaticCompoundItem[]> | null = null;
let pendingPromise: Promise<Record<string, StaticCompoundItem[]>> | null = null;

/**
 * Load the clean Vietnamese compound vocabulary map once and cache it in memory.
 */
export async function loadStaticCompounds(): Promise<Record<string, StaticCompoundItem[]>> {
  if (cachedCompounds) return cachedCompounds;
  if (!pendingPromise) {
    pendingPromise = fetch('/data/kanji_compounds_static.json')
      .then((res) => (res.ok ? res.json() : {}))
      .then((data) => {
        cachedCompounds = (data && typeof data === 'object' ? data : {}) as Record<
          string,
          StaticCompoundItem[]
        >;
        return cachedCompounds;
      })
      .catch(() => {
        cachedCompounds = {};
        return cachedCompounds;
      });
  }
  return pendingPromise;
}

/**
 * Convert Hiragana characters to Katakana so all On'yomi readings display uniformly.
 */
export function toKatakana(raw: string): string {
  return raw.replace(/[\u3041-\u3096]/g, (ch) =>
    String.fromCharCode(ch.charCodeAt(0) + 0x60)
  );
}

/**
 * Normalize and deduplicate a list of On'yomi readings into Katakana.
 */
export function formatOnReadings(readings?: string[]): string {
  if (!readings || readings.length === 0) return '—';
  const cleaned = Array.from(
    new Set(
      readings
        .map((r) => toKatakana(r.trim()))
        .filter((r) => r && !r.includes('Tra Mazii') && !r.startsWith('Đang cập nhật'))
    )
  );
  return cleaned.length > 0 ? cleaned.join(', ') : '—';
}

export function formatKunReadings(readings?: string[]): string {
  if (!readings || readings.length === 0) return '—';
  const cleaned = Array.from(
    new Set(
      readings
        .map((r) => r.trim())
        .filter((r) => r && !r.includes('Tra Mazii') && !r.startsWith('Đang cập nhật'))
    )
  );
  return cleaned.length > 0 ? cleaned.join(', ') : '—';
}

function shortenVietnameseMeaning(raw: string): string {
  if (!raw) return '';
  const firstClause = raw
    .split(/[;|]/)[0]
    .replace(/\([^)]*\)/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!firstClause) return raw.trim();
  const short = firstClause.length > 38 ? `${firstClause.slice(0, 36).trim()}…` : firstClause;
  return short.charAt(0).toUpperCase() + short.slice(1);
}

function looksLikeEnglishOnly(text: string): boolean {
  const trimmed = text.trim();
  if (!trimmed) return true;
  // Contains Vietnamese diacritics -> definitely Vietnamese
  if (/[àáảãạăằắẳẵặâầấẩẫậèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵđ]/i.test(trimmed)) {
    return false;
  }
  // Reject obvious English dictionary glosses (parenthetical articles, multi-word ASCII prose, etc.)
  if (/^\((an?|the|to|esp\.?)\)/i.test(trimmed)) return true;
  if (/\b(the|and|for|with|from|that|this|sorry|being|covered|prevention|act of|society|party|epileptic|advent)\b/i.test(trimmed)) {
    return true;
  }
  const words = trimmed.split(/\s+/);
  return words.length >= 2 && /^[a-zA-Z0-9\s,;:'"()./-]+$/.test(trimmed);
}

/**
 * Return up to `limit` clean, short, common example words for a Kanji.
 * In Vietnamese mode, prioritizes curated JP-VI static compounds and drops
 * overly long legal/rare entries or leaked English definitions.
 */
export function getCleanCommonWords(
  char: string,
  staticMap: Record<string, StaticCompoundItem[]>,
  fallbackExamples: KanjiExample[] | undefined,
  isEn: boolean,
  limit = 3
): CleanCommonWord[] {
  const out: CleanCommonWord[] = [];
  const seenWords = new Set<string>();

  if (!isEn) {
    const staticItems = staticMap[char] || [];
    for (const item of staticItems) {
      if (out.length >= limit) break;
      const word = (item.w || '').trim();
      const reading = (item.r || '').trim();
      const meaning = shortenVietnameseMeaning(item.m || '');
      if (!word || word.length > 6 || !meaning || seenWords.has(word)) continue;
      seenWords.add(word);
      out.push({ word, reading, meaning });
    }

    if (out.length < limit && fallbackExamples && fallbackExamples.length > 0) {
      for (const ex of fallbackExamples) {
        if (out.length >= limit) break;
        const word = (ex.word || '').trim();
        const reading = (ex.reading || '').trim();
        const rawMeaning = (ex.meaning || '').trim();
        if (
          !word ||
          word.length > 6 ||
          seenWords.has(word) ||
          !rawMeaning ||
          looksLikeEnglishOnly(rawMeaning)
        ) {
          continue;
        }
        seenWords.add(word);
        out.push({
          word,
          reading,
          meaning: shortenVietnameseMeaning(rawMeaning),
        });
      }
    }
    return out;
  }

  // English mode
  if (fallbackExamples && fallbackExamples.length > 0) {
    for (const ex of fallbackExamples) {
      if (out.length >= limit) break;
      const word = (ex.word || '').trim();
      if (!word || word.length > 6 || seenWords.has(word)) continue;
      seenWords.add(word);
      const raw = (ex.meaning || '').split(/[;|]/)[0].trim();
      const meaning = raw.length > 38 ? `${raw.slice(0, 36).trim()}…` : raw;
      out.push({ word, reading: (ex.reading || '').trim(), meaning });
    }
  }
  return out;
}
