/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useLayoutEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { ArrowUp } from 'lucide-react';
import { KanjiProvider, useKanji } from './context/KanjiContext';
import { AuthProvider } from './context/AuthContext';
import { NotificationProvider } from './context/NotificationContext';
import { DeckProvider } from './context/DeckContext';
import { VocabProvider } from './context/VocabContext';
import { LoadingProvider } from './context/LoadingContext';
import { ThemeProvider } from './context/ThemeContext';
import { useTranslation } from 'react-i18next';
import { LocaleProvider } from './context/LocaleContext';
import { stripLocalePrefix } from './i18n/types';
import { TopProgressBar } from './components/TopProgressBar';
import { RouteMetaManager } from './components/RouteMetaManager';
import { Header } from './components/Header';
import { NotificationBannerToast } from './components/NotificationBannerToast';
import { StreakReminderBanner } from './components/StreakReminderBanner';
import { AppSidebar } from './components/AppSidebar';
import { InputSection } from './components/InputSection';
import { KanjiStrokesView } from './components/KanjiStrokesView';
import { DecksView } from './components/DecksView';
import { DeckDetailView } from './components/DeckDetailView';
import { PublicShareView } from './components/PublicShareView';
import { HomeView } from './components/HomeView';
import { ProfilePage } from './pages/ProfilePage';
import { PublicProfilePage } from './pages/PublicProfilePage';
import { SharedDecksPage } from './pages/SharedDecksPage';
import { KanjiByLevelPage } from './pages/KanjiByLevelPage';
import { KanjiSearchPage } from './pages/KanjiSearchPage';
import { StreakLeaderboardPage } from './pages/StreakLeaderboardPage';
import { StreakInvitePage } from './pages/StreakInvitePage';
// [DISABLED] import { ArenaPage } from './pages/ArenaPage';
import { VocabDecksPage } from './pages/VocabDecksPage';
import { VocabDetailPage } from './pages/VocabDetailPage';
import { KanjiDetailPage } from './pages/KanjiDetailPage';
import { JlptLevelPage } from './pages/JlptLevelPage';
import { RadicalDetailPage } from './pages/RadicalDetailPage';
import { JlptExamLibraryPage } from './pages/JlptExamLibraryPage';
import { JlptExamRunnerPage } from './pages/JlptExamRunnerPage';
import { JlptAdminPage } from './pages/JlptAdminPage';
import { AuthModal } from './components/auth/AuthModal';
import { AuthGuardModal } from './components/auth/AuthGuardModal';
import { SyncConflictModal } from './components/auth/SyncConflictModal';
import { ReviewSyncModal } from './components/auth/ReviewSyncModal';
import { CloudInspectorModal } from './components/auth/CloudInspectorModal';
import { RomajiReaderView } from './components/RomajiReaderView';
// [DISABLED] import { TranslationView } from './components/TranslationView';
import { RomajiConverterView } from './components/RomajiConverterView';
import { RadicalExplorer } from './components/RadicalExplorer';
import { PronunciationPage } from './components/pronunciation/PronunciationPage';
import { RecentlyViewedKanji } from './components/RecentlyViewedKanji';
import { UserGuideView } from './components/UserGuideView';
import { PracticeModal } from './components/PracticeModal';
import { KanjiScannerModal } from './components/KanjiScannerModal';
import { KanjiPrintView } from './components/KanjiPrintView';
import { KanjiCompareView } from './components/KanjiCompareView';
import { ExtensionDownloadView } from './components/ExtensionDownloadView';
import { SettingsModal } from './components/SettingsModal';
import { GoogleDocsTableExporter } from './components/GoogleDocsTableExporter';
import { LicenseModal } from './components/LicenseModal';
import { Footer } from './components/Footer';
import { OfflineIndicator } from './components/OfflineIndicator';
import { FontLabPage } from './pages/FontLabPage';
import {
  readSavedFontLabConfig,
  applyGlobalFontLabConfig,
  isDefaultFontConfig,
} from './utils/fontLab';

function ScrollToTop() {
  const { pathname, hash } = useLocation();

  useLayoutEffect(() => {
    if (hash) {
      const target = document.getElementById(hash.slice(1));
      if (target) {
        target.scrollIntoView();
        return;
      }
    }
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
  }, [pathname, hash]);

  return null;
}

