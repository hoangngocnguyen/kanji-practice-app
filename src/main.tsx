import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import { initI18n } from './i18n';
import { hydrateSavedFontConfig } from './utils/fontLab';
import { hydrateSavedUiScale } from './utils/uiScale';
import App from './App.tsx';
import './index.css';

if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  registerSW({ immediate: true });
}

hydrateSavedFontConfig();
hydrateSavedUiScale();

const root = createRoot(document.getElementById('root')!);

function dismissStartupSplash() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const splash = document.getElementById('lk-splash');
  if (!splash) return;

  const prefersReduced =
    window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const w = window as unknown as {
    __lkSplashStart?: number;
    __lkSplashCompact?: boolean;
  };
  const startedAt = w.__lkSplashStart ?? Date.now();
  const minDuration = prefersReduced ? 0 : w.__lkSplashCompact ? 560 : 1420;
  const elapsed = Date.now() - startedAt;
  const remaining = Math.max(0, minDuration - elapsed);

  // Wait for both minimum animation cadence and 2 painted frames of React UI
  window.requestAnimationFrame(() => {
    window.requestAnimationFrame(() => {
      window.setTimeout(() => {
        splash.classList.add('lk-sp-hide');
        window.setTimeout(() => {
          splash.remove();
          document.documentElement.classList.remove('lk-sp-mode-compact');
        }, 380);
      }, remaining);
    });
  });
}

// Load active locale's core namespaces (common, nav, seo) before initial paint to prevent key flashes
initI18n()
  .catch((err) => {
    console.warn('[i18n] Initialization fallback:', err);
  })
  .finally(() => {
    root.render(<App />);
    dismissStartupSplash();
  });
