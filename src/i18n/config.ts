export type Locale = 'vi' | 'en';

export const NAMESPACES = [
  'common',
  'nav',
  'home',
  'search',
  'kanji',
  'srs',
  'vocab',
  'settings',
  'seo',
  'auth',
  'jlpt',
  'tools',
  'social',
  'guide',
] as const;

export type AppNamespace = (typeof NAMESPACES)[number];

export const DEFAULT_NS: AppNamespace = 'common';
export const FALLBACK_LOCALE: Locale = 'vi';
export const CORE_PRELOAD_NS: readonly AppNamespace[] = ['common', 'nav', 'seo'];

export interface LocaleMeta {
  code: Locale;
  nativeName: string;
  shortLabel: string;
  brandName: string;
  urlPrefix: string;
  ogLocale: string;
  bcp47: string;
  /** Whether Sino-Vietnamese (Hán-Việt) readings and Vietnamese hints are shown for this locale. */
  showHanViet: boolean;
}

/**
 * Single registry for all supported locales.
 * To add a 3rd language later (e.g. 'ja', 'ko', 'zh'), add an entry here and create
 * src/i18n/locales/<code>/*.json namespace files.
 */
export const SUPPORTED_LOCALES: Record<Locale, LocaleMeta> = {
  vi: {
    code: 'vi',
    nativeName: 'Tiếng Việt',
    shortLabel: 'VI',
    brandName: 'Luyện Kanji Pro',
    urlPrefix: '',
    ogLocale: 'vi_VN',
    bcp47: 'vi-VN',
    showHanViet: true,
  },
  en: {
    code: 'en',
    nativeName: 'English',
    shortLabel: 'EN',
    brandName: 'KanjiFlow',
    urlPrefix: '/en',
    ogLocale: 'en_US',
    bcp47: 'en-US',
    showHanViet: false,
  },
};

export const SUPPORTED_LOCALE_CODES = Object.keys(SUPPORTED_LOCALES) as Locale[];

export function isSupportedLocale(value: unknown): value is Locale {
  return typeof value === 'string' && value in SUPPORTED_LOCALES;
}

export function getLocaleMeta(locale: Locale): LocaleMeta {
  return SUPPORTED_LOCALES[locale] ?? SUPPORTED_LOCALES[FALLBACK_LOCALE];
}

export const BRAND_NAMES: Record<Locale, string> = {
  vi: SUPPORTED_LOCALES.vi.brandName,
  en: SUPPORTED_LOCALES.en.brandName,
};

export const LOCALE_STORAGE_KEY = 'luyen_kanji_locale_v1';
export const LOCALE_PREFIX = SUPPORTED_LOCALES.en.urlPrefix;
