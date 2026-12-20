export type Locale = 'vi' | 'en';

export const LOCALE_STORAGE_KEY = 'luyen_kanji_locale_v1';

export const BRAND_NAMES: Record<Locale, string> = {
  vi: 'Luyện Kanji Pro',
  en: 'KanjiFlow',
};

export const LOCALE_PREFIX = '/en';

/**
 * Known route pairs where Vietnamese uses a localized slug and English uses an international slug.
 */
const VI_TO_EN_EXACT: Record<string, string> = {
  '/bo-thu': '/radicals',
  '/luyen-thi': '/jlpt-exams',
};

const EN_TO_VI_EXACT: Record<string, string> = {
  '/radicals': '/radicals',
  '/jlpt-exams': '/luyen-thi',
};

/**
 * Detect known search engine crawlers so auto-detection never redirects bots away from canonical URLs.
 */
export function isBotUserAgent(ua?: string): boolean {
  const agent = ua ?? (typeof navigator !== 'undefined' ? navigator.userAgent : '');
  if (!agent) return false;
  return /bot|crawl|spider|slurp|mediapartners|facebookexternalhit|whatsapp|telegram|twitterbot|linkedinbot|embedly|quora|pinterest|lighthouse|pagespeed|headlesschrome/i.test(
    agent
  );
}

/**
 * Check if a pathname belongs to the English `/en` namespace.
 */
export function isEnglishPathname(pathname: string): boolean {
  return pathname === '/en' || pathname.startsWith('/en/');
}

/**
 * Strip the `/en` prefix from a pathname so React Router route matching stays unified.
 */
export function stripLocalePrefix(pathname: string): string {
  if (pathname === '/en') return '/';
  if (pathname.startsWith('/en/')) {
    const rest = pathname.slice(3);
    return rest.startsWith('/') ? rest : `/${rest}`;
  }
  return pathname || '/';
}

/**
 * Extract pure kanji character from a VI slug like "悪-ac" or "人-nhan" for clean `/en/kanji/:char` URLs.
 */
function extractKanjiFromKanjiRoute(pathWithoutPrefix: string): string | null {
  const m = pathWithoutPrefix.match(/^\/kanji\/([^/?#]+)/);
  if (!m) return null;
  let decoded = m[1];
  try {
    decoded = decodeURIComponent(decoded);
  } catch {
    // ignore malformed sequence
  }
  const han = decoded.match(/[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/);
  return han ? han[0] : null;
}

/**
 * Convert an internal app path (e.g. "/search", "/kanji/人-nhan", "/decks/123")
 * to its canonical path for the given locale.
 */
export function localizePath(rawPath: string, locale: Locale): string {
  if (!rawPath) return locale === 'en' ? '/en' : '/';
  if (/^(https?:|mailto:|tel:|#)/i.test(rawPath)) return rawPath;

  const hashIdx = rawPath.indexOf('#');
  const hash = hashIdx >= 0 ? rawPath.slice(hashIdx) : '';
  const withoutHash = hashIdx >= 0 ? rawPath.slice(0, hashIdx) : rawPath;

  const qIdx = withoutHash.indexOf('?');
  const search = qIdx >= 0 ? withoutHash.slice(qIdx) : '';
  const barePath = stripLocalePrefix(qIdx >= 0 ? withoutHash.slice(0, qIdx) : withoutHash);

  if (locale === 'en') {
    // Clean /en/kanji/:char URLs (no Vietnamese han-viet slug)
    const kanjiChar = extractKanjiFromKanjiRoute(barePath);
    if (kanjiChar) {
      return `/en/kanji/${encodeURIComponent(kanjiChar)}${search}${hash}`;
    }
    if (VI_TO_EN_EXACT[barePath]) {
      return `/en${VI_TO_EN_EXACT[barePath]}${search}${hash}`;
    }
    if (barePath.startsWith('/bo-thu/')) {
      return `/en/radicals/${barePath.slice('/bo-thu/'.length)}${search}${hash}`;
    }
    if (barePath.startsWith('/luyen-thi/')) {
      return `/en/jlpt-exams/${barePath.slice('/luyen-thi/'.length)}${search}${hash}`;
    }
    return barePath === '/' ? `/en${search}${hash}` : `/en${barePath}${search}${hash}`;
  }

  // Switching to Vietnamese root
  if (EN_TO_VI_EXACT[barePath]) {
    return `${EN_TO_VI_EXACT[barePath]}${search}${hash}`;
  }
  if (barePath.startsWith('/jlpt-exams/')) {
    return `/luyen-thi/${barePath.slice('/jlpt-exams/'.length)}${search}${hash}`;
  }
  return `${barePath}${search}${hash}`;
}

/**
 * Determine preferred browser locale when no explicit preference is saved.
 */
export function detectBrowserLocale(): Locale {
  if (typeof navigator === 'undefined') return 'vi';
  const langs =
    Array.isArray(navigator.languages) && navigator.languages.length > 0
      ? navigator.languages
      : [navigator.language || 'vi'];

  for (const l of langs) {
    const lower = String(l || '').toLowerCase();
    if (lower.startsWith('vi')) return 'vi';
    if (lower.startsWith('en')) return 'en';
  }
  // Default international visitors to English unless Vietnamese is explicitly preferred
  return langs.some((l) => String(l || '').toLowerCase().startsWith('vi')) ? 'vi' : 'en';
}