function AppLayout() {
  const {
    inputText,
    setInputText,
    mergedKanjiList,
    filteredKanjiList,
    inspectedKanji,
    setInspectedKanji,
    practiceContextList,
    includeGrid,
    setIncludeGrid,
    handleInspectKanji,
    handleSelectRecentKanji,
    handleCopyImage,
    handleDownloadPng,
    isScannerOpen,
    setIsScannerOpen,
    isPrintModalOpen,
    setIsPrintModalOpen,
    isSettingsOpen,
    setIsSettingsOpen,
    isGoogleDocsExporterOpen,
    setIsGoogleDocsExporterOpen,
    isLicenseOpen,
    setIsLicenseOpen,
    recentlyViewed,
    historyLimit,
    setHistoryLimit,
    removeHistoryChars,
    trimHistoryToLimit,
    clearRecentHistory,
    updateEnrichedDetail,
  } = useKanji() as any;
  const { t } = useTranslation('common');

  // Sidebar collapse state (persisted in localStorage)
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('kanji_sidebar_collapsed');
      return saved === 'true';
    } catch {
      return false;
    }
  });

  const handleToggleSidebar = () => {
    setIsSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('kanji_sidebar_collapsed', String(next));
      } catch {}
      return next;
    });
  };

  // Mobile drawer state
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState<boolean>(false);

  const { pathname } = useLocation();
  const [isExamFullscreen, setIsExamFullscreen] = useState<boolean>(false);

  useEffect(() => {
    const handleFullscreenEvent = (e: Event) => {
      const custom = e as CustomEvent<boolean>;
      setIsExamFullscreen(Boolean(custom.detail));
    };
    window.addEventListener('jlpt-exam-fullscreen-change', handleFullscreenEvent);
    return () => window.removeEventListener('jlpt-exam-fullscreen-change', handleFullscreenEvent);
  }, []);

  // Safety guard: leave fullscreen chrome lock if route leaves /luyen-thi/:examId or /en/jlpt-exams/:examId
  const barePathname = stripLocalePrefix(pathname);
  const examChromeHidden =
    isExamFullscreen &&
    ((barePathname.startsWith('/luyen-thi/') && barePathname !== '/luyen-thi/admin') ||
      (barePathname.startsWith('/jlpt-exams/') && barePathname !== '/jlpt-exams/admin'));

  useEffect(() => {
    if (!examChromeHidden) return;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    const prevBodyOverflow = document.body.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
    return () => {
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.body.style.overflow = prevBodyOverflow;
    };
  }, [examChromeHidden]);

  // Floating scroll-to-top button
  const [showScrollTop, setShowScrollTop] = useState<boolean>(false);
  useEffect(() => {
    const handleScroll = () => {
      setShowScrollTop(window.scrollY > 250);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Apply saved Font Lab preview configuration if user selected a test font
  useEffect(() => {
    const saved = readSavedFontLabConfig();
    if (!isDefaultFontConfig(saved)) {
      applyGlobalFontLabConfig(saved, false);
    }
  }, []);

  return (
    <div
      className={
        examChromeHidden
          ? 'h-[100dvh] w-full overflow-hidden bg-slate-50 dark:bg-[#0b1120] text-slate-800 dark:text-slate-100 antialiased selection:bg-teal-700 selection:text-white relative'
          : 'min-h-screen flex w-full bg-slate-50/70 dark:bg-[#0b1120] text-slate-800 dark:text-slate-100 antialiased selection:bg-teal-700 selection:text-white relative'
      }
    >
      <ScrollToTop />
      <RouteMetaManager />
      <TopProgressBar />
      {/* Sidebar with NavLinks */}
      {!examChromeHidden && (
        <AppSidebar
          isCollapsed={isSidebarCollapsed}
          onToggleCollapse={handleToggleSidebar}
          isMobileOpen={isMobileMenuOpen}
          onCloseMobile={() => setIsMobileMenuOpen(false)}
        />
      )}

      {/* Main Viewport */}
      <div
        className={
          examChromeHidden
            ? 'h-[100dvh] w-full flex flex-col overflow-hidden'
            : 'flex-1 flex flex-col min-w-0 w-full min-h-screen'
        }
      >
        {!examChromeHidden && <OfflineIndicator />}
        {!examChromeHidden && (
          <Header onOpenMobileMenu={() => setIsMobileMenuOpen(true)} />
        )}

        <main
          className={
            examChromeHidden
              ? 'flex-1 flex flex-col w-full h-full overflow-hidden p-0'
              : 'flex-1 flex flex-col w-full px-3 sm:px-6 lg:px-8 pt-3 sm:pt-6 pb-0'
          }
        >
          <div className={examChromeHidden ? 'flex-1 h-full overflow-hidden' : 'flex-1 space-y-6'}>
            {!examChromeHidden && <StreakReminderBanner />}
            <Routes>
              {renderAppRoutes('')}
              {renderAppRoutes('/en')}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </div>

          {/* Footer & License Attribution */}
          {!examChromeHidden && (
            <Footer onOpenLicenseModal={() => setIsLicenseOpen(true)} />
          )}
        </main>
      </div>

      {/* Practice / Stroke Modal */}
      <PracticeModal
        item={inspectedKanji}
        kanjiList={practiceContextList ?? mergedKanjiList}
        onNavigateKanji={handleInspectKanji}
        showGrid={includeGrid}
        onToggleGrid={setIncludeGrid}
        onClose={() => setInspectedKanji(null)}
        onCopyImage={handleCopyImage}
        onDownloadPng={handleDownloadPng}
        onSelectKanji={handleSelectRecentKanji}
        onDetailLoaded={updateEnrichedDetail}
      />

      {/* OCR Scanner Modal */}
      <KanjiScannerModal
        isOpen={isScannerOpen}
        onClose={() => setIsScannerOpen(false)}
        onApplyToInput={(text) => {
          setInputText((prev: string) => (prev ? `${prev} ${text}` : text));
        }}
        onApplyToSearch={() => {}}
        onInspectKanji={(char) => {
          handleSelectRecentKanji(char);
        }}
      />

      {/* Settings Modal */}
      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        historyCount={recentlyViewed.length}
        historyItems={recentlyViewed}
        historyLimit={historyLimit}
        onChangeHistoryLimit={setHistoryLimit}
        onRemoveHistoryChars={removeHistoryChars}
        onTrimHistoryToLimit={trimHistoryToLimit}
        onClearHistory={clearRecentHistory}
      />

      {/* Google Docs Table Exporter Modal */}
      <GoogleDocsTableExporter
        kanjiList={mergedKanjiList}
        isOpen={isGoogleDocsExporterOpen}
        onClose={() => setIsGoogleDocsExporterOpen(false)}
      />

      {/* License Modal */}
      <LicenseModal isOpen={isLicenseOpen} onClose={() => setIsLicenseOpen(false)} />

      {/* Global Auth, Auth Guard & AnkiDroid Sync Conflict Modals */}
      <AuthModal />
      <AuthGuardModal />
      <SyncConflictModal />
      <ReviewSyncModal />
      <CloudInspectorModal />

      {/* Notification Arrival & Realtime Banner */}
      <NotificationBannerToast />

      {/* Floating Scroll to Top */}
      {!examChromeHidden && showScrollTop && (
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          className="fixed bottom-3.5 right-3 sm:bottom-6 sm:right-6 z-40 w-9 h-9 sm:w-11 sm:h-11 bg-teal-700/90 sm:bg-teal-700 hover:bg-teal-800 text-white rounded-full shadow-lg sm:shadow-xl hover:scale-105 active:scale-95 transition-all cursor-pointer flex items-center justify-center border border-teal-500/30"
          title={t('scrollToTop')}
          aria-label={t('scrollToTop')}
        >
          <ArrowUp className="w-4 h-4 sm:w-5 sm:h-5" />
        </button>
      )}
    </div>
  );
}

function renderAppRoutes(prefix: '' | '/en') {
  return (
    <React.Fragment key={prefix || 'vi-root'}>
      <Route path={prefix || '/'} element={<HomeView />} />
      <Route path={`${prefix}/input`} element={<InputSection />} />
      <Route path={`${prefix}/kanji`} element={<KanjiStrokesView />} />
      <Route path={`${prefix}/kanji/:slug`} element={<KanjiDetailPage />} />
      <Route path={`${prefix}/jlpt/:level`} element={<JlptLevelPage />} />
      <Route path={`${prefix}/bo-thu`} element={<RadicalDetailPage />} />
      <Route path={`${prefix}/bo-thu/:slug`} element={<RadicalDetailPage />} />
      <Route path={`${prefix}/levels`} element={<KanjiByLevelPage />} />
      <Route path={`${prefix}/search`} element={<KanjiSearchPage />} />
      <Route path={`${prefix}/decks`} element={<DecksView />} />
      <Route path={`${prefix}/decks/:folderId`} element={<DeckDetailView />} />
      <Route path={`${prefix}/vocab`} element={<VocabDecksPage />} />
      <Route path={`${prefix}/vocab/:folderId`} element={<VocabDetailPage />} />
      <Route path={`${prefix}/luyen-thi`} element={<JlptExamLibraryPage />} />
      <Route path={`${prefix}/luyen-thi/admin`} element={<JlptAdminPage />} />
      <Route path={`${prefix}/luyen-thi/:examId`} element={<JlptExamRunnerPage />} />
      <Route path={`${prefix}/jlpt-exams`} element={<JlptExamLibraryPage />} />
      <Route path={`${prefix}/jlpt-exams/admin`} element={<JlptAdminPage />} />
      <Route path={`${prefix}/jlpt-exams/:examId`} element={<JlptExamRunnerPage />} />
      <Route path={`${prefix}/leaderboard`} element={<StreakLeaderboardPage />} />
      <Route path={`${prefix}/invite/streak/:code`} element={<StreakInvitePage />} />
      <Route path={`${prefix}/share/:slug`} element={<PublicShareView />} />
      <Route path={`${prefix}/profile`} element={<ProfilePage />} />
      <Route path={`${prefix}/shares`} element={<SharedDecksPage />} />
      <Route path={`${prefix}/u/:userId`} element={<PublicProfilePage />} />
      <Route path={`${prefix}/romaji`} element={<RomajiReaderView />} />
      <Route path={`${prefix}/converter`} element={<RomajiConverterView />} />
      <Route
        path={`${prefix}/radicals`}
        element={<RadicalExplorerRoute />}
      />
      <Route
        path={`${prefix}/radicals/:slug`}
        element={<RadicalDetailPage />}
      />
      <Route
        path={`${prefix}/pronunciation`}
        element={<PronunciationPageRoute />}
      />
      <Route path={`${prefix}/compare`} element={<KanjiCompareView />} />
      <Route path={`${prefix}/print`} element={<KanjiPrintView />} />
      <Route path={`${prefix}/extension`} element={<ExtensionDownloadView />} />
      <Route path={`${prefix}/history`} element={<RecentlyViewedKanji />} />
      <Route path={`${prefix}/fonts`} element={<FontLabPage />} />
      <Route
        path={`${prefix}/guide`}
        element={<UserGuideRoute />}
      />
    </React.Fragment>
  );
}

function RadicalExplorerRoute() {
  const { handleSelectRecentKanji } = useKanji() as any;
  return <RadicalExplorer onSelectKanji={handleSelectRecentKanji} />;
}

function PronunciationPageRoute() {
  const { handleSelectRecentKanji } = useKanji() as any;
  return <PronunciationPage onSelectKanji={handleSelectRecentKanji} />;
}

function UserGuideRoute() {
  const { setIsScannerOpen } = useKanji() as any;
  return <UserGuideView onOpenScanner={() => setIsScannerOpen(true)} />;
}

export default function App() {
  return (
    <ThemeProvider>
      <BrowserRouter>
        <LocaleProvider>
          <LoadingProvider>
            <AuthProvider>
              <NotificationProvider>
                <KanjiProvider>
                  <VocabProvider>
                    <DeckProvider>
                      <AppLayout />
                    </DeckProvider>
                  </VocabProvider>
                </KanjiProvider>
              </NotificationProvider>
            </AuthProvider>
          </LoadingProvider>
        </LocaleProvider>
      </BrowserRouter>
    </ThemeProvider>
  );
}
