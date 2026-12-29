export type DictViShardKey =
  | 'a'
  | 'ka'
  | 'sa'
  | 'ta'
  | 'na'
  | 'ha'
  | 'ma'
  | 'ya'
  | 'ra'
  | 'wa'
  | 'other';

/**
 * Compact tuple format stored inside each shard JSON:
 * [shortVi, sensesVi?]
 * Keyed by `${word}|${reading}`.
 */
export type DictViOverlayTuple = [string] | [string, string[]];

export type DictViShardData = Record<string, DictViOverlayTuple>;

export interface DictViManifest {
  version: number;
  updatedAt: string;
  total: number;
  shards: Partial<Record<DictViShardKey, number>>;
}

const KATAKANA_TO_HIRAGANA_OFFSET = 0x60;

function firstCharToHiragana(input: string): string {
  const clean = String(input || '').trim();
  if (!clean) return '';
  const code = clean.charCodeAt(0);
  if (code >= 0x30a1 && code <= 0x30f6) {
    return String.fromCharCode(code - KATAKANA_TO_HIRAGANA_OFFSET);
  }
  return clean[0];
}

/**
 * Maps a Japanese word's reading (or word fallback) to one of 11 deterministic Gojuon row shards.
 * Keeps static files compact and allows lazy-loading only the needed shard per lookup.
 */
export function getDictViShardKey(readingOrWord: string): DictViShardKey {
  const ch = firstCharToHiragana(readingOrWord);
  if (!ch) return 'other';

  if ('あいうえおぁぃぅぇぉゔ'.includes(ch)) return 'a';
  if ('かきくけこがぎぐげご'.includes(ch)) return 'ka';
  if ('さしすせそざじずぜぞ'.includes(ch)) return 'sa';
  if ('たちつてとだぢづでどっ'.includes(ch)) return 'ta';
  if ('なにぬねの'.includes(ch)) return 'na';
  if ('はひふへほばびぶべぼぱぴぷぺぽ'.includes(ch)) return 'ha';
  if ('まみむめも'.includes(ch)) return 'ma';
  if ('やゆよゃゅょ'.includes(ch)) return 'ya';
  if ('らりるれろ'.includes(ch)) return 'ra';
  if ('わゐゑをんゎ'.includes(ch)) return 'wa';
  return 'other';
}

export function isWikipediaJunkSense(partsOfSpeech?: string[], glosses?: string[]): boolean {
  if (Array.isArray(partsOfSpeech)) {
    for (const pos of partsOfSpeech) {
      if (/wikipedia\s+definition/i.test(String(pos || ''))) {
        return true;
      }
    }
  }
  if (Array.isArray(glosses) && glosses.length > 0) {
    const first = String(glosses[0] || '').trim();
    if (/^wikipedia\s+definition$/i.test(first)) return true;
  }
  return false;
}
