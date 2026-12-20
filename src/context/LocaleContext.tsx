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
import {
  BRAND_NAMES,
  LOCALE_STORAGE_KEY,
  Locale,
  detectBrowserLocale,
  isBotUserAgent,
  isEnglishPathname,
  localizePath,
  stripLocalePrefix,
} from '../i18n/types';
import { MessageKey, translate } from '../i18n/messages';

interface LocaleContextValue {
  locale: Locale;
  isEn: boolean;
  isVi: boolean;
  brandName: string;
  setLocale: (next: Locale) => void;
  toggleLocale: () => void;
  toLocalePath: (path: string) => string;
  stripPrefix: (pathname: string) => string;
  t: (key: MessageKey, vars?: Record<string, string | number>) => string;
  formatNumber: (value: number) => string;
  plural: (count: number, singular: string, pluralForm?: string, viForm?: string) => string;
}

const LocaleContext = createContext<LocaleContextValue | null>(null);

function isValidLocale(value: unknown): value is Locale {
  return value === 'vi' || value === 'en';
}

function readSavedLocale(): Locale | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(LOCALE_STORAGE_KEY);
    return isValidLocale(raw) ? raw : null;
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
  const didAutoDetectRef = useRef(false);

  // Derive active locale directly from URL prefix first, falling back to saved preference
  const urlIsEn = isEnglishPathname(location.pathname);
  const [storedLocale, setStoredLocale] = useState<Locale>(() => readSavedLocale() ?? 'vi');

  const locale: Locale = urlIsEn ? 'en' : storedLocale === 'en' && !urlIsEn ? 'vi' : 'vi';

  // Sync <html lang> whenever locale changes
  useEffect(() => {
    applyLocaleToDocument(locale);
  }, [locale]);

  // One-time browser language auto-detection on root "/" when user has no saved choice (never redirect bots)
  useEffect(() => {
    if (didAutoDetectRef.current) return;
    didAutoDetectRef.current = true;

    const saved = readSavedLocale();
    if (urlIsEn) {
      // Explicit /en visit: remember preference only if user doesn't have one yet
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

    // First-time visit to root "/" without saved choice and not a crawler
    if (location.pathname === '/' && !isBotUserAgent()) {
      const detected = detectBrowserLocale();
      if (detected === 'en') {
        writeSavedLocale('en');
        setStoredLocale('en');
        navigate(`/en${location.search}${location.hash}`, { replace: true });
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
      if (isValidLocale(e.newValue)) {
        setStoredLocale(e.newValue);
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
      if (target !== current) {
        navigate(target, { replace: false });
      }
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
    (key: MessageKey, vars?: Record<string, string | number>) => translate(locale, key, vars),
    [locale]
  );

  const formatNumber = useCallback(
    (value: number) => {
      try {
        return new Intl.NumberFormat(locale === 'en' ? 'en-US' : 'vi-VN').format(value);
      } catch {
        return String(value);
      }
    },
    [locale]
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
      isEn: locale === 'en',
      isVi: locale === 'vi',
      brandName: BRAND_NAMES[locale],
      setLocale,
      toggleLocale,
      toLocalePath,
      stripPrefix: stripLocalePrefix,
      t,
      formatNumber,
      plural,
    }),
    [locale, setLocale, toggleLocale, toLocalePath, t, formatNumber, plural]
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
