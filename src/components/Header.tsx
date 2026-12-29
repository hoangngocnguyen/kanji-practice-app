import React, { useDeferredValue, useEffect, useRef, useState } from 'react';
import {
  Settings,
  Menu,
  LogIn,
  User,
  Globe,
  RefreshCw,
  Eye,
  LogOut,
  Users,
  ExternalLink,
  Search,
  X,
  PenLine,
  Bell,
  Sun,
  Moon,
  Monitor,
} from 'lucide-react';
import { useLocation, NavLink, useNavigate, useSearchParams } from 'react-router-dom';
import { useKanji } from '../context/KanjiContext';
import { useAuth } from '../context/AuthContext';
import { useDecks } from '../context/DeckContext';
import { useNotifications } from '../context/NotificationContext';
import { useTheme } from '../context/ThemeContext';
import { useTranslation } from 'react-i18next';
import { useLocale } from '../context/LocaleContext';
import { FollowListModal } from './auth/FollowListModal';
import { HeaderStreakControl } from './HeaderStreakControl';
import { HandwritingSearchModal } from './HandwritingSearchModal';
import { NotificationListView } from './NotificationListView';
import {
  AutocompleteItem,
  SearchAutocompleteDropdown,
} from './SearchAutocompleteDropdown';
import { SearchHistoryDropdown } from './SearchHistoryDropdown';
import {
  DictionaryWordEntry,
  LocalDictionaryCorpus,
  buildQuickKanjiSuggestions,
  fetchOnlineDictionaryWords,
  loadLocalDictionaryCorpus,
  mergeLocalAndOnlineWords,
  searchLocalWords,
} from '../services/dictionaryService';
import {
  getOverlayViTranslationSync,
  makeDictWordKey,
  subscribeViTranslations,
  translateMissingWordsToVi,
} from '../services/dictViOverlayService';
import { KanjiSearchDocument } from '../services/kanjiReverseSearchService';
import {
  SearchHistoryItem,
  getSearchHistoryUrl,
  useSearchHistory,
} from '../services/searchHistoryService';

