import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import { initI18n } from './i18n';
import { hydrateSavedFontConfig } from './utils/fontLab';
import App from './App.tsx';
import './index.css';

if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  registerSW({ immediate: true });
}

hydrateSavedFontConfig();

const root = createRoot(document.getElementById('root')!);

// Load active locale's core namespaces (common, nav, seo) before initial paint to prevent key flashes
initI18n()
  .catch((err) => {
    console.warn('[i18n] Initialization fallback:', err);
  })
  .finally(() => {
    root.render(<App />);
  });
