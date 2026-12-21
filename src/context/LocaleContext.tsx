import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  LOCALE_STORAGE_KEY,
  Locale,
  LocaleMeta,
  getLocaleMeta,
  isSupportedLocale,
} from '../i18n/config';
import { switchI18nLanguage, translateDotted } from '../i18n';
import {
  detectBrowserLocale,
  isBotUserAgent,
  isEnglishPathname,
  localizePath,
  stripLocalePrefix,
} from '../i18n/types';

interface LocaleContextValue {
  locale: Locale;
  localeMeta: LocaleMeta;
  isEn: boolean;
  isVi: boolean;
  /** Whether Sino-Vietnamese (Hán-Việt) data & hints are shown for the active locale */
  showHanViet: boolean;
  brandName: string;
  setLocale: (next: Locale) => void;
  toggleLocale: () => void;
  toLocalePath: (path: string) => string;
  stripPrefix: (pathname: string) => string;
  /** Legacy dotted-key helper backed by react-i18next; prefer useTranslation(ns) inside modules */
  t: (key: string, vars?: Record<string, string | number>) => string;
  formatNumber: (value: number) => string;
  formatDate: (value: Date | number | string, options?: Intl.DateTimeFormatOptions) => string;
  plural: (count: number, singular: string, pluralForm?: string, viForm?: string) => string;
}

const LocaleContext = createContext<LocaleContextValue | null>(null);

function readSavedLocale(): Locale | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(LOCALE_STORAGE_KEY);
    return isSupportedLocale(raw) ? raw : null;
  } catch {
    return null;
  }
}

function writeSavedLocale(next: Locale): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LOCALE_STORAGE_KEY, next);
  } catch {
    // ignore storage errors
  }
}

function applyLocaleToDocument(locale: Locale): void {
  if (typeof document === 'undefined') return;
  document.documentElement.lang = locale;
  document.documentElement.setAttribute('data-locale', locale);
}

export const LocaleProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { i18n } = useTranslation();
  const didAutoDetectRef = useRef(false);

  // Derive active locale directly from URL prefix first, falling back to Vietnamese root
  const urlIsEn = isEnglishPathname(location.pathname);
  const [storedLocale, setStoredLocale] = useState<Locale>(() => readSavedLocale() ?? 'vi');

  const locale: Locale = urlIsEn ? 'en' : storedLocale === 'en' && !urlIsEn ? 'vi' : 'vi';
  const localeMeta = getLocaleMeta(locale);

  // Keep <html lang> and i18next active language synchronized atomically
  useEffect(() => {
    applyLocaleToDocument(locale);
    if (i18n.language !== locale) {
      void switchI18nLanguage(locale);
    }
  }, [locale, i18n]);

  // One-time browser language auto-detection on root "/" when user has no saved choice (never redirect bots)
  useEffect(() => {
    if (didAutoDetectRef.current) return;
    didAutoDetectRef.current = true;

    const saved = readSavedLocale();
    if (urlIsEn) {
      if (!saved) {
        writeSavedLocale('en');
        setStoredLocale('en');
      }
      return;
    }

    if (saved) {
      setStoredLocale(saved);
      return;
    }

    if (location.pathname === '/' && !isBotUserAgent()) {
      const detected = detectBrowserLocale();
      if (detected === 'en') {
        writeSavedLocale('en');
        setStoredLocale('en');
        void switchI18nLanguage('en').finally(() => {
          navigate(`/en${location.search}${location.hash}`, { replace: true });
        });
      } else {
        writeSavedLocale('vi');
        setStoredLocale('vi');
      }
    }
  }, [location.pathname, location.search, location.hash, navigate, urlIsEn]);

  // Cross-tab sync
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== LOCALE_STORAGE_KEY) return;
      if (isSupportedLocale(e.newValue)) {
        setStoredLocale(e.newValue);
        void switchI18nLanguage(e.newValue);
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const setLocale = useCallback(
    (next: Locale) => {
      writeSavedLocale(next);
      setStoredLocale(next);
      applyLocaleToDocument(next);
      const target = localizePath(
        `${location.pathname}${location.search}${location.hash}`,
        next
      );
      const current = `${location.pathname}${location.search}${location.hash}`;
      void switchI18nLanguage(next).finally(() => {
        if (target !== current) {
          navigate(target, { replace: false });
        }
      });
    },
    [location.pathname, location.search, location.hash, navigate]
  );

  const toggleLocale = useCallback(() => {
    setLocale(locale === 'en' ? 'vi' : 'en');
  }, [locale, setLocale]);

  const toLocalePath = useCallback(
    (path: string) => localizePath(path, locale),
    [locale]
  );

  const t = useCallback(
    (key: string, vars?: Record<string, string | number>) => translateDotted(key, vars, locale),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [locale, i18n.language]
  );

  const formatNumber = useCallback(
    (value: number) => {
      try {
        return new Intl.NumberFormat(localeMeta.bcp47).format(value);
      } catch {
        return String(value);
      }
    },
    [localeMeta.bcp47]
  );

  const formatDate = useCallback(
    (value: Date | number | string, options?: Intl.DateTimeFormatOptions) => {
      try {
        const d = value instanceof Date ? value : new Date(value);
        return new Intl.DateTimeFormat(localeMeta.bcp47, options).format(d);
      } catch {
        return String(value);
      }
    },
    [localeMeta.bcp47]
  );

  const plural = useCallback(
    (count: number, singular: string, pluralForm?: string, viForm?: string) => {
      if (locale !== 'en') return viForm ?? singular;
      return count === 1 ? singular : pluralForm ?? `${singular}s`;
    },
    [locale]
  );

  const value = useMemo<LocaleContextValue>(
    () => ({
      locale,
      localeMeta,
      isEn: locale === 'en',
      isVi: locale === 'vi',
      showHanViet: localeMeta.showHanViet,
      brandName: localeMeta.brandName,
      setLocale,
      toggleLocale,
      toLocalePath,
      stripPrefix: stripLocalePrefix,
      t,
      formatNumber,
      formatDate,
      plural,
    }),
    [locale, localeMeta, setLocale, toggleLocale, toLocalePath, t, formatNumber, formatDate, plural]
  );

  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
};

export function useLocale(): LocaleContextValue {
  const ctx = useContext(LocaleContext);
  if (!ctx) {
    throw new Error('useLocale must be used inside LocaleProvider');
  }
  return ctx;
}
