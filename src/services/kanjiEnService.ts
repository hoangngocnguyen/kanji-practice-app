import type { Locale } from '../i18n/types';

let meaningsEnCache: Record<string, string[]> | null = null;
let meaningsEnPromise: Promise<Record<string, string[]>> | null = null;

export function getEnglishMeaningsSync(kanji: string): string[] | undefined {
  if (!meaningsEnCache || !kanji) return undefined;
  return meaningsEnCache[kanji];
}

export function getEnglishMeaningsMapSync(): Record<string, string[]> | null {
  return meaningsEnCache;
}

export async function preloadEnglishMeanings(): Promise<Record<string, string[]>> {
  if (meaningsEnCache) return meaningsEnCache;
  if (meaningsEnPromise) return meaningsEnPromise;

  meaningsEnPromise = fetch('/data/kanji_meanings_en.json')
    .then(async (res) => {
      if (!res.ok) return {};
      const data = await res.json();
      if (data && typeof data === 'object') {
        meaningsEnCache = data as Record<string, string[]>;
        return meaningsEnCache;
      }
      return {};
    })
    .catch(() => ({}))
    .finally(() => {
      meaningsEnPromise = null;
    });

  return meaningsEnPromise;
}

export function getPrimaryEnglishMeaningSync(kanji: string): string {
  const list = getEnglishMeaningsSync(kanji);
  return list && list.length > 0 ? list[0] : '';
}

export function getLocalizedMeanings(
  kanji: string,
  viMeanings: string[] | undefined,
  locale: Locale,
  enFallback?: string[]
): string[] {
  if (locale === 'en') {
    const cached = getEnglishMeaningsSync(kanji);
    if (cached && cached.length > 0) return cached;
    if (enFallback && enFallback.length > 0) return enFallback;
    return [];
  }
  return viMeanings || [];
}