interface HeaderProps {
  onOpenMobileMenu?: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onOpenMobileMenu }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { setIsSettingsOpen } = useKanji();
  const {
    user,
    displayName,
    avatarUrl,
    avatarInitials,
    openAuthModal,
    logout,
    supabaseEnabled,
  } = useAuth();
  const {
    isSyncing,
    hasUnsyncedChanges,
    triggerAnkiSync,
    openCloudInspector,
  } = useDecks();
  const { unreadCount, refreshNotifications } = useNotifications();
  const { mode: themeMode, cycleMode: cycleThemeMode } = useTheme();
  const { locale, showHanViet, toggleLocale, toLocalePath } = useLocale();
  const { t } = useTranslation(['nav', 'common']);

  const [searchParams] = useSearchParams();
  const [headerSearchQuery, setHeaderSearchQuery] = useState<string>(() =>
    location.pathname === '/search' ? searchParams.get('q') || '' : ''
  );
  const [isMobileSearchOpen, setIsMobileSearchOpen] = useState<boolean>(false);
  const mobileSearchInputRef = useRef<HTMLInputElement | null>(null);
  const desktopSearchRef = useRef<HTMLFormElement | null>(null);
  const mobileSearchBoxRef = useRef<HTMLDivElement | null>(null);

  // Lazy unified dictionary autocomplete state
  const [dictCorpus, setDictCorpus] = useState<LocalDictionaryCorpus | null>(null);
  const [isSearchFocused, setIsSearchFocused] = useState<boolean>(false);
  const [onlineSuggestState, setOnlineSuggestState] = useState<{
    key: string;
    items: DictionaryWordEntry[];
  }>({ key: '', items: [] });
  const [isLoadingOnlineSuggest, setIsLoadingOnlineSuggest] = useState<boolean>(false);
  const [translatingSuggestKeys, setTranslatingSuggestKeys] = useState<Set<string>>(
    () => new Set()
  );

  useEffect(() => {
    return subscribeViTranslations(() => {
      setOnlineSuggestState((prev) => {
        if (!prev.items.length) return prev;
        let changed = false;
        const nextItems = prev.items.map((entry) => {
          if (entry.meaningsVi.length > 0) return entry;
          const hit = getOverlayViTranslationSync(entry.word, entry.reading);
          if (!hit) return entry;
          changed = true;
          return {
            ...entry,
            source: 'hybrid' as const,
            meaningsVi: [hit.shortVi],
            sensesVi: hit.sensesVi,
            viSource: hit.source,
          };
        });
        return changed ? { ...prev, items: nextItems } : prev;
      });
    });
  }, []);
  const [activeSuggestIdx, setActiveSuggestIdx] = useState<number>(-1);
  const corpusRequestedRef = useRef<boolean>(false);
  const deferredHeaderQuery = useDeferredValue(headerSearchQuery);
  const {
    items: searchHistory,
    recordItem: recordSearchHistory,
    removeItem: removeSearchHistory,
    clearAll: clearSearchHistory,
  } = useSearchHistory();

  const [isAvatarMenuOpen, setIsAvatarMenuOpen] = useState(false);
  const [avatarMenuTab, setAvatarMenuTab] = useState<'account' | 'notifications'>('account');
  const [isBellPopoverOpen, setIsBellPopoverOpen] = useState(false);
  const [isFindBuddiesOpen, setIsFindBuddiesOpen] = useState(false);
  const [isHandwritingOpen, setIsHandwritingOpen] = useState(false);
  const [avatarLoadError, setAvatarLoadError] = useState(false);
  const menuContainerRef = useRef<HTMLDivElement | null>(null);
  const bellContainerRef = useRef<HTMLDivElement | null>(null);

  const ensureCorpusLoaded = () => {
    if (corpusRequestedRef.current) return;
    corpusRequestedRef.current = true;
    loadLocalDictionaryCorpus()
      .then((c) => setDictCorpus(c))
      .catch(() => {
        corpusRequestedRef.current = false;
      });
  };

  useEffect(() => {
    setAvatarLoadError(false);
  }, [avatarUrl]);

  // Close dropdowns & mobile search on route change, sync search query on /search
  useEffect(() => {
    setIsAvatarMenuOpen(false);
    setIsBellPopoverOpen(false);
    setIsMobileSearchOpen(false);
    setIsSearchFocused(false);
    setActiveSuggestIdx(-1);
    if (location.pathname === '/search') {
      setHeaderSearchQuery(searchParams.get('q') || '');
    }
  }, [location.pathname, searchParams]);

  // Focus mobile search input when expanded
  useEffect(() => {
    if (isMobileSearchOpen) {
      ensureCorpusLoaded();
      setIsSearchFocused(true);
      mobileSearchInputRef.current?.focus();
    }
  }, [isMobileSearchOpen]);

  // Debounced online enrichment for header autocomplete
  useEffect(() => {
    const trimmed = headerSearchQuery.trim();
    if ((!isSearchFocused && !isMobileSearchOpen) || trimmed.length < 2 || !dictCorpus) {
      setIsLoadingOnlineSuggest(false);
      setTranslatingSuggestKeys(new Set());
      return;
    }

    const controller = new AbortController();
    const lang: 'vi' | 'en' = showHanViet ? 'vi' : 'en';
    const timer = window.setTimeout(() => {
      setIsLoadingOnlineSuggest(true);
      fetchOnlineDictionaryWords(trimmed, controller.signal, lang)
        .then((items) => {
          if (controller.signal.aborted) return;
          const local = searchLocalWords(dictCorpus, trimmed, 6);
          const merged = mergeLocalAndOnlineWords(local, items, dictCorpus, trimmed).slice(0, 5);
          setOnlineSuggestState({ key: trimmed, items: merged });

          if (showHanViet) {
            const missing = merged.filter(
              (entry) => entry.meaningsVi.length === 0 && entry.sensesEn.length > 0
            );
            if (missing.length > 0) {
              const missingKeys = new Set(missing.map((m) => makeDictWordKey(m.word, m.reading)));
              setTranslatingSuggestKeys(missingKeys);
              translateMissingWordsToVi(
                missing.map((m) => ({
                  word: m.word,
                  reading: m.reading,
                  hanViet: m.hanViet,
                  jlpt: m.jlpt,
                  senses: m.sensesEn.map((s) => ({
                    glosses: s.glosses,
                    partsOfSpeech: s.partsOfSpeech,
                  })),
                })),
                controller.signal
              )
                .then((translated) => {
                  if (controller.signal.aborted) return;
                  if (Object.keys(translated).length > 0) {
                    const refreshed = mergeLocalAndOnlineWords(
                      local,
                      items,
                      dictCorpus,
                      trimmed
                    ).slice(0, 5);
                    setOnlineSuggestState({ key: trimmed, items: refreshed });
                  }
                })
                .finally(() => {
                  if (!controller.signal.aborted) setTranslatingSuggestKeys(new Set());
                });
            } else {
              setTranslatingSuggestKeys(new Set());
            }
          }
        })
        .catch(() => {
          if (!controller.signal.aborted) {
            setOnlineSuggestState({ key: trimmed, items: [] });
            setTranslatingSuggestKeys(new Set());
          }
        })
        .finally(() => {
          if (!controller.signal.aborted) setIsLoadingOnlineSuggest(false);
        });
    }, 260);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
      setIsLoadingOnlineSuggest(false);
      setTranslatingSuggestKeys(new Set());
    };
  }, [headerSearchQuery, isSearchFocused, isMobileSearchOpen, dictCorpus, showHanViet]);

  // Build grouped autocomplete suggestions (Words + Kanji, deferred for 0-lag typing)
  const autocompleteItems = React.useMemo<AutocompleteItem[]>(() => {
    const trimmed = deferredHeaderQuery.trim();
    if (!trimmed || !dictCorpus) return [];
    const matchingOnline =
      onlineSuggestState.key === trimmed ? onlineSuggestState.items : [];
    const wordList =
      matchingOnline.length > 0
        ? matchingOnline.slice(0, 4)
        : searchLocalWords(dictCorpus, trimmed, 4);
    const kanjiList: KanjiSearchDocument[] = buildQuickKanjiSuggestions(dictCorpus, trimmed, 3);
    return [
      ...wordList.map((entry): AutocompleteItem => ({ kind: 'word', entry })),
      ...kanjiList.map((doc): AutocompleteItem => ({ kind: 'kanji', doc })),
    ];
  }, [deferredHeaderQuery, dictCorpus, onlineSuggestState]);

  useEffect(() => {
    setActiveSuggestIdx(-1);
  }, [headerSearchQuery]);

  const visibleHeaderHistory = React.useMemo(
    () => searchHistory.slice(0, 8),
    [searchHistory]
  );

  const hasQueryText = headerSearchQuery.trim().length > 0;
  const showDesktopDropdown = isSearchFocused && hasQueryText;
  const showDesktopHistory =
    isSearchFocused && !hasQueryText && visibleHeaderHistory.length > 0;
  const showMobileDropdown = isMobileSearchOpen && hasQueryText;
  const showMobileHistory =
    isMobileSearchOpen && !hasQueryText && visibleHeaderHistory.length > 0;

  // Close search autocomplete on outside click
  useEffect(() => {
    if (!isSearchFocused) return;
    const onPointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        desktopSearchRef.current &&
        !desktopSearchRef.current.contains(target) &&
        (!mobileSearchBoxRef.current || !mobileSearchBoxRef.current.contains(target))
      ) {
        setIsSearchFocused(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    return () => document.removeEventListener('mousedown', onPointerDown);
  }, [isSearchFocused]);

  const handleSelectHistoryItem = (item: SearchHistoryItem) => {
    setIsSearchFocused(false);
    setIsMobileSearchOpen(false);
    setActiveSuggestIdx(-1);
    setHeaderSearchQuery(item.label);
    recordSearchHistory(item);
    navigate(getSearchHistoryUrl(item));
  };

  const handleSelectSuggestion = (item: AutocompleteItem) => {
    setIsSearchFocused(false);
    setIsMobileSearchOpen(false);
    setActiveSuggestIdx(-1);
    if (item.kind === 'word') {
      const e = item.entry;
      const pick = `${e.word}|${e.reading}`;
      const subtext = [
        e.hanViet,
        e.meaningsVi[0] || e.sensesEn[0]?.glosses.slice(0, 2).join(', ') || '',
      ]
        .filter(Boolean)
        .join(' · ');
      recordSearchHistory({
        type: 'word',
        label: e.word,
        reading: e.reading,
        subtext,
        pick,
      });
      setHeaderSearchQuery(e.word);
      const conjParams = e.matchedConjugation
        ? `&conj=${encodeURIComponent(e.matchedConjugation.formId)}&qorig=${encodeURIComponent(e.matchedConjugation.query)}`
        : '';
      navigate(
        toLocalePath(
          `/search?q=${encodeURIComponent(e.word)}&mode=vocab&pick=${encodeURIComponent(pick)}${conjParams}`
        )
      );
    } else {
      const d = item.doc;
      const subtext = !showHanViet
        ? (d.meaningsEn || []).slice(0, 2).join(', ')
        : [d.hanViet, (d.meanings || []).slice(0, 2).join(', ')].filter(Boolean).join(' · ');
      recordSearchHistory({
        type: 'kanji',
        label: d.kanji,
        subtext,
      });
      setHeaderSearchQuery(d.kanji);
      navigate(toLocalePath(`/search?q=${encodeURIComponent(d.kanji)}&mode=kanji`));
    }
  };

  const handleHeaderSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (hasQueryText && activeSuggestIdx >= 0 && autocompleteItems[activeSuggestIdx]) {
      handleSelectSuggestion(autocompleteItems[activeSuggestIdx]);
      return;
    }
    if (!hasQueryText && activeSuggestIdx >= 0 && visibleHeaderHistory[activeSuggestIdx]) {
      handleSelectHistoryItem(visibleHeaderHistory[activeSuggestIdx]);
      return;
    }
    const trimmed = headerSearchQuery.trim();
    setIsSearchFocused(false);
    setIsMobileSearchOpen(false);
    setActiveSuggestIdx(-1);
    if (trimmed) {
      recordSearchHistory({ type: 'query', label: trimmed });
      navigate(toLocalePath(`/search?q=${encodeURIComponent(trimmed)}`));
    } else {
      navigate(toLocalePath('/search'));
    }
  };

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>, isMobile = false) => {
    if (e.key === 'Escape') {
      if (isMobile) setIsMobileSearchOpen(false);
      setIsSearchFocused(false);
      setActiveSuggestIdx(-1);
      return;
    }
    const activeCount = hasQueryText
      ? autocompleteItems.length
      : visibleHeaderHistory.length;
    if (activeCount === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveSuggestIdx((prev) => (prev + 1) % activeCount);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveSuggestIdx((prev) => (prev <= 0 ? activeCount - 1 : prev - 1));
    }
  };

  // Close dropdowns on outside click or Escape
  useEffect(() => {
    if (!isAvatarMenuOpen && !isBellPopoverOpen) return;
    const handlePointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (menuContainerRef.current && !menuContainerRef.current.contains(target)) {
        setIsAvatarMenuOpen(false);
      }
      if (bellContainerRef.current && !bellContainerRef.current.contains(target)) {
        setIsBellPopoverOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsAvatarMenuOpen(false);
        setIsBellPopoverOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isAvatarMenuOpen, isBellPopoverOpen]);

  return (
    <>
      <header className="sticky top-0 z-40 bg-white/95 dark:bg-[#131c2e] backdrop-blur-md border-b border-slate-200/90 dark:border-slate-700/80 shadow-xs print:hidden">
        <div className="w-full px-3 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-2 sm:gap-3">
          {/* Left: Mobile Menu Toggle & Brand Logo (min-w-0 flex-1 without shrink-0 so it never collides on small phones) */}
          <div className="flex items-center gap-2 sm:gap-3.5 min-w-0 flex-1 md:flex-initial md:shrink-0">
            {onOpenMobileMenu && (
              <button
                type="button"
                onClick={onOpenMobileMenu}
                className="md:hidden p-2 text-teal-800 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/50 border border-teal-200/80 dark:border-teal-800/70 rounded-xl transition-all cursor-pointer min-h-[38px] min-w-[38px] flex items-center justify-center shrink-0 active:scale-95"
                title={t('openMenu')}
                aria-label={t('openMenu')}
              >
                <Menu className="w-5 h-5 text-teal-700 dark:text-teal-400" />
              </button>
            )}

            {/* Brand Logo & Web Name */}
            <NavLink
              to={toLocalePath('/')}
              end
              className="flex items-center gap-2 sm:gap-2.5 min-w-0 group"
              title={t('home')}
            >
              <div className="w-8 h-8 sm:w-10 sm:h-10 shrink-0 rounded-xl bg-gradient-to-br from-emerald-600 via-teal-600 to-teal-800 flex items-center justify-center text-white shadow-md shadow-teal-900/15 ring-1 ring-emerald-400/30 group-hover:scale-105 transition-transform">
                <span className="font-kanji font-black text-base sm:text-xl leading-none">
                  漢
                </span>
              </div>
              <div className="flex flex-col min-w-0">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="font-black text-slate-900 dark:text-slate-100 text-sm sm:text-lg tracking-tight truncate">
                    {t('brandShort')}
                  </span>
                  {showHanViet && (
                    <span className="hidden sm:inline-block text-[10px] font-bold px-1.5 py-0.2 rounded bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-400 border border-teal-200 dark:border-teal-800/70 shrink-0">
                      Pro
                    </span>
                  )}
                </div>
                <p className="hidden sm:block text-[11px] text-slate-500 dark:text-slate-400 -mt-0.5 truncate">
                  {t('brandTagline')}
                </p>
              </div>
            </NavLink>
          </div>

          {/* Center (Desktop): Inline Omnibox Search (Vocab / Kanji / Romaji / Meaning) */}
          <form
            ref={desktopSearchRef}
            onSubmit={handleHeaderSearchSubmit}
            className="hidden md:flex items-center flex-1 max-w-md mx-2 lg:mx-4"
            role="search"
            aria-label={t('header.searchAria')}
          >
            <div className="relative w-full flex items-center">
              <Search className="w-4 h-4 absolute left-3 text-slate-400 pointer-events-none" />
              <input
                type="text"
                value={headerSearchQuery}
                onFocus={() => {
                  ensureCorpusLoaded();
                  setIsSearchFocused(true);
                }}
                onChange={(e) => {
                  ensureCorpusLoaded();
                  setHeaderSearchQuery(e.target.value);
                  setIsSearchFocused(true);
                }}
                onKeyDown={(e) => handleSearchKeyDown(e, false)}
                placeholder={t('header.searchPlaceholder')}
                aria-label={t('header.searchPlaceholder')}
                autoComplete="off"
                className="w-full h-9 pl-9 pr-24 text-xs bg-slate-100/80 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 focus:bg-white dark:focus:bg-slate-900 text-slate-800 dark:text-slate-100 rounded-xl border border-slate-200/90 dark:border-slate-700/80 focus:outline-none focus:ring-2 focus:ring-teal-700/20 focus:border-teal-700 transition-all"
              />
              <div className="absolute right-1 flex items-center gap-0.5">
                {headerSearchQuery && (
                  <button
                    type="button"
                    onClick={() => {
                      setHeaderSearchQuery('');
                      setActiveSuggestIdx(-1);
                    }}
                    className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-lg cursor-pointer"
                    title={t('header.clearQuery')}
                    aria-label={t('header.clearQuery')}
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setIsHandwritingOpen(true)}
                  className="p-1.5 text-slate-500 dark:text-slate-400 hover:text-teal-800 dark:hover:text-teal-300 hover:bg-teal-50 dark:hover:bg-teal-950/60 rounded-lg transition-colors cursor-pointer flex items-center justify-center"
                  title={t('header.handwritingTitle')}
                  aria-label={t('header.handwritingTitle')}
                >
                  <PenLine className="w-3.5 h-3.5" />
                </button>
                <button
                  type="submit"
                  className="p-1.5 text-teal-700 dark:text-teal-400 hover:bg-teal-50 dark:hover:bg-teal-950/60 rounded-lg transition-colors cursor-pointer flex items-center justify-center"
                  title={t('header.goToDictionary')}
                  aria-label={t('common:search')}
                >
                  <Search className="w-4 h-4" />
                </button>
              </div>

              {showDesktopHistory && (
                <SearchHistoryDropdown
                  items={searchHistory}
                  selectedIndex={activeSuggestIdx}
                  onSelect={handleSelectHistoryItem}
                  onHoverIndex={setActiveSuggestIdx}
                  onRemove={(id) => {
                    removeSearchHistory(id);
                    setActiveSuggestIdx(-1);
                  }}
                  onClearAll={() => {
                    clearSearchHistory();
                    setActiveSuggestIdx(-1);
                  }}
                  className="absolute left-0 right-0 top-full mt-1.5"
                />
              )}

              {showDesktopDropdown && (
                <SearchAutocompleteDropdown
                  query={headerSearchQuery}
                  items={autocompleteItems}
                  selectedIndex={activeSuggestIdx}
                  isLoadingOnline={isLoadingOnlineSuggest}
                  translatingKeys={translatingSuggestKeys}
                  onSelect={handleSelectSuggestion}
                  onHoverIndex={setActiveSuggestIdx}
                  onSubmitRaw={() => {
                    const trimmed = headerSearchQuery.trim();
                    setIsSearchFocused(false);
                    if (trimmed) {
                      recordSearchHistory({ type: 'query', label: trimmed });
                      navigate(toLocalePath(`/search?q=${encodeURIComponent(trimmed)}`));
                    }
                  }}
                  className="absolute left-0 right-0 top-full mt-1.5"
                />
              )}
            </div>
          </form>

          {/* Right: Mobile Search Toggle / Streak / Bell (Desktop) / Auth / Avatar Dropdown / Settings */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Mobile Magnifying Glass Search Button */}
            <button
              type="button"
              onClick={() => setIsMobileSearchOpen((prev) => !prev)}
              className={`md:hidden inline-flex p-2 min-h-[38px] min-w-[38px] items-center justify-center rounded-xl border transition-all cursor-pointer active:scale-95 shrink-0 ${
                isMobileSearchOpen || location.pathname === '/search'
                  ? 'bg-teal-700 text-white border-teal-800'
                  : 'text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border-slate-200/90 dark:border-slate-700/80'
              }`}
              title={t('header.openSearchTitle')}
              aria-label={t('header.openSearch')}
              aria-expanded={isMobileSearchOpen}
            >
              {isMobileSearchOpen ? (
                <X className="w-4 h-4 shrink-0" />
              ) : (
                <Search className="w-4 h-4 shrink-0" />
              )}
            </button>

            {/* Quick Language Switcher (VI / EN) - Desktop only; mobile uses Settings */}
            <button
              type="button"
              onClick={toggleLocale}
              className="hidden md:inline-flex h-[36px] px-2.5 items-center justify-center rounded-xl border border-slate-200/90 dark:border-slate-700/80 bg-slate-100/90 dark:bg-slate-800 hover:bg-slate-200/80 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-extrabold tracking-wide transition-all cursor-pointer active:scale-95 shrink-0"
              title={t('common:switchLangTitle')}
              aria-label={t('common:switchLangTitle')}
            >
              {locale.toUpperCase()}
            </button>

            {/* Quick Theme Switcher (Light -> Dark -> System) - Desktop only; mobile uses Settings */}
            <button
              type="button"
              onClick={cycleThemeMode}
              className="hidden md:inline-flex p-2 min-h-[36px] min-w-[36px] items-center justify-center rounded-xl border border-slate-200/90 dark:border-slate-700/80 bg-slate-100/90 dark:bg-slate-800 hover:bg-slate-200/80 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-200 transition-all cursor-pointer active:scale-95 shrink-0"
              title={
                themeMode === 'light'
                  ? t('common:themeStatusLight')
                  : themeMode === 'dark'
                    ? t('common:themeStatusDark')
                    : t('common:themeStatusSystem')
              }
              aria-label={t('common:themeToggleLabel')}
            >
              {themeMode === 'dark' ? (
                <Moon className="w-4 h-4 text-teal-400 shrink-0" />
              ) : themeMode === 'system' ? (
                <Monitor className="w-4 h-4 shrink-0" />
              ) : (
                <Sun className="w-4 h-4 text-amber-500 shrink-0" />
              )}
            </button>

            <div className={user ? 'shrink-0' : 'hidden sm:block shrink-0'}>
              <HeaderStreakControl />
            </div>

            {/* Desktop Notification Bell Popover (hidden on mobile; mobile uses Avatar Menu tab) */}
            {user && supabaseEnabled && (
              <div className="relative hidden md:block shrink-0" ref={bellContainerRef}>
                <button
                  type="button"
                  onClick={() => {
                    setIsAvatarMenuOpen(false);
                    setIsBellPopoverOpen((prev) => {
                      const next = !prev;
                      if (next) void refreshNotifications(true);
                      return next;
                    });
                  }}
                  className={`relative w-9 h-9 rounded-xl border flex items-center justify-center transition-all cursor-pointer active:scale-95 ${
                    isBellPopoverOpen
                      ? 'bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300 border-teal-300 dark:border-teal-700/80 ring-2 ring-teal-700/20'
                      : 'bg-slate-100/90 dark:bg-slate-800 hover:bg-slate-200/80 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border-slate-200/90 dark:border-slate-700/80'
                  }`}
                  title={
                    unreadCount > 0
                      ? t('header.unreadCount', { count: unreadCount })
                      : t('common:notifications')
                  }
                  aria-label={t('common:notifications')}
                  aria-expanded={isBellPopoverOpen}
                  aria-haspopup="dialog"
                >
                  <Bell className="w-4 h-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-white text-[10px] font-black tabular-nums flex items-center justify-center ring-2 ring-white dark:ring-[#131c2e]">
                      {unreadCount > 99 ? '99+' : unreadCount}
                    </span>
                  )}
                </button>

                {isBellPopoverOpen && (
                  <div
                    role="dialog"
                    aria-label={t('header.notificationInbox')}
                    className="absolute right-0 mt-2 w-[360px] bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200 dark:border-slate-700/80 shadow-2xl overflow-hidden z-50 animate-in fade-in zoom-in-95 duration-100"
                  >
                    <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                      <span className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
                        {t('common:notifications')}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setIsBellPopoverOpen(false);
                          navigate(toLocalePath('/leaderboard?tab=friends'));
                        }}
                        className="text-[11px] font-bold text-teal-700 dark:text-teal-400 hover:text-teal-800 dark:hover:text-teal-300 cursor-pointer"
                      >
                        {t('header.friendStreaks')}
                      </button>
                    </div>
                    <NotificationListView
                      onNavigate={() => setIsBellPopoverOpen(false)}
                    />
                  </div>
                )}
              </div>
            )}

            {!user && (
              <button
                type="button"
                onClick={() => openAuthModal('login')}
                className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 min-h-[38px] text-xs font-semibold text-teal-800 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/50 border border-teal-200/90 dark:border-teal-800/70 rounded-xl transition-all cursor-pointer shadow-2xs active:scale-95 shrink-0 whitespace-nowrap"
                title={t('header.signInTitle')}
              >
                <LogIn className="w-3.5 h-3.5 shrink-0" />
                <span>{t('common:signIn')}</span>
              </button>
            )}

            {user && (
              <div className="relative" ref={menuContainerRef}>
                <button
                  type="button"
                  onClick={() => {
                    setIsBellPopoverOpen(false);
                    setIsAvatarMenuOpen((prev) => {
                      const next = !prev;
                      if (next) {
                        setAvatarMenuTab('account');
                        void refreshNotifications(true);
                      }
                      return next;
                    });
                  }}
                  className={`relative w-9 h-9 rounded-full bg-teal-700 hover:bg-teal-800 text-white font-bold text-xs flex items-center justify-center transition-all cursor-pointer shrink-0 select-none ${
                    isAvatarMenuOpen
                      ? 'ring-2 ring-offset-2 ring-teal-700'
                      : 'ring-1 ring-teal-800/20'
                  }`}
                  title={`${displayName} · ${t('header.accountMenu')}`}
                  aria-label={t('header.accountMenu')}
                  aria-expanded={isAvatarMenuOpen}
                  aria-haspopup="menu"
                >
                  {avatarUrl && !avatarLoadError ? (
                    <img
                      src={avatarUrl}
                      alt={displayName}
                      referrerPolicy="no-referrer"
                      onError={() => setAvatarLoadError(true)}
                      className="w-full h-full object-cover rounded-full"
                    />
                  ) : (
                    <span>{avatarInitials}</span>
                  )}
                  {unreadCount > 0 ? (
                    <span
                      className="absolute -top-1 -right-1 min-w-[17px] h-[17px] px-1 rounded-full bg-rose-600 text-white text-[10px] font-black tabular-nums flex items-center justify-center ring-2 ring-white dark:ring-[#131c2e]"
                      title={t('header.unreadCount', { count: unreadCount })}
                    >
                      {unreadCount > 99 ? '99+' : unreadCount}
                    </span>
                  ) : hasUnsyncedChanges ? (
                    <span
                      className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-amber-400 ring-2 ring-white dark:ring-[#131c2e]"
                      title={t('header.unsyncedChanges')}
                    />
                  ) : null}
                </button>

                {isAvatarMenuOpen && (
                  <div
                    role="menu"
                    className={`fixed inset-x-3 top-[60px] sm:inset-x-auto sm:absolute sm:right-0 sm:top-full sm:mt-2 ${
                      avatarMenuTab === 'notifications' ? 'sm:w-[340px]' : 'sm:w-72'
                    } bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200 dark:border-slate-700/80 shadow-xl py-1.5 z-50 animate-in fade-in zoom-in-95 duration-100 overflow-hidden`}
                  >
                    {/* User Identity Header */}
                    <div className="px-4 py-2.5 border-b border-slate-100 dark:border-slate-800">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                          {displayName}
                        </span>
                        <NavLink
                          to={`/u/${user.id}`}
                          onClick={() => setIsAvatarMenuOpen(false)}
                          className="text-[11px] font-semibold text-teal-700 dark:text-teal-400 hover:text-teal-800 dark:hover:text-teal-300 inline-flex items-center gap-0.5 shrink-0"
                        >
                          <span>{t('common:public')}</span>
                          <ExternalLink className="w-3 h-3" />
                        </NavLink>
                      </div>
                      {user.email && (
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                          {user.email}
                        </div>
                      )}

                      {/* Segmented Menu Tabs */}
                      {supabaseEnabled && (
                        <div className="mt-2.5 grid grid-cols-2 gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
                          <button
                            type="button"
                            onClick={() => setAvatarMenuTab('account')}
                            className={`py-1.5 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
                              avatarMenuTab === 'account'
                                ? 'bg-white dark:bg-[#131c2e] text-slate-900 dark:text-slate-100 shadow-2xs'
                                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                            }`}
                          >
                            {t('common:account')}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setAvatarMenuTab('notifications');
                              void refreshNotifications(true);
                            }}
                            className={`py-1.5 text-xs font-bold rounded-lg transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5 tabular-nums ${
                              avatarMenuTab === 'notifications'
                                ? 'bg-white dark:bg-[#131c2e] text-teal-800 dark:text-teal-300 shadow-2xs'
                                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                            }`}
                          >
                            <Bell className="w-3.5 h-3.5" />
                            <span>
                              {t('common:notifications')}
                              {unreadCount > 0 ? ` (${unreadCount})` : ''}
                            </span>
                          </button>
                        </div>
                      )}
                    </div>

                    {avatarMenuTab === 'notifications' && supabaseEnabled ? (
                      <NotificationListView
                        compact
                        onNavigate={() => setIsAvatarMenuOpen(false)}
                      />
                    ) : (
                      <>
                        {/* Profile & Community Navigation */}
                        <div className="py-1">
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              setIsAvatarMenuOpen(false);
                              navigate('/profile');
                            }}
                            className="w-full px-4 py-2 min-h-[42px] text-left text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/70 hover:text-teal-800 dark:hover:text-teal-300 flex items-center gap-2.5 cursor-pointer"
                          >
                            <User className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" />
                            <span>{t('common:profile')}</span>
                          </button>

                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              setIsAvatarMenuOpen(false);
                              navigate(toLocalePath('/shares'));
                            }}
                            className="w-full px-4 py-2 min-h-[42px] text-left text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/70 hover:text-teal-800 dark:hover:text-teal-300 flex items-center gap-2.5 cursor-pointer"
                          >
                            <Globe className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" />
                            <span>{t('header.sharedDecks')}</span>
                          </button>

                          {supabaseEnabled && (
                            <button
                              type="button"
                              role="menuitem"
                              onClick={() => {
                                setIsAvatarMenuOpen(false);
                                setIsFindBuddiesOpen(true);
                              }}
                              className="w-full px-4 py-2 min-h-[42px] text-left text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/70 hover:text-teal-800 dark:hover:text-teal-300 flex items-center gap-2.5 cursor-pointer"
                            >
                              <Users className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" />
                              <span>{t('header.findBuddies')}</span>
                            </button>
                          )}
                        </div>

                        {/* Cloud Sync Controls */}
                        {supabaseEnabled && (
                          <div className="py-1 border-t border-slate-100 dark:border-slate-800">
                            <button
                              type="button"
                              role="menuitem"
                              disabled={isSyncing}
                              onClick={() => {
                                setIsAvatarMenuOpen(false);
                                triggerAnkiSync();
                              }}
                              className="w-full px-4 py-2 min-h-[42px] text-left text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/70 hover:text-teal-800 dark:hover:text-teal-300 disabled:opacity-50 flex items-center justify-between gap-2 cursor-pointer"
                            >
                              <span className="flex items-center gap-2.5">
                                <RefreshCw
                                  className={`w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0 ${
                                    isSyncing ? 'animate-spin' : ''
                                  }`}
                                />
                                <span>
                                  {isSyncing ? t('header.syncingCloud') : t('header.syncAnki')}
                                </span>
                              </span>
                              {hasUnsyncedChanges && !isSyncing && (
                                <span className="text-[10px] font-semibold text-amber-700 dark:text-amber-300">
                                  {t('header.pendingSync')}
                                </span>
                              )}
                            </button>

                            <button
                              type="button"
                              role="menuitem"
                              onClick={() => {
                                setIsAvatarMenuOpen(false);
                                openCloudInspector();
                              }}
                              className="w-full px-4 py-2 min-h-[42px] text-left text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/70 hover:text-teal-800 dark:hover:text-teal-300 flex items-center gap-2.5 cursor-pointer"
                            >
                              <Eye className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" />
                              <span>{t('header.viewCloudData')}</span>
                            </button>
                          </div>
                        )}

                        {/* Settings & Sign out */}
                        <div className="py-1 border-t border-slate-100 dark:border-slate-800">
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              setIsAvatarMenuOpen(false);
                              setIsSettingsOpen(true);
                            }}
                            className="w-full px-4 py-2 min-h-[42px] text-left text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/70 hover:text-teal-800 dark:hover:text-teal-300 flex items-center gap-2.5 cursor-pointer"
                          >
                            <Settings className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" />
                            <span>{t('common:appSettings')}</span>
                          </button>

                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              setIsAvatarMenuOpen(false);
                              void logout();
                            }}
                            className="w-full px-4 py-2 min-h-[42px] text-left text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 flex items-center gap-2.5 cursor-pointer"
                          >
                            <LogOut className="w-4 h-4 shrink-0" />
                            <span>{t('common:signOut')}</span>
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                )}
              </div>
            )}

            {!user && (
              <button
                type="button"
                onClick={() => setIsSettingsOpen(true)}
                className="hidden sm:inline-flex p-2 min-h-[36px] min-w-[36px] items-center justify-center text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-all cursor-pointer shadow-2xs active:scale-95 shrink-0"
                title={t('common:appSettings')}
                aria-label={t('common:appSettings')}
              >
                <Settings className="w-4 h-4 shrink-0" />
              </button>
            )}
          </div>
        </div>

        {/* Mobile Expandable Quick Search Row */}
        {isMobileSearchOpen && (
          <div
            ref={mobileSearchBoxRef}
            className="md:hidden relative border-t border-slate-200/80 dark:border-slate-700/80 bg-white dark:bg-[#131c2e] px-3 py-2.5 animate-in fade-in slide-in-from-top-1 duration-150"
          >
            <form
              onSubmit={handleHeaderSearchSubmit}
              className="flex items-center gap-2"
              role="search"
            >
              <div className="relative flex-1">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                <input
                  ref={mobileSearchInputRef}
                  type="text"
                  value={headerSearchQuery}
                  onFocus={() => {
                    ensureCorpusLoaded();
                    setIsSearchFocused(true);
                  }}
                  onChange={(e) => {
                    ensureCorpusLoaded();
                    setHeaderSearchQuery(e.target.value);
                  }}
                  onKeyDown={(e) => handleSearchKeyDown(e, true)}
                  placeholder={t('header.searchPlaceholderShort')}
                  aria-label={t('header.searchPlaceholder')}
                  autoComplete="off"
                  className="w-full h-10 pl-9 pr-8 text-sm bg-slate-50 dark:bg-slate-900 focus:bg-white dark:focus:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-xl border border-slate-200 dark:border-slate-700/80 focus:outline-none focus:ring-2 focus:ring-teal-700/20 focus:border-teal-700"
                />
                {headerSearchQuery && (
                  <button
                    type="button"
                    onClick={() => {
                      setHeaderSearchQuery('');
                      setActiveSuggestIdx(-1);
                    }}
                    className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer"
                    aria-label={t('header.clearQuery')}
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsMobileSearchOpen(false);
                  setIsHandwritingOpen(true);
                }}
                className="h-10 w-10 inline-flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50 dark:bg-slate-900 hover:bg-teal-50 dark:hover:bg-teal-950/60 text-slate-700 dark:text-slate-200 hover:text-teal-800 dark:hover:text-teal-300 shrink-0 cursor-pointer"
                title={t('header.handwritingTitle')}
                aria-label={t('header.handwritingTitle')}
              >
                <PenLine className="w-4 h-4 shrink-0" />
              </button>
              <button
                type="submit"
                className="h-10 px-4 bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold rounded-xl shrink-0 cursor-pointer whitespace-nowrap"
              >
                {t('header.searchBtn')}
              </button>
            </form>

            {showMobileHistory && (
              <SearchHistoryDropdown
                items={searchHistory}
                selectedIndex={activeSuggestIdx}
                onSelect={handleSelectHistoryItem}
                onHoverIndex={setActiveSuggestIdx}
                onRemove={(id) => {
                  removeSearchHistory(id);
                  setActiveSuggestIdx(-1);
                }}
                onClearAll={() => {
                  clearSearchHistory();
                  setActiveSuggestIdx(-1);
                }}
                className="absolute left-3 right-3 top-full mt-1"
              />
            )}

            {showMobileDropdown && (
              <SearchAutocompleteDropdown
                query={headerSearchQuery}
                items={autocompleteItems}
                selectedIndex={activeSuggestIdx}
                isLoadingOnline={isLoadingOnlineSuggest}
                translatingKeys={translatingSuggestKeys}
                onSelect={handleSelectSuggestion}
                onHoverIndex={setActiveSuggestIdx}
                onSubmitRaw={() => {
                  const trimmed = headerSearchQuery.trim();
                  setIsMobileSearchOpen(false);
                  if (trimmed) {
                    recordSearchHistory({ type: 'query', label: trimmed });
                    navigate(toLocalePath(`/search?q=${encodeURIComponent(trimmed)}`));
                  }
                }}
                className="absolute left-3 right-3 top-full mt-1"
              />
            )}
          </div>
        )}
      </header>

      {/* Quick Find Buddies / Follow Modal reachable directly from Avatar dropdown */}
      {user && (
        <FollowListModal
          isOpen={isFindBuddiesOpen}
          onClose={() => setIsFindBuddiesOpen(false)}
          targetUserId={user.id}
          targetDisplayName={displayName}
          isOwnProfile={true}
          initialTab="find"
        />
      )}

      {/* Handwriting Search Modal */}
      <HandwritingSearchModal
        isOpen={isHandwritingOpen}
        onClose={() => setIsHandwritingOpen(false)}
        onSelectKanji={(kanji) => {
          setHeaderSearchQuery(kanji);
          setIsMobileSearchOpen(false);
          recordSearchHistory({ type: 'kanji', label: kanji });
          navigate(toLocalePath(`/search?q=${encodeURIComponent(kanji)}&mode=kanji`));
        }}
      />
    </>
  );
};
