import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import resourcesToBackend from 'i18next-resources-to-backend';
import {
  AppNamespace,
  CORE_PRELOAD_NS,
  DEFAULT_NS,
  FALLBACK_LOCALE,
  LOCALE_STORAGE_KEY,
  Locale,
  NAMESPACES,
  SUPPORTED_LOCALE_CODES,
  isSupportedLocale,
} from './config';
import { isEnglishPathname } from './types';

function detectInitialLocale(): Locale {
  if (typeof window === 'undefined') return FALLBACK_LOCALE;
  if (isEnglishPathname(window.location.pathname)) return 'en';
  try {
    const saved = window.localStorage.getItem(LOCALE_STORAGE_KEY);
    if (isSupportedLocale(saved) && saved === 'vi') return 'vi';
  } catch {
    // ignore storage access errors
  }
  return FALLBACK_LOCALE;
}

let initPromise: Promise<void> | null = null;

/**
 * Initialize i18next with lazy-loaded per-module JSON namespaces via Vite dynamic import.
 * Vite splits each JSON into an independent chunk that Workbox also precaches for offline PWA use.
 */
i18n
  .use(initReactI18next)
  .use(
    resourcesToBackend(
      (language: string, namespace: string) =>
        import(`./locales/${language}/${namespace}.json`)
    )
  );

export function initI18n(): Promise<void> {
  if (initPromise) return initPromise;

  const initialLng = detectInitialLocale();

  initPromise = i18n
    .init({
      lng: initialLng,
      fallbackLng: FALLBACK_LOCALE,
      supportedLngs: SUPPORTED_LOCALE_CODES,
      ns: [...CORE_PRELOAD_NS],
      defaultNS: DEFAULT_NS,
      fallbackNS: DEFAULT_NS,
      load: 'languageOnly',
      interpolation: {
        escapeValue: false, // React already escapes values safely
      },
      react: {
        useSuspense: false,
      },
      partialBundledLanguages: true,
      returnNull: false,
      returnEmptyString: false,
    })
    .then(async () => {
      // Ensure core namespaces are ready before first render to avoid key flashes
      await i18n.loadNamespaces([...CORE_PRELOAD_NS]);
    });

  return initPromise;
}

/**
 * Preload namespaces for a target language before switching so UI updates atomically without flickering keys.
 */
export async function switchI18nLanguage(next: Locale): Promise<void> {
  if (!i18n.isInitialized) {
    await initI18n();
  }
  const loadedNs = new Set<string>(CORE_PRELOAD_NS);
  const store = i18n.store?.data;
  if (store) {
    for (const lng of Object.keys(store)) {
      for (const ns of Object.keys(store[lng] || {})) {
        if ((NAMESPACES as readonly string[]).includes(ns)) {
          loadedNs.add(ns);
        }
      }
    }
  }
  const missingNs = Array.from(loadedNs).filter((ns) => !i18n.hasResourceBundle(next, ns));
  if (missingNs.length > 0) {
    await i18n.reloadResources([next], missingNs);
  }
  if (i18n.language !== next) {
    await i18n.changeLanguage(next);
  }
}

/**
 * Preload specific namespaces in the background (e.g. when hovering nav or entering a route).
 */
export function preloadNamespaces(ns: AppNamespace | AppNamespace[], lng?: Locale): Promise<void> {
  if (!i18n.isInitialized) return Promise.resolve();
  const list = Array.isArray(ns) ? ns : [ns];
  if (lng) {
    return Promise.all(
      list.map((name) => i18n.reloadResources([lng], [name]))
    ).then(() => undefined);
  }
  return i18n.loadNamespaces(list);
}

/**
 * Translate a dotted key like "common.save" or "seo.homeTitle" using i18next.
 * Useful outside React hooks (e.g. metadata helpers) and during gradual migration.
 */
export function translateDotted(
  key: string,
  vars?: Record<string, string | number>,
  lng?: Locale
): string {
  const translate = i18n.t.bind(i18n) as (
    k: string,
    opts?: Record<string, unknown>
  ) => string;
  const dot = key.indexOf('.');
  if (dot > 0) {
    const maybeNs = key.slice(0, dot);
    const rest = key.slice(dot + 1);
    if (maybeNs === 'header') {
      return String(translate(`header.${rest}`, { ns: 'nav', lng, ...(vars ?? {}) }));
    }
    if ((NAMESPACES as readonly string[]).includes(maybeNs)) {
      return String(translate(rest, { ns: maybeNs, lng, ...(vars ?? {}) }));
    }
  }
  return String(translate(key, { lng, ...(vars ?? {}) }));
}

export default i18n;
