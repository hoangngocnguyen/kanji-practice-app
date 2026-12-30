/**
 * Luyện Kanji Extension v4.0 - Content Script (Shadow DOM Side Drawer, Fixed Tooltip, DPR Snipping OCR)
 */
(function () {
  'use strict';

  if (typeof window.__LUYEN_KANJI_CLEANUP__ === 'function') {
    try { window.__LUYEN_KANJI_CLEANUP__(); } catch (_) {}
  }

  const CFG = window.__LK_CONFIG__ || {};
  const S = CFG.strings || {};
  const BRAND = CFG.brandName || 'Luyện Kanji';
  const LOCALE = CFG.locale === 'en' ? 'en' : 'vi';
  const SHOW_HV = Boolean(CFG.showHanViet);
  const DEFAULT_WEB_URL = String(CFG.webBaseUrl || 'https://luyenkanji.vercel.app').replace(/\/+$/, '');
  const KANJI_DICT = CFG.dict || {};
  const SINO_MAP = CFG.sinoViet || {};
  const ENGINE = window.__LK_STROKE_ENGINE__;

  // Crisp inline SVG icon helpers (zero emojis, pure stroke geometry)
  const ICON_PATHS = {
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    close: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32 1.41-1.41"/>',
    moon: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
    monitor: '<rect width="20" height="14" x="2" y="3" rx="2"/><path d="M8 21h8m-4-4v4"/>',
    expand: '<path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/>',
    collapse: '<path d="M4 14h6v6M20 10h-6V4M14 10l7-7M3 21l7-7"/>',
    external: '<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
    volume: '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/>',
    pen: '<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
    bookmark: '<path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z"/>',
    book: '<path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/>',
    play: '<polygon points="6 3 20 12 6 21 6 3"/>',
    pause: '<rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/>',
    replay: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>',
    prev: '<path d="m15 18-6-6 6-6"/>',
    next: '<path d="m9 18 6-6-6-6"/>',
    undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5a5.5 5.5 0 0 1-5.5 5.5H11"/>',
    eye: '<path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',
    eyeOff: '<path d="M9.88 9.88a3 3 0 1 0 4.24 4.24"/><path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68"/><path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61"/><line x1="2" x2="22" y1="2" y2="22"/>',
    hint: '<path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"/><path d="M9 18h6"/><path d="M10 22h4"/>',
    trash: '<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>',
    crop: '<path d="M6 2v14a2 2 0 0 0 2 2h14"/><path d="M18 22V8a2 2 0 0 0-2-2H2"/>',
  };

  function iconSvg(name, small) {
    const body = ICON_PATHS[name] || '';
    const cls = small ? 'lk-ico lk-ico-sm' : 'lk-ico';
    return `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">${body}</svg>`;
  }

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function isSafeImageDataUrl(url) {
    return typeof url === 'string' && /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=\s]+$/.test(url);
  }

  function extractKanji(text) {
    const matches = String(text || '').match(/[\u4e00-\u9faf\u3400-\u4dbf]/g) || [];
    return Array.from(new Set(matches));
  }

  function hasJapaneseChars(text) {
    return /[\u3040-\u309f\u30a0-\u30ff\u4e00-\u9faf\u3400-\u4dbf]/.test(String(text || ''));
  }

  function sanitizeWebUrl(raw) {
    try {
      const u = new URL(String(raw || '').trim());
      if (u.protocol === 'https:' || (u.protocol === 'http:' && /^(localhost|127\.0\.0\.1)$/i.test(u.hostname))) {
        return u.origin + u.pathname.replace(/\/+$/, '');
      }
    } catch (_) {}
    return DEFAULT_WEB_URL;
  }

  function getKanjiDetails(char) {
    const d = KANJI_DICT[char];
    if (d) {
      const hv = SHOW_HV ? (d.hanviet || d.hanViet || SINO_MAP[char] || '') : '';
      return {
        hanviet: hv,
        onyomi: Array.isArray(d.onyomi) ? d.onyomi : (Array.isArray(d.on) ? d.on : (d.onyomi ? [d.onyomi] : [])),
        kunyomi: Array.isArray(d.kunyomi) ? d.kunyomi : (Array.isArray(d.kun) ? d.kun : (d.kunyomi ? [d.kunyomi] : [])),
        jlpt: d.jlpt || 'N3',
        strokeCount: d.strokeCount || 0,
        meaning: d.meaning || (Array.isArray(d.meanings) ? d.meanings.join(', ') : '') || hv || char,
        radical: d.radical || '-',
        examples: Array.isArray(d.examples) ? d.examples : [],
      };
    }
    const hv = SHOW_HV ? (SINO_MAP[char] || '') : '';
    return {
      hanviet: hv,
      onyomi: [],
      kunyomi: [],
      jlpt: '-',
      strokeCount: 0,
      meaning: hv || char,
      radical: '-',
      examples: [],
    };
  }

  function speakJapanese(text) {
    if (!text || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(String(text));
      u.lang = 'ja-JP';
      u.rate = 0.92;
      window.speechSynthesis.speak(u);
    } catch (_) {}
  }

  // ---------- Extension Settings State ----------
  const settings = {
    enableFloatingTooltip: true,
    themeMode: 'auto', // auto | light | dark
    webAppUrl: DEFAULT_WEB_URL,
  };

  const darkMedia = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;

  function isDarkActive() {
    if (settings.themeMode === 'dark') return true;
    if (settings.themeMode === 'light') return false;
    return Boolean(darkMedia && darkMedia.matches);
  }

  function applyTheme() {
    if (!hostDiv) return;
    hostDiv.setAttribute('data-theme', isDarkActive() ? 'dark' : 'light');
    if (activeAnimator) {
      activeAnimator.updateOptions({ isDark: isDarkActive() });
    }
    if (activePracticePad) {
      activePracticePad.updateOptions({ isDark: isDarkActive() });
    }
    const themeBtn = shadowRoot ? shadowRoot.querySelector('#lk-theme-btn') : null;
    if (themeBtn) {
      const ico = settings.themeMode === 'dark' ? 'moon' : settings.themeMode === 'light' ? 'sun' : 'monitor';
      themeBtn.innerHTML = iconSvg(ico);
      themeBtn.title = `${S.themeTitle || 'Theme'}: ${
        settings.themeMode === 'dark' ? (S.themeDark || 'Dark')
        : settings.themeMode === 'light' ? (S.themeLight || 'Light')
        : (S.themeAuto || 'Auto')
      }`;
    }
    // Re-render gallery previews on theme switch if visible
    if (drawerState.tab === 'practice' && drawerState.practiceMode === 'anim' && currentParsedSvg) {
      renderStrokeGallery(currentParsedSvg);
    }
  }

  function loadSettings() {
    if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.sync) {
      chrome.storage.sync.get(
        { enableFloatingTooltip: true, themeMode: 'auto', webAppUrl: '' },
        (res) => {
          settings.enableFloatingTooltip = res.enableFloatingTooltip !== false;
          settings.themeMode = ['auto', 'light', 'dark'].includes(res.themeMode) ? res.themeMode : 'auto';
          settings.webAppUrl = res.webAppUrl ? sanitizeWebUrl(res.webAppUrl) : DEFAULT_WEB_URL;
          applyTheme();
        }
      );
    }
  }

  function onStorageChanged(changes, area) {
    if (area !== 'sync') return;
    if (changes.enableFloatingTooltip) {
      settings.enableFloatingTooltip = changes.enableFloatingTooltip.newValue !== false;
      if (!settings.enableFloatingTooltip) removeTooltip();
    }
    if (changes.themeMode) {
      const v = changes.themeMode.newValue;
      settings.themeMode = ['auto', 'light', 'dark'].includes(v) ? v : 'auto';
      applyTheme();
    }
    if (changes.webAppUrl) {
      settings.webAppUrl = changes.webAppUrl.newValue ? sanitizeWebUrl(changes.webAppUrl.newValue) : DEFAULT_WEB_URL;
    }
  }

  function onSystemThemeChange() {
    if (settings.themeMode === 'auto') applyTheme();
  }

  // ---------- Shadow DOM Host Setup ----------
  let hostDiv = document.getElementById('luyen-kanji-v4-root');
  if (!hostDiv) {
    hostDiv = document.createElement('div');
    hostDiv.id = 'luyen-kanji-v4-root';
    (document.body || document.documentElement).appendChild(hostDiv);
  }
  const shadowRoot = hostDiv.shadowRoot || hostDiv.attachShadow({ mode: 'open' });

  // Attach extension stylesheet via web_accessible_resources (CSP-safe)
  let linkEl = shadowRoot.querySelector('link[data-lk-styles]');
  if (!linkEl) {
    linkEl = document.createElement('link');
    linkEl.rel = 'stylesheet';
    linkEl.setAttribute('data-lk-styles', '1');
    linkEl.href = chrome.runtime.getURL('styles.css');
    shadowRoot.appendChild(linkEl);
  }

  // ---------- Runtime State ----------
  let tooltipEl = null;
  let drawerEl = null;
  let snippingEl = null;
  let activeAnimator = null;
  let activePracticePad = null;
  let currentParsedSvg = null;
  let svgSessionId = 0;
  let dictSessionId = 0;
  const localSvgCache = new Map();

  const strokePrefs = {
    speed: 1.0,
    loop: false,
    multicolor: true,
    showNumbers: true,
    showGhost: true,
  };

  const drawerState = {
    open: false,
    wide: false,
    tab: 'lookup', // lookup | practice | save
    query: '',
    kanjis: [],
    selectedChar: '',
    practiceMode: 'anim', // anim | trace
    vocabItems: [],
    vocabLoading: false,
    vocabOffline: false,
    showOriginalEn: false,
    ocrImageUrl: '',
    ocrText: '',
    ocrLoading: false,
    ocrNote: '',
    saveDraft: { word: '', reading: '', meaning: '', exampleJp: '' },
    activeStrokeIdx: 0,
  };

  // ---------- Runtime Message Helper ----------
  function sendRuntime(payload) {
    return new Promise((resolve) => {
      try {
        chrome.runtime.sendMessage(payload, (res) => {
          if (chrome.runtime.lastError) {
            resolve({ ok: false, error: chrome.runtime.lastError.message });
          } else {
            resolve(res || { ok: false });
          }
        });
      } catch (err) {
        resolve({ ok: false, error: String(err && err.message || 'ERROR') });
      }
    });
  }

  async function fetchParsedSvg(char) {
    if (localSvgCache.has(char)) return localSvgCache.get(char);
    if (!ENGINE) return null;
    const res = await sendRuntime({ action: 'FETCH_KANJIVG', char });
    if (!res || !res.ok || !res.svg) return null;
    const parsed = ENGINE.parseKanjiSvg(res.svg);
    if (parsed) {
      localSvgCache.set(char, parsed);
      if (localSvgCache.size > 120) {
        localSvgCache.delete(localSvgCache.keys().next().value);
      }
    }
    return parsed;
  }

  function destroyStrokeControllers() {
    if (activeAnimator) {
      activeAnimator.destroy();
      activeAnimator = null;
    }
    if (activePracticePad) {
      activePracticePad.destroy();
      activePracticePad = null;
    }
  }

  // ---------- Selection Floating Tooltip (Fixed & Scroll-Safe) ----------
  function removeTooltip() {
    if (tooltipEl) {
      tooltipEl.remove();
      tooltipEl = null;
    }
  }

  function showTooltip(text, rect) {
    removeTooltip();
    const kanjis = extractKanji(text);
    const tip = document.createElement('div');
    tip.className = 'lk-tooltip';

    const lookupLabel = kanjis.length > 0
      ? `${escapeHtml(S.tooltipLookup || 'Tra cứu')} (${kanjis.length})`
      : escapeHtml(S.tooltipLookup || 'Tra cứu');

    tip.innerHTML =
      `<button type="button" class="lk-tooltip-btn primary" data-act="lookup" title="${escapeHtml(S.tooltipLookupTitle || '')}">${iconSvg('search', true)}<span>${lookupLabel}</span></button>` +
      `<span class="lk-tooltip-sep"></span>` +
      `<button type="button" class="lk-tooltip-btn" data-act="save" title="${escapeHtml(S.tooltipSaveTitle || '')}">${iconSvg('bookmark', true)}<span>${escapeHtml(S.tooltipSave || 'Lưu từ')}</span></button>` +
      `<span class="lk-tooltip-sep"></span>` +
      `<button type="button" class="lk-tooltip-btn" data-act="web" title="${escapeHtml(S.tooltipWebTitle || '')}">${iconSvg('external', true)}</button>`;

    // Append hidden first to measure accurate width for viewport clamping
    tip.style.visibility = 'hidden';
    tip.style.top = '0px';
    tip.style.left = '0px';
    shadowRoot.appendChild(tip);

    const tipRect = tip.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    let left = rect.left + rect.width / 2 - tipRect.width / 2;
    let top = rect.top - tipRect.height - 8;
    if (top < 8) top = rect.bottom + 8;
    left = Math.max(8, Math.min(vw - tipRect.width - 8, left));
    top = Math.max(8, Math.min(vh - tipRect.height - 8, top));

    tip.style.left = `${Math.round(left)}px`;
    tip.style.top = `${Math.round(top)}px`;
    tip.style.visibility = 'visible';

    tip.addEventListener('mousedown', (e) => e.stopPropagation());
    tip.querySelector('[data-act="lookup"]').onclick = (e) => {
      e.stopPropagation();
      removeTooltip();
      openDrawer({ text, tab: 'lookup' });
    };
    tip.querySelector('[data-act="save"]').onclick = (e) => {
      e.stopPropagation();
      removeTooltip();
      openDrawer({ text, tab: 'save' });
    };
    tip.querySelector('[data-act="web"]').onclick = (e) => {
      e.stopPropagation();
      removeTooltip();
      window.open(`${settings.webAppUrl}/?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
    };

    tooltipEl = tip;
  }

  function onDocMouseUp(e) {
    if (snippingEl || !settings.enableFloatingTooltip) return;
    if (e.target && (e.target === hostDiv || (e.target.closest && e.target.closest('#luyen-kanji-v4-root')))) return;

    setTimeout(() => {
      const sel = window.getSelection();
      const text = sel ? sel.toString().trim() : '';
      if (!text || text.length > 240 || !hasJapaneseChars(text) || sel.rangeCount === 0) {
        removeTooltip();
        return;
      }
      const rect = sel.getRangeAt(0).getBoundingClientRect();
      if (rect.width === 0 && rect.height === 0) {
        removeTooltip();
        return;
      }
      showTooltip(text, rect);
    }, 15);
  }

  function onDocMouseDown(e) {
    if (tooltipEl && e.target !== hostDiv) {
      removeTooltip();
    }
  }

  function onDocScroll() {
    if (tooltipEl) removeTooltip();
  }

  function onDocKeyDown(e) {
    if (e.key === 'Escape') {
      if (tooltipEl) removeTooltip();
      else if (drawerState.open && !snippingEl) closeDrawer();
    }
  }

  // ---------- Online Hybrid JP->VI Dictionary Fetch ----------
  function buildWordKey(word, reading) {
    return `${String(word || '').trim().toLowerCase()}|${String(reading || '').trim().toLowerCase()}`;
  }

  async function lookupOnlineVocab(query) {
    const cleanQ = String(query || '').trim().slice(0, 60);
    if (!cleanQ) {
      drawerState.vocabItems = [];
      drawerState.vocabLoading = false;
      drawerState.vocabOffline = false;
      return;
    }

    const sid = ++dictSessionId;
    drawerState.vocabLoading = true;
    drawerState.vocabOffline = false;
    drawerState.showOriginalEn = false;
    renderLookupBody();

    const targetLang = LOCALE === 'en' ? 'en' : 'vi';
    const res = await sendRuntime({ action: 'FETCH_DICTIONARY', query: cleanQ, lang: targetLang });
    if (sid !== dictSessionId) return;

    drawerState.vocabLoading = false;
    if (!res || !res.ok) {
      drawerState.vocabItems = [];
      drawerState.vocabOffline = true;
      renderLookupBody();
      return;
    }

    const items = Array.isArray(res.items) ? res.items.slice(0, 6) : [];
    drawerState.vocabItems = items;
    drawerState.vocabOffline = false;
    renderLookupBody();

    // Silent background VI translation upgrade for untranslated entries (exact web app UX)
    if (targetLang === 'vi' && items.length > 0) {
      const missing = items
        .slice(0, 4)
        .filter((it) => !(it.shortVi || (Array.isArray(it.sensesVi) && it.sensesVi.some(Boolean))));
      if (missing.length > 0) {
        const payload = missing.map((it) => ({
          word: it.word,
          reading: it.reading,
          hanViet: SHOW_HV
            ? extractKanji(it.word).map((c) => SINO_MAP[c] || getKanjiDetails(c).hanviet || '').filter(Boolean).join(' ')
            : '',
          jlpt: it.jlpt || '',
          senses: (it.senses || []).slice(0, 4).map((s) => ({
            glosses: s.glosses || [],
            partsOfSpeech: s.partsOfSpeech || [],
          })),
        }));
        const trRes = await sendRuntime({
          action: 'TRANSLATE_DICTIONARY',
          items: payload,
          cacheQueryKey: `vi:${cleanQ.toLowerCase()}`,
        });
        if (sid !== dictSessionId) return;
        const map = trRes && trRes.ok && trRes.translations ? trRes.translations : null;
        if (map && Object.keys(map).length > 0) {
          drawerState.vocabItems = drawerState.vocabItems.map((it) => {
            const tr = map[buildWordKey(it.word, it.reading)];
            if (tr && (tr.shortVi || (tr.sensesVi && tr.sensesVi.length))) {
              return Object.assign({}, it, {
                shortVi: tr.shortVi || it.shortVi,
                sensesVi: tr.sensesVi || it.sensesVi,
                viSource: tr.source || 'ai',
              });
            }
            return it;
          });
          if (drawerState.tab === 'lookup') renderLookupBody();
        }
      }
    }
  }

  // ---------- Side Drawer Shell ----------
  function ensureDrawerDom() {
    if (drawerEl) return drawerEl;

    const el = document.createElement('aside');
    el.className = 'lk-drawer';
    el.setAttribute('aria-label', BRAND);

    el.innerHTML =
      `<header class="lk-header">` +
        `<div class="lk-brand">` +
          `<div class="lk-brand-mark">漢</div>` +
          `<div class="lk-brand-title">${escapeHtml(BRAND)}</div>` +
        `</div>` +
        `<div class="lk-header-actions">` +
          `<button type="button" class="lk-icon-btn" id="lk-theme-btn" title="${escapeHtml(S.themeTitle || 'Theme')}">${iconSvg('monitor')}</button>` +
          `<button type="button" class="lk-icon-btn" id="lk-wide-btn" title="${escapeHtml(S.expand || 'Expand')}">${iconSvg('expand')}</button>` +
          `<button type="button" class="lk-icon-btn" id="lk-web-btn" title="${escapeHtml(S.openWeb || 'Open Web')}">${iconSvg('external')}</button>` +
          `<button type="button" class="lk-icon-btn" id="lk-close-btn" title="${escapeHtml(S.close || 'Close')}">${iconSvg('close')}</button>` +
        `</div>` +
      `</header>` +
      `<div class="lk-search-wrap">` +
        `<form class="lk-search-form" id="lk-search-form">` +
          `${iconSvg('search', true)}` +
          `<input type="text" class="lk-search-input" id="lk-search-input" placeholder="${escapeHtml(S.searchPh || 'Search Kanji / word...')}" autocomplete="off" />` +
          `<button type="button" class="lk-search-clear" id="lk-search-clear" hidden aria-label="Clear">${iconSvg('x', true)}</button>` +
          `<button type="submit" class="lk-search-submit">${escapeHtml(S.searchBtn || 'Go')}</button>` +
        `</form>` +
      `</div>` +
      `<nav class="lk-tabs" role="tablist">` +
        `<button type="button" class="lk-tab" data-tab="lookup">${iconSvg('book', true)}<span>${escapeHtml(S.tabLookup || 'Tra cứu')}</span></button>` +
        `<button type="button" class="lk-tab" data-tab="practice">${iconSvg('pen', true)}<span>${escapeHtml(S.tabPractice || 'Luyện nét')}</span></button>` +
        `<button type="button" class="lk-tab" data-tab="save">${iconSvg('bookmark', true)}<span>${escapeHtml(S.tabSave || 'Lưu từ')}</span></button>` +
      `</nav>` +
      `<div class="lk-body" id="lk-drawer-body"></div>` +
      `<footer class="lk-footer">` +
        `<span class="lk-tabular">v4.0</span>` +
        `<button type="button" class="lk-link-btn" id="lk-snip-footer-btn">${escapeHtml(S.snipScanAll ? (LOCALE === 'en' ? 'Snip OCR (Ctrl+Shift+K)' : 'Quét ảnh (Ctrl+Shift+K)') : 'OCR')}</button>` +
      `</footer>`;

    shadowRoot.appendChild(el);
    drawerEl = el;

    // Header actions
    el.querySelector('#lk-close-btn').onclick = closeDrawer;
    el.querySelector('#lk-web-btn').onclick = () => {
      const q = drawerState.query ? `/?text=${encodeURIComponent(drawerState.query)}` : '';
      window.open(`${settings.webAppUrl}${q}`, '_blank', 'noopener,noreferrer');
    };
    el.querySelector('#lk-wide-btn').onclick = () => {
      drawerState.wide = !drawerState.wide;
      el.classList.toggle('wide', drawerState.wide);
      const wb = el.querySelector('#lk-wide-btn');
      wb.innerHTML = iconSvg(drawerState.wide ? 'collapse' : 'expand');
      wb.title = drawerState.wide ? (S.collapse || 'Collapse') : (S.expand || 'Expand');
      if (activePracticePad) {
        setTimeout(() => activePracticePad && activePracticePad.resize(), 220);
      }
    };
    el.querySelector('#lk-theme-btn').onclick = () => {
      const order = ['auto', 'light', 'dark'];
      const next = order[(order.indexOf(settings.themeMode) + 1) % order.length];
      settings.themeMode = next;
      if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.sync) {
        chrome.storage.sync.set({ themeMode: next });
      }
      applyTheme();
    };
    el.querySelector('#lk-snip-footer-btn').onclick = () => {
      closeDrawer();
      sendRuntime({ action: 'TRIGGER_CAPTURE_SCREEN' });
    };

    // Search form
    const form = el.querySelector('#lk-search-form');
    const input = el.querySelector('#lk-search-input');
    const clearBtn = el.querySelector('#lk-search-clear');
    input.addEventListener('input', () => {
      clearBtn.hidden = !input.value;
    });
    clearBtn.onclick = () => {
      input.value = '';
      clearBtn.hidden = true;
      input.focus();
    };
    form.onsubmit = (e) => {
      e.preventDefault();
      const q = input.value.trim();
      if (!q) return;
      drawerState.ocrImageUrl = '';
      drawerState.ocrText = '';
      drawerState.ocrNote = '';
      applyQuery(q, 'lookup');
    };

    // Tab switching
    el.querySelectorAll('.lk-tab').forEach((btn) => {
      btn.onclick = () => {
        const nextTab = btn.dataset.tab;
        if (!nextTab) return;
        if (nextTab === 'practice' && !drawerState.selectedChar && drawerState.kanjis.length > 0) {
          drawerState.selectedChar = drawerState.kanjis[0];
        }
        switchTab(nextTab);
      };
    });

    applyTheme();
    return el;
  }

  function openDrawer(opts) {
    const o = opts || {};
    ensureDrawerDom();
    drawerState.open = true;
    drawerEl.classList.remove('closing');

    if ('ocrImageUrl' in o) drawerState.ocrImageUrl = o.ocrImageUrl || '';
    if ('ocrText' in o) drawerState.ocrText = o.ocrText || '';
    if ('ocrLoading' in o) drawerState.ocrLoading = Boolean(o.ocrLoading);
    if ('ocrNote' in o) drawerState.ocrNote = o.ocrNote || '';

    const text = typeof o.text === 'string' ? o.text.trim() : drawerState.query;
    const tab = o.tab || 'lookup';

    if (tab === 'save') {
      const isSentence = text.length > 18 || /[。！？\n]/.test(text);
      drawerState.saveDraft = {
        word: isSentence ? '' : text.slice(0, 80),
        reading: '',
        meaning: '',
        exampleJp: isSentence ? text.slice(0, 300) : '',
      };
      if (text) {
        drawerState.query = text;
        drawerState.kanjis = extractKanji(text);
        if (!drawerState.selectedChar && drawerState.kanjis.length > 0) {
          drawerState.selectedChar = drawerState.kanjis[0];
        }
      }
      syncSearchInput();
      switchTab('save');
      return;
    }

    if (typeof o.text === 'string' && text) {
      applyQuery(text, tab);
    } else {
      syncSearchInput();
      switchTab(tab);
    }
  }

  function closeDrawer() {
    destroyStrokeControllers();
    svgSessionId += 1;
    dictSessionId += 1;
    drawerState.open = false;
    if (drawerEl) {
      drawerEl.classList.add('closing');
      const toRemove = drawerEl;
      drawerEl = null;
      setTimeout(() => toRemove.remove(), 200);
    }
  }

  function syncSearchInput() {
    if (!drawerEl) return;
    const input = drawerEl.querySelector('#lk-search-input');
    const clearBtn = drawerEl.querySelector('#lk-search-clear');
    if (input) input.value = drawerState.query;
    if (clearBtn) clearBtn.hidden = !drawerState.query;
  }

  function applyQuery(text, tab) {
    drawerState.query = String(text || '').trim().slice(0, 300);
    drawerState.kanjis = extractKanji(drawerState.query);
    if (drawerState.kanjis.length > 0) {
      drawerState.selectedChar = drawerState.kanjis[0];
    } else {
      drawerState.selectedChar = '';
    }
    syncSearchInput();
    switchTab(tab || 'lookup');
    // Fetch live vocabulary meaning when searching a Japanese word/phrase (first clause up to 40 chars)
    const lookupTerm = drawerState.query.split(/[\n。！？]/)[0].trim().slice(0, 40);
    if (lookupTerm && hasJapaneseChars(lookupTerm)) {
      lookupOnlineVocab(lookupTerm);
    } else {
      drawerState.vocabItems = [];
      drawerState.vocabLoading = false;
      if (drawerState.tab === 'lookup') renderLookupBody();
    }
  }

  function switchTab(tab) {
    destroyStrokeControllers();
    drawerState.tab = tab;
    if (!drawerEl) return;
    drawerEl.querySelectorAll('.lk-tab').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.tab === tab);
    });
    if (tab === 'lookup') renderLookupBody();
    else if (tab === 'practice') renderPracticeTab();
    else if (tab === 'save') renderSaveTab();
  }

  // ---------- Tab 1: Lookup (Vocab JP->VI + Kanji Breakdown) ----------
  function renderLookupBody() {
    if (!drawerEl || drawerState.tab !== 'lookup') return;
    const body = drawerEl.querySelector('#lk-drawer-body');
    if (!body) return;

    const parts = [];

    // OCR Banner (safe data:image/ URL check)
    if (drawerState.ocrImageUrl && isSafeImageDataUrl(drawerState.ocrImageUrl)) {
      parts.push(
        `<div class="lk-ocr-banner">` +
          `<img src="${drawerState.ocrImageUrl}" class="lk-ocr-thumb" alt="OCR" />` +
          `<div class="lk-ocr-info">` +
            `<div>${escapeHtml(drawerState.ocrLoading ? (S.ocrScanning || 'Đang nhận diện chữ...') : (S.ocrResultPrefix || 'Ảnh đã quét'))}</div>` +
            (drawerState.ocrText
              ? `<div class="lk-ocr-text">${escapeHtml(drawerState.ocrText)}</div>`
              : '') +
          `</div>` +
        `</div>`
      );
    }
    if (drawerState.ocrNote) {
      parts.push(`<div class="lk-notice warn">${escapeHtml(drawerState.ocrNote)}</div>`);
    }

    if (!drawerState.query && !drawerState.ocrLoading) {
      parts.push(
        `<div class="lk-empty">` +
          `${iconSvg('search')}` +
          `<div class="lk-empty-title">${escapeHtml(S.emptyLookupTitle || 'Nhập hoặc bôi đen chữ Nhật')}</div>` +
          `<div class="lk-empty-desc">${escapeHtml(S.emptyLookupDesc || '')}</div>` +
        `</div>`
      );
      body.innerHTML = parts.join('');
      return;
    }

    // Online Vocabulary Section
    if (drawerState.vocabLoading || drawerState.vocabItems.length > 0 || drawerState.vocabOffline) {
      const hasViTranslation =
        LOCALE !== 'en' &&
        drawerState.vocabItems.some((it) => Boolean(it.shortVi || (it.sensesVi && it.sensesVi.length)));

      parts.push(
        `<section>` +
          `<div class="lk-section-head">` +
            `<span class="lk-section-label">${escapeHtml(S.vocabSection || 'Từ vựng')}</span>` +
            (hasViTranslation
              ? `<button type="button" class="lk-link-btn" id="lk-toggle-en">${escapeHtml(drawerState.showOriginalEn ? (S.hideOriginalEn || 'Ẩn gốc EN') : (S.showOriginalEn || 'Xem gốc EN'))}</button>`
              : '') +
          `</div>`
      );

      if (drawerState.vocabLoading && drawerState.vocabItems.length === 0) {
        parts.push(`<div class="lk-notice" style="margin-top:8px;">${escapeHtml(S.lookupLoading || 'Đang tìm nghĩa từ vựng...')}</div>`);
      } else if (drawerState.vocabOffline && drawerState.vocabItems.length === 0) {
        parts.push(`<div class="lk-notice" style="margin-top:8px;">${escapeHtml(S.lookupOffline || 'Đang hiển thị dữ liệu offline.')}</div>`);
      } else {
        parts.push(`<div class="lk-vocab-list">`);
        drawerState.vocabItems.forEach((it, idx) => {
          const word = String(it.word || it.reading || '');
          const reading = it.word && it.reading && it.reading !== it.word ? String(it.reading) : '';
          const hv = SHOW_HV
            ? extractKanji(word).map((c) => SINO_MAP[c] || getKanjiDetails(c).hanviet || '').filter(Boolean).join(' ')
            : '';
          const enGloss = (it.senses || []).slice(0, 2).map((s) => (s.glosses || []).join(', ')).filter(Boolean).join(' · ');
          const viGloss = it.shortVi || (Array.isArray(it.sensesVi) && it.sensesVi.filter(Boolean).slice(0, 2).join(' · ')) || '';
          const primaryGloss = LOCALE === 'en' ? (enGloss || viGloss) : (viGloss || enGloss);

          const metaBits = [];
          if (hv) metaBits.push(`<span class="lk-meta-hv">${escapeHtml(hv)}</span>`);
          if (it.jlpt) metaBits.push(`<span class="lk-meta-jlpt lk-tabular">${escapeHtml(it.jlpt)}</span>`);

          parts.push(
            `<article class="lk-vocab-item">` +
              `<div class="lk-vocab-top">` +
                `<div class="lk-vocab-word-group">` +
                  `<span class="lk-vocab-word">${escapeHtml(word)}</span>` +
                  (reading ? `<span class="lk-vocab-reading">${escapeHtml(reading)}</span>` : '') +
                `</div>` +
                `<div class="lk-inline-actions">` +
                  `<button type="button" class="lk-icon-btn" data-speak="${escapeHtml(word)}" title="${escapeHtml(S.speak || 'Speak')}">${iconSvg('volume', true)}</button>` +
                  `<button type="button" class="lk-icon-btn" data-save-idx="${idx}" title="${escapeHtml(S.saveThisWord || 'Save')}">${iconSvg('bookmark', true)}</button>` +
                `</div>` +
              `</div>` +
              (metaBits.length > 0 ? `<div class="lk-meta-line">${metaBits.join('<span>·</span>')}</div>` : '') +
              (primaryGloss ? `<div class="lk-vocab-gloss">${escapeHtml(primaryGloss)}</div>` : '') +
              (drawerState.showOriginalEn && LOCALE !== 'en' && viGloss && enGloss
                ? `<div class="lk-vocab-en-box"><div class="lk-vocab-en-label">${escapeHtml(S.originalEnLabel || 'English')}</div>${escapeHtml(enGloss)}</div>`
                : '') +
            `</article>`
          );
        });
        parts.push(`</div>`);
      }
      parts.push(`</section>`);
    }

    // Kanji Breakdown Section
    parts.push(`<section>`);
    parts.push(
      `<div class="lk-section-head">` +
        `<span class="lk-section-label lk-tabular">${escapeHtml(S.kanjiSection || 'Kanji')} (${drawerState.kanjis.length})</span>` +
      `</div>`
    );

    if (drawerState.kanjis.length === 0) {
      if (!drawerState.ocrLoading && drawerState.vocabItems.length === 0) {
        parts.push(
          `<div class="lk-empty" style="padding:20px 12px;">` +
            `<div class="lk-empty-title">${escapeHtml(S.noKanjiTitle || 'Không tìm thấy chữ Kanji')}</div>` +
            `<div class="lk-empty-desc">${escapeHtml(S.noKanjiDesc || '')}</div>` +
          `</div>`
        );
      }
    } else {
      parts.push(`<div class="lk-kanji-list" style="margin-top:8px;">`);
      drawerState.kanjis.forEach((ch, idx) => {
        const info = getKanjiDetails(ch);
        const meta = [];
        if (SHOW_HV && info.hanviet) meta.push(`<span class="lk-meta-hv">${escapeHtml(info.hanviet)}</span>`);
        if (info.jlpt && info.jlpt !== '-') meta.push(`<span class="lk-meta-jlpt">${escapeHtml(info.jlpt)}</span>`);
        if (info.strokeCount) meta.push(`<span class="lk-tabular">${info.strokeCount} ${escapeHtml(S.strokeUnit || 'nét')}</span>`);
        if (info.radical && info.radical !== '-') meta.push(`<span>${escapeHtml(S.radicalLabel || 'Bộ')} ${escapeHtml(info.radical)}</span>`);

        parts.push(
          `<button type="button" class="lk-kanji-row" data-char="${escapeHtml(ch)}">` +
            `<div class="lk-kanji-thumb" id="lk-thumb-${idx}"><span class="lk-kanji-thumb-fallback">${escapeHtml(ch)}</span></div>` +
            `<div class="lk-kanji-row-body">` +
              `<div class="lk-kanji-row-head">` +
                `<div class="lk-kanji-row-title"><span class="lk-kanji-glyph">${escapeHtml(ch)}</span></div>` +
                `<span class="lk-meta-line" style="color:var(--lk-accent-text);font-weight:600;">${escapeHtml(S.practiceBtn || 'Luyện nét')} →</span>` +
              `</div>` +
              `<div class="lk-meta-line">${meta.join('<span>·</span>')}</div>` +
              `<div class="lk-kanji-meaning">${escapeHtml(info.meaning)}</div>` +
            `</div>` +
          `</button>`
        );
      });
      parts.push(`</div>`);
    }
    parts.push(`</section>`);

    body.innerHTML = parts.join('');

    // Wire events safely
    const toggleEnBtn = body.querySelector('#lk-toggle-en');
    if (toggleEnBtn) {
      toggleEnBtn.onclick = () => {
        drawerState.showOriginalEn = !drawerState.showOriginalEn;
        renderLookupBody();
      };
    }

    body.querySelectorAll('[data-speak]').forEach((btn) => {
      btn.onclick = (e) => {
        e.stopPropagation();
        speakJapanese(btn.dataset.speak);
      };
    });

    body.querySelectorAll('[data-save-idx]').forEach((btn) => {
      btn.onclick = (e) => {
        e.stopPropagation();
        const it = drawerState.vocabItems[Number(btn.dataset.saveIdx)];
        if (!it) return;
        const viGloss = it.shortVi || (Array.isArray(it.sensesVi) && it.sensesVi[0]) || '';
        const enGloss = (it.senses || []).slice(0, 1).map((s) => (s.glosses || []).join(', ')).join('');
        drawerState.saveDraft = {
          word: String(it.word || it.reading || ''),
          reading: String(it.reading || ''),
          meaning: LOCALE === 'en' ? (enGloss || viGloss) : (viGloss || enGloss),
          exampleJp: '',
        };
        switchTab('save');
      };
    });

    body.querySelectorAll('.lk-kanji-row').forEach((row) => {
      row.onclick = () => {
        drawerState.selectedChar = row.dataset.char || '';
        switchTab('practice');
      };
    });

    // Hydrate mini KanjiVG SVG previews asynchronously without race conditions
    const thumbSid = dictSessionId;
    drawerState.kanjis.slice(0, 16).forEach(async (ch, idx) => {
      const parsed = await fetchParsedSvg(ch);
      if (!parsed || thumbSid !== dictSessionId || !drawerEl || drawerState.tab !== 'lookup') return;
      const box = drawerEl.querySelector(`#lk-thumb-${idx}`);
      if (box && ENGINE) {
        box.replaceChildren(ENGINE.createStaticPreviewSvg(parsed, { isDark: isDarkActive(), multicolor: false }));
      }
    });
  }

  // ---------- Tab 2: Stroke Order Animation & Scored Handwriting Practice ----------
  function renderPracticeTab() {
    destroyStrokeControllers();
    if (!drawerEl || drawerState.tab !== 'practice') return;
    const body = drawerEl.querySelector('#lk-drawer-body');
    if (!body) return;

    const char = drawerState.selectedChar || drawerState.kanjis[0] || extractKanji(drawerState.query)[0] || '';
    if (!char) {
      body.innerHTML =
        `<div class="lk-empty">` +
          `${iconSvg('pen')}` +
          `<div class="lk-empty-title">${escapeHtml(S.noKanjiTitle || 'Chưa có chữ Kanji')}</div>` +
          `<div class="lk-empty-desc">${escapeHtml(S.emptyLookupDesc || '')}</div>` +
        `</div>`;
      return;
    }

    drawerState.selectedChar = char;
    const info = getKanjiDetails(char);
    const charIdx = drawerState.kanjis.indexOf(char);
    const isAnim = drawerState.practiceMode === 'anim';

    const stripHtml = drawerState.kanjis.length > 1
      ? `<div class="lk-char-strip">` +
          drawerState.kanjis.map((c) =>
            `<button type="button" class="lk-char-chip ${c === char ? 'active' : ''}" data-pick-char="${escapeHtml(c)}">${escapeHtml(c)}</button>`
          ).join('') +
        `</div>`
      : '';

    const stageControlsHtml = isAnim
      ? `<div class="lk-ctrl-row">` +
          `<button type="button" class="lk-btn compact" id="lk-anim-prev" title="${escapeHtml(S.prevStroke || 'Prev')}">${iconSvg('prev', true)}</button>` +
          `<button type="button" class="lk-btn primary" id="lk-anim-play">${iconSvg('pause', true)}<span>${escapeHtml(S.pause || 'Dừng')}</span></button>` +
          `<button type="button" class="lk-btn compact" id="lk-anim-next" title="${escapeHtml(S.nextStroke || 'Next')}">${iconSvg('next', true)}</button>` +
          `<button type="button" class="lk-btn compact" id="lk-anim-replay" title="${escapeHtml(S.replay || 'Replay')}">${iconSvg('replay', true)}</button>` +
          `<button type="button" class="lk-btn compact lk-tabular" id="lk-anim-speed">${strokePrefs.speed.toFixed(1)}×</button>` +
        `</div>` +
        `<div class="lk-ctrl-row">` +
          `<button type="button" class="lk-btn compact ${strokePrefs.loop ? 'toggled' : ''}" id="lk-opt-loop">${escapeHtml(S.loop || 'Lặp')}</button>` +
          `<button type="button" class="lk-btn compact ${strokePrefs.multicolor ? 'toggled' : ''}" id="lk-opt-color">${escapeHtml(S.multicolor || 'Đa màu')}</button>` +
          `<button type="button" class="lk-btn compact ${strokePrefs.showNumbers ? 'toggled' : ''}" id="lk-opt-num">${escapeHtml(S.numbers || 'Số nét')}</button>` +
          `<button type="button" class="lk-btn compact ${strokePrefs.showGhost ? 'toggled' : ''}" id="lk-opt-ghost">${escapeHtml(S.ghost || 'Nét mờ')}</button>` +
        `</div>`
      : `<div class="lk-ctrl-row">` +
          `<button type="button" class="lk-btn compact" id="lk-pad-undo" disabled>${iconSvg('undo', true)}<span>${escapeHtml(S.undo || 'Hoàn tác')}</span></button>` +
          `<button type="button" class="lk-btn compact" id="lk-pad-hint">${iconSvg('hint', true)}<span>${escapeHtml(S.hint || 'Gợi ý')}</span></button>` +
          `<button type="button" class="lk-btn compact ${strokePrefs.showGhost ? 'toggled' : ''}" id="lk-pad-ghost">${iconSvg(strokePrefs.showGhost ? 'eye' : 'eyeOff', true)}<span>${escapeHtml(S.ghost || 'Nét mờ')}</span></button>` +
          `<button type="button" class="lk-btn compact" id="lk-pad-clear">${iconSvg('trash', true)}<span>${escapeHtml(S.clear || 'Xóa')}</span></button>` +
        `</div>`;

    const metaBits = [];
    if (SHOW_HV && info.hanviet) metaBits.push(`<span class="lk-meta-hv">${escapeHtml(info.hanviet)}</span>`);
    if (info.jlpt && info.jlpt !== '-') metaBits.push(`<span class="lk-meta-jlpt">${escapeHtml(info.jlpt)}</span>`);
    if (info.strokeCount) metaBits.push(`<span class="lk-tabular" id="lk-header-strokes">${info.strokeCount} ${escapeHtml(S.strokeUnit || 'nét')}</span>`);

    const onStr = info.onyomi.length ? info.onyomi.join(', ') : '-';
    const kunStr = info.kunyomi.length ? info.kunyomi.join(', ') : '-';

    const compoundsHtml = info.examples.length > 0
      ? `<div class="lk-detail-block">` +
          `<div class="lk-section-label">${escapeHtml(S.compoundsTitle || 'Từ ghép thường gặp')}</div>` +
          `<div>` +
            info.examples.slice(0, 6).map((ex) =>
              `<div class="lk-compound-row">` +
                `<div class="lk-compound-jp">${escapeHtml(ex.word)}<span class="lk-compound-read">${escapeHtml(ex.reading || ex.hiragana || '')}</span></div>` +
                `<div class="lk-compound-vi">${escapeHtml(ex.meaning || '')}</div>` +
              `</div>`
            ).join('') +
          `</div>` +
        `</div>`
      : '';

    body.innerHTML =
      stripHtml +
      `<div class="lk-practice-head">` +
        `<div class="lk-practice-identity">` +
          `<span class="lk-practice-glyph">${escapeHtml(char)}</span>` +
          `<div class="lk-meta-line">${metaBits.join('<span>·</span>')}</div>` +
          `<button type="button" class="lk-icon-btn" id="lk-practice-speak" title="${escapeHtml(S.speak || 'Speak')}">${iconSvg('volume', true)}</button>` +
        `</div>` +
        `<div class="lk-segmented">` +
          `<button type="button" class="lk-seg-btn ${isAnim ? 'active' : ''}" data-mode="anim">${escapeHtml(S.modeAnim || 'Hoạt ảnh')}</button>` +
          `<button type="button" class="lk-seg-btn ${!isAnim ? 'active' : ''}" data-mode="trace">${escapeHtml(S.modeTrace || 'Tập viết')}</button>` +
        `</div>` +
      `</div>` +
      `<div class="lk-stage-wrap">` +
        `<div class="lk-stage-meta">` +
          `<span class="lk-stage-status" id="lk-stage-status">${escapeHtml(S.loadingSvg || 'Đang tải nét vẽ...')}</span>` +
          `<span class="lk-tabular" id="lk-stage-counter">—</span>` +
        `</div>` +
        `<div class="lk-stage-box" id="lk-stage-box">` +
          (isAnim
            ? `<div id="lk-anim-mount" style="width:100%;height:100%;"></div>`
            : `<canvas class="lk-practice-canvas" id="lk-practice-canvas"></canvas>`) +
        `</div>` +
        `<div class="lk-progress-track"><div class="lk-progress-fill" id="lk-stage-progress"></div></div>` +
        stageControlsHtml +
        (!isAnim
          ? `<div class="lk-meta-line" style="text-align:center;" id="lk-trace-hint">${escapeHtml(strokePrefs.showGhost ? (S.traceHint || '') : (S.traceBlindHint || ''))}</div>`
          : '') +
      `</div>` +
      (isAnim
        ? `<div class="lk-detail-block" id="lk-gallery-wrap" hidden>` +
            `<div class="lk-section-label">${escapeHtml(S.strokeGalleryTitle || 'Thứ tự từng nét')}</div>` +
            `<div class="lk-gallery-grid" id="lk-gallery-grid"></div>` +
          `</div>`
        : '') +
      `<div class="lk-detail-block">` +
        `<div class="lk-kv-grid">` +
          `<span class="lk-kv-k">${escapeHtml(S.meaningLabel || 'Nghĩa')}</span><span class="lk-kv-v">${escapeHtml(info.meaning)}</span>` +
          `<span class="lk-kv-k">${escapeHtml(S.onLabel || 'On')}</span><span class="lk-kv-v">${escapeHtml(onStr)}</span>` +
          `<span class="lk-kv-k">${escapeHtml(S.kunLabel || 'Kun')}</span><span class="lk-kv-v">${escapeHtml(kunStr)}</span>` +
          `<span class="lk-kv-k">${escapeHtml(S.radicalLabel || 'Bộ')}</span><span class="lk-kv-v">${escapeHtml(info.radical)}</span>` +
        `</div>` +
      `</div>` +
      compoundsHtml;

    // Bind navigation
    body.querySelectorAll('[data-pick-char]').forEach((b) => {
      b.onclick = () => {
        drawerState.selectedChar = b.dataset.pickChar;
        renderPracticeTab();
      };
    });
    body.querySelector('#lk-practice-speak').onclick = () => speakJapanese(char);
    body.querySelectorAll('[data-mode]').forEach((b) => {
      b.onclick = () => {
        drawerState.practiceMode = b.dataset.mode;
        renderPracticeTab();
      };
    });

    // Hydrate authentic KanjiVG strokes
    const session = ++svgSessionId;
    fetchParsedSvg(char).then((parsed) => {
      if (session !== svgSessionId || !drawerEl || drawerState.tab !== 'practice') return;
      currentParsedSvg = parsed;
      const statusEl = drawerEl.querySelector('#lk-stage-status');
      const counterEl = drawerEl.querySelector('#lk-stage-counter');
      const progressEl = drawerEl.querySelector('#lk-stage-progress');
      const stageBox = drawerEl.querySelector('#lk-stage-box');
      const strokesHeader = drawerEl.querySelector('#lk-header-strokes');

      if (!parsed || !ENGINE) {
        if (statusEl) statusEl.textContent = isAnim ? (S.svgFallbackNote || 'Chưa tải được dữ liệu nét vẽ.') : (S.noSvgForPractice || '');
        if (stageBox) {
          stageBox.innerHTML = `<div style="font-size:138px;font-weight:700;color:var(--lk-text);line-height:1;">${escapeHtml(char)}</div>`;
        }
        return;
      }

      if (strokesHeader) {
        strokesHeader.textContent = `${parsed.strokes.length} ${S.strokeUnit || 'nét'}`;
      }

      if (isAnim) {
        mountStrokeAnimation(parsed, statusEl, counterEl, progressEl);
      } else {
        mountHandwritingPad(parsed, char, charIdx, statusEl, counterEl, progressEl, stageBox);
      }
    });
  }

  function renderStrokeGallery(parsed) {
    if (!drawerEl || !ENGINE) return;
    const wrap = drawerEl.querySelector('#lk-gallery-wrap');
    const grid = drawerEl.querySelector('#lk-gallery-grid');
    if (!wrap || !grid) return;

    wrap.hidden = false;
    grid.replaceChildren();

    parsed.strokes.forEach((_, idx) => {
      const cell = document.createElement('button');
      cell.type = 'button';
      cell.className = `lk-gallery-cell ${idx === drawerState.activeStrokeIdx ? 'active' : ''}`;
      cell.dataset.strokeIdx = String(idx);

      const num = document.createElement('span');
      num.className = 'lk-gallery-num';
      num.textContent = String(idx + 1);
      cell.appendChild(num);

      cell.appendChild(ENGINE.createStaticPreviewSvg(parsed, {
        isDark: isDarkActive(),
        activeUpTo: idx,
        highlightIndex: idx,
      }));

      cell.onclick = () => {
        drawerState.activeStrokeIdx = idx;
        if (activeAnimator) activeAnimator.stepTo(idx);
        highlightGalleryCell(idx);
      };
      grid.appendChild(cell);
    });
  }

  function highlightGalleryCell(idx) {
    if (!drawerEl) return;
    drawerEl.querySelectorAll('.lk-gallery-cell').forEach((c) => {
      c.classList.toggle('active', Number(c.dataset.strokeIdx) === idx);
    });
  }

  function mountStrokeAnimation(parsed, statusEl, counterEl, progressEl) {
    const mount = drawerEl.querySelector('#lk-anim-mount');
    const playBtn = drawerEl.querySelector('#lk-anim-play');
    if (!mount || !ENGINE) return;

    drawerState.activeStrokeIdx = 0;

    function syncPlayBtn(playing) {
      if (!playBtn) return;
      playBtn.innerHTML = `${iconSvg(playing ? 'pause' : 'play', true)}<span>${escapeHtml(playing ? (S.pause || 'Dừng') : (S.resume || 'Tiếp tục'))}</span>`;
    }

    activeAnimator = ENGINE.createStrokeAnimator(
      mount,
      parsed,
      {
        playing: true,
        speed: strokePrefs.speed,
        loop: strokePrefs.loop,
        multicolor: strokePrefs.multicolor,
        showNumbers: strokePrefs.showNumbers,
        showGhost: strokePrefs.showGhost,
        isDark: isDarkActive(),
      },
      {
        onProgress(p) {
          const displayIdx = p.completed ? p.total : Math.min(p.strokeIndex + 1, p.total);
          if (statusEl) {
            statusEl.className = p.completed ? 'lk-stage-status ok' : 'lk-stage-status';
            statusEl.textContent = p.completed
              ? `${S.completeTitle || 'Hoàn tất'}`
              : `${S.strokeLabel || 'Nét'} ${displayIdx} / ${p.total}`;
          }
          if (counterEl) counterEl.textContent = `${p.strokeIndex}/${p.total}`;
          if (progressEl) progressEl.style.width = `${Math.round((p.strokeIndex / Math.max(1, p.total)) * 100)}%`;
          const activeCell = p.completed ? p.total - 1 : Math.max(0, p.strokeIndex);
          drawerState.activeStrokeIdx = activeCell;
          highlightGalleryCell(activeCell);
          syncPlayBtn(p.playing);
        },
      }
    );

    renderStrokeGallery(parsed);

    playBtn.onclick = () => {
      if (!activeAnimator) return;
      const isNowPlaying = activeAnimator.togglePlay();
      syncPlayBtn(isNowPlaying);
    };
    drawerEl.querySelector('#lk-anim-prev').onclick = () => activeAnimator && activeAnimator.stepBackOne();
    drawerEl.querySelector('#lk-anim-next').onclick = () => activeAnimator && activeAnimator.stepForwardOne();
    drawerEl.querySelector('#lk-anim-replay').onclick = () => activeAnimator && activeAnimator.replay();

    const speedBtn = drawerEl.querySelector('#lk-anim-speed');
    speedBtn.onclick = () => {
      const steps = [0.5, 1.0, 1.5, 2.0];
      const next = steps[(steps.indexOf(strokePrefs.speed) + 1) % steps.length];
      strokePrefs.speed = next;
      speedBtn.textContent = `${next.toFixed(1)}×`;
      if (activeAnimator) activeAnimator.updateOptions({ speed: next });
    };

    const optLoop = drawerEl.querySelector('#lk-opt-loop');
    optLoop.onclick = () => {
      strokePrefs.loop = !strokePrefs.loop;
      optLoop.classList.toggle('toggled', strokePrefs.loop);
      if (activeAnimator) activeAnimator.updateOptions({ loop: strokePrefs.loop });
    };

    const optColor = drawerEl.querySelector('#lk-opt-color');
    optColor.onclick = () => {
      strokePrefs.multicolor = !strokePrefs.multicolor;
      optColor.classList.toggle('toggled', strokePrefs.multicolor);
      if (activeAnimator) activeAnimator.updateOptions({ multicolor: strokePrefs.multicolor });
    };

    const optNum = drawerEl.querySelector('#lk-opt-num');
    optNum.onclick = () => {
      strokePrefs.showNumbers = !strokePrefs.showNumbers;
      optNum.classList.toggle('toggled', strokePrefs.showNumbers);
      if (activeAnimator) activeAnimator.updateOptions({ showNumbers: strokePrefs.showNumbers });
    };

    const optGhost = drawerEl.querySelector('#lk-opt-ghost');
    optGhost.onclick = () => {
      strokePrefs.showGhost = !strokePrefs.showGhost;
      optGhost.classList.toggle('toggled', strokePrefs.showGhost);
      if (activeAnimator) activeAnimator.updateOptions({ showGhost: strokePrefs.showGhost });
    };
  }

  function mountHandwritingPad(parsed, char, charIdx, statusEl, counterEl, progressEl, stageBox) {
    const canvas = drawerEl.querySelector('#lk-practice-canvas');
    const undoBtn = drawerEl.querySelector('#lk-pad-undo');
    const hintBtn = drawerEl.querySelector('#lk-pad-hint');
    const ghostBtn = drawerEl.querySelector('#lk-pad-ghost');
    const clearBtn = drawerEl.querySelector('#lk-pad-clear');
    const hintLabel = drawerEl.querySelector('#lk-trace-hint');
    if (!canvas || !ENGINE) return;

    function clearOverlay() {
      const old = stageBox.querySelector('.lk-stage-overlay-msg');
      if (old) old.remove();
    }

    activePracticePad = ENGINE.createPracticePad(
      canvas,
      parsed,
      { showGhost: strokePrefs.showGhost, isDark: isDarkActive() },
      {
        onUpdate(u) {
          if (undoBtn) undoBtn.disabled = !u.canUndo;
          if (counterEl) counterEl.textContent = `${u.currentIdx}/${u.total}`;
          if (progressEl) progressEl.style.width = `${Math.round((u.currentIdx / Math.max(1, u.total)) * 100)}%`;

          if (statusEl) {
            if (u.feedback && !u.feedback.ok) {
              statusEl.className = 'lk-stage-status warn';
              statusEl.textContent = S[u.feedback.reason] || S.errOffPath || 'Thử lại';
              stageBox.classList.remove('shake');
              void stageBox.offsetWidth;
              stageBox.classList.add('shake');
            } else if (u.completed) {
              statusEl.className = 'lk-stage-status ok';
              statusEl.textContent = `${S.completeTitle || 'Hoàn thành'} · ${u.avgScore}%`;
            } else if (u.feedback && u.feedback.ok) {
              statusEl.className = 'lk-stage-status ok';
              statusEl.textContent = `${S.strokeLabel || 'Nét'} ${u.currentIdx}/${u.total} · ${u.feedback.score}%`;
            } else {
              statusEl.className = 'lk-stage-status';
              statusEl.textContent = `${S.strokeLabel || 'Nét'} ${u.currentIdx + 1} / ${u.total}`;
            }
          }

          clearOverlay();
          if (u.completed) {
            const hasNext = charIdx >= 0 && charIdx < drawerState.kanjis.length - 1;
            const ov = document.createElement('div');
            ov.className = 'lk-stage-overlay-msg';
            ov.innerHTML =
              `<div class="lk-section-label">${escapeHtml(S.completeTitle || 'Hoàn thành chữ')} ${escapeHtml(char)}</div>` +
              `<div class="lk-score-value lk-tabular">${u.avgScore}%</div>` +
              `<div class="lk-meta-line lk-tabular">${escapeHtml(S.attemptsLabel || 'Số lần thử')}: ${u.attempts}</div>` +
              `<div class="lk-ctrl-row" style="margin-top:4px;">` +
                `<button type="button" class="lk-btn" id="lk-ov-retry">${escapeHtml(S.retry || 'Viết lại')}</button>` +
                (hasNext
                  ? `<button type="button" class="lk-btn primary" id="lk-ov-next">${escapeHtml(S.nextKanji || 'Chữ tiếp')}</button>`
                  : '') +
              `</div>`;
            stageBox.appendChild(ov);
            ov.querySelector('#lk-ov-retry').onclick = () => {
              clearOverlay();
              if (activePracticePad) activePracticePad.clear();
            };
            const nxt = ov.querySelector('#lk-ov-next');
            if (nxt && hasNext) {
              nxt.onclick = () => {
                drawerState.selectedChar = drawerState.kanjis[charIdx + 1];
                renderPracticeTab();
              };
            }
          }
        },
      }
    );

    undoBtn.onclick = () => { clearOverlay(); activePracticePad && activePracticePad.undo(); };
    hintBtn.onclick = () => activePracticePad && activePracticePad.hint();
    clearBtn.onclick = () => { clearOverlay(); activePracticePad && activePracticePad.clear(); };
    ghostBtn.onclick = () => {
      strokePrefs.showGhost = !strokePrefs.showGhost;
      ghostBtn.classList.toggle('toggled', strokePrefs.showGhost);
      ghostBtn.innerHTML = `${iconSvg(strokePrefs.showGhost ? 'eye' : 'eyeOff', true)}<span>${escapeHtml(S.ghost || 'Nét mờ')}</span>`;
      if (hintLabel) hintLabel.textContent = strokePrefs.showGhost ? (S.traceHint || '') : (S.traceBlindHint || '');
      if (activePracticePad) activePracticePad.updateOptions({ showGhost: strokePrefs.showGhost });
    };
  }

  // ---------- Tab 3: Save Vocabulary & Anki Cloze ----------
  function renderSaveTab() {
    if (!drawerEl || drawerState.tab !== 'save') return;
    const body = drawerEl.querySelector('#lk-drawer-body');
    if (!body) return;

    const d = drawerState.saveDraft;
    body.innerHTML =
      `<form class="lk-form" id="lk-save-form">` +
        `<div class="lk-error" id="lk-save-error"></div>` +
        `<div class="lk-field">` +
          `<label class="lk-label" for="lk-f-word">${escapeHtml(S.saveWordLabel || 'Từ vựng')} *</label>` +
          `<input type="text" class="lk-input" id="lk-f-word" placeholder="${escapeHtml(S.saveWordPh || '')}" value="${escapeHtml(d.word)}" />` +
        `</div>` +
        `<div class="lk-field">` +
          `<label class="lk-label" for="lk-f-reading">${escapeHtml(S.saveReadingLabel || 'Âm đọc')}</label>` +
          `<input type="text" class="lk-input" id="lk-f-reading" placeholder="${escapeHtml(S.saveReadingPh || '')}" value="${escapeHtml(d.reading)}" />` +
        `</div>` +
        `<div class="lk-field">` +
          `<label class="lk-label" for="lk-f-meaning">${escapeHtml(S.saveMeaningLabel || 'Nghĩa')}</label>` +
          `<input type="text" class="lk-input" id="lk-f-meaning" placeholder="${escapeHtml(S.saveMeaningPh || '')}" value="${escapeHtml(d.meaning)}" />` +
        `</div>` +
        `<div class="lk-field">` +
          `<label class="lk-label" for="lk-f-example">${escapeHtml(S.saveExampleLabel || 'Câu ví dụ')}</label>` +
          `<textarea class="lk-textarea" id="lk-f-example" rows="3" placeholder="${escapeHtml(S.saveExamplePh || '')}">${escapeHtml(d.exampleJp)}</textarea>` +
        `</div>` +
        `<label class="lk-check-row">` +
          `<input type="checkbox" id="lk-f-cloze" checked />` +
          `<span>${escapeHtml(S.saveClozeLabel || 'Tự động bọc Cloze Anki {{c1::từ}}')}</span>` +
        `</label>` +
        `<button type="submit" class="lk-btn primary" style="margin-top:4px;padding:9px 14px;">${iconSvg('external', true)}<span>${escapeHtml(S.saveSubmit || 'Lưu & Mở Kho Web')}</span></button>` +
      `</form>`;

    const form = body.querySelector('#lk-save-form');
    const errBox = body.querySelector('#lk-save-error');
    form.onsubmit = (e) => {
      e.preventDefault();
      const word = (body.querySelector('#lk-f-word').value || '').trim().slice(0, 100);
      const reading = (body.querySelector('#lk-f-reading').value || '').trim().slice(0, 120);
      const meaning = (body.querySelector('#lk-f-meaning').value || '').trim().slice(0, 200);
      let exampleJp = (body.querySelector('#lk-f-example').value || '').trim().slice(0, 350);
      const wrapCloze = Boolean(body.querySelector('#lk-f-cloze').checked);

      if (!word) {
        errBox.textContent = S.saveWordRequired || 'Vui lòng nhập từ vựng trước khi lưu.';
        errBox.style.display = 'block';
        return;
      }
      errBox.style.display = 'none';

      if (wrapCloze && exampleJp && !exampleJp.includes('{{c1::') && exampleJp.includes(word)) {
        exampleJp = exampleJp.replace(word, `{{c1::${word}}}`);
      }

      const payload = {
        word,
        reading,
        meaning,
        exampleJp,
        folderName: S.saveDefaultFolder || 'Từ vựng từ Extension',
      };
      window.open(
        `${settings.webAppUrl}/vocab?quickAddVocab=${encodeURIComponent(JSON.stringify(payload))}`,
        '_blank',
        'noopener,noreferrer'
      );
    };
  }

  // ---------- Retina DPR-Aware Screen Snipping & Real Vision OCR ----------
  function downscaleImageDataUrl(img, sx, sy, sw, sh, maxSide) {
    const ratio = Math.min(1, maxSide / Math.max(1, sw, sh));
    const dw = Math.max(1, Math.round(sw * ratio));
    const dh = Math.max(1, Math.round(sh * ratio));
    const c = document.createElement('canvas');
    c.width = dw;
    c.height = dh;
    const ctx = c.getContext('2d');
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, dw, dh);
    return c.toDataURL('image/png');
  }

  function downscaleDataUrlFromRaw(dataUrl, maxSide) {
    return new Promise((resolve) => {
      if (!isSafeImageDataUrl(dataUrl)) {
        resolve(null);
        return;
      }
      const img = new Image();
      img.onload = () => {
        resolve(downscaleImageDataUrl(img, 0, 0, img.naturalWidth, img.naturalHeight, maxSide));
      };
      img.onerror = () => resolve(null);
      img.src = dataUrl;
    });
  }

  function extractDomKanjiInRect(x, y, w, h) {
    const pts = [
      { x: x + w * 0.2, y: y + h * 0.2 },
      { x: x + w * 0.5, y: y + h * 0.5 },
      { x: x + w * 0.8, y: y + h * 0.8 },
      { x: x + w * 0.5, y: y + h * 0.2 },
      { x: x + w * 0.5, y: y + h * 0.8 },
    ];
    let found = [];
    for (const pt of pts) {
      const els = document.elementsFromPoint(pt.x, pt.y);
      for (const el of els) {
        if (el === hostDiv || el.id === 'luyen-kanji-v4-root') continue;
        const ks = extractKanji(el.innerText || el.textContent || '');
        if (ks.length > 0) found = found.concat(ks);
      }
    }
    return Array.from(new Set(found));
  }

  async function processOcrImageAndOpen(croppedUrl, domFallbackKanjis) {
    openDrawer({
      text: '',
      tab: 'lookup',
      ocrImageUrl: croppedUrl || '',
      ocrText: '',
      ocrLoading: Boolean(croppedUrl),
      ocrNote: '',
    });

    if (!croppedUrl) {
      const fallbackText = (domFallbackKanjis || []).join('');
      drawerState.ocrLoading = false;
      drawerState.ocrText = fallbackText;
      if (fallbackText) applyQuery(fallbackText, 'lookup');
      else renderLookupBody();
      return;
    }

    const res = await sendRuntime({ action: 'RUN_IMAGE_OCR', imageDataUrl: croppedUrl });
    if (!drawerState.open) return;

    drawerState.ocrLoading = false;
    if (res && res.ok) {
      const txt = String(res.text || '').trim();
      drawerState.ocrText = txt;
      if (txt) {
        applyQuery(txt, 'lookup');
      } else {
        drawerState.ocrNote = S.ocrEmptyNote || 'Không nhận diện được chữ tiếng Nhật trong ảnh.';
        renderLookupBody();
      }
      return;
    }

    // Graceful fallback to DOM text inside selected box when offline or server OCR unavailable
    const fb = Array.isArray(domFallbackKanjis) ? domFallbackKanjis.join('') : '';
    if (fb) {
      drawerState.ocrText = fb;
      drawerState.ocrNote = S.ocrFallbackNote || 'Chưa kết nối được OCR ảnh; đã lấy chữ có sẵn tại vùng chọn.';
      applyQuery(fb, 'lookup');
    } else {
      drawerState.ocrNote = (res && res.error) ? String(res.error) : (S.ocrEmptyNote || 'Không nhận diện được chữ trong ảnh.');
      renderLookupBody();
    }
  }

  function startScreenSnipping(imageUri) {
    if (snippingEl) {
      snippingEl.remove();
      snippingEl = null;
    }
    removeTooltip();

    const layer = document.createElement('div');
    layer.className = 'lk-snip-layer';

    const canvas = document.createElement('canvas');
    canvas.className = 'lk-snip-canvas';
    layer.appendChild(canvas);

    const hud = document.createElement('div');
    hud.className = 'lk-snip-hud';
    hud.innerHTML =
      `${iconSvg('crop', true)}` +
      `<span>${escapeHtml(S.snipPrompt || 'Kéo chuột chọn vùng chữ Nhật')}</span>` +
      `<button type="button" class="lk-hud-btn" id="lk-hud-all">${escapeHtml(S.snipScanAll || 'Quét trang')}</button>` +
      `<button type="button" class="lk-hud-btn cancel" id="lk-hud-cancel">${escapeHtml(S.snipCancel || 'Hủy (Esc)')}</button>`;
    layer.appendChild(hud);

    shadowRoot.appendChild(layer);
    snippingEl = layer;

    const ctx = canvas.getContext('2d');
    const dpr = Math.max(1, Math.min(3, window.devicePixelRatio || 1));
    canvas.width = Math.round(window.innerWidth * dpr);
    canvas.height = Math.round(window.innerHeight * dpr);

    let bgImg = null;
    if (imageUri && isSafeImageDataUrl(imageUri)) {
      bgImg = new Image();
      bgImg.onload = () => drawOverlay();
      bgImg.src = imageUri;
    }

    let selecting = false;
    let sx = 0, sy = 0, cx = 0, cy = 0;

    function drawOverlay() {
      const wCss = window.innerWidth;
      const hCss = window.innerHeight;
      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, wCss, hCss);

      if (bgImg && bgImg.complete && bgImg.naturalWidth > 0) {
        ctx.drawImage(bgImg, 0, 0, wCss, hCss);
      }

      ctx.fillStyle = 'rgba(15, 23, 42, 0.56)';
      ctx.fillRect(0, 0, wCss, hCss);

      if (selecting) {
        const x = Math.min(sx, cx);
        const y = Math.min(sy, cy);
        const w = Math.abs(cx - sx);
        const h = Math.abs(cy - sy);

        if (bgImg && bgImg.complete && bgImg.naturalWidth > 0) {
          const rx = bgImg.naturalWidth / wCss;
          const ry = bgImg.naturalHeight / hCss;
          ctx.drawImage(bgImg, x * rx, y * ry, w * rx, h * ry, x, y, w, h);
        } else {
          ctx.clearRect(x, y, w, h);
        }

        ctx.strokeStyle = '#2dd4bf';
        ctx.lineWidth = 2;
        ctx.strokeRect(x, y, w, h);

        const label = `${Math.round(w)} × ${Math.round(h)}`;
        const ly = y - 24 > 6 ? y - 24 : y + h + 6;
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(x, ly, 76, 19);
        ctx.fillStyle = '#5eead4';
        ctx.font = '600 11px ui-monospace, SFMono-Regular, monospace';
        ctx.fillText(label, x + 7, ly + 13);
      }
      ctx.restore();
    }

    drawOverlay();

    function cleanup() {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
      window.removeEventListener('keydown', onKey, true);
      if (snippingEl) {
        snippingEl.remove();
        snippingEl = null;
      }
    }

    function onDown(e) {
      if (e.target && e.target.closest && e.target.closest('.lk-snip-hud')) return;
      selecting = true;
      sx = cx = e.clientX;
      sy = cy = e.clientY;
      drawOverlay();
    }

    function onMove(e) {
      if (!selecting) return;
      cx = e.clientX;
      cy = e.clientY;
      drawOverlay();
    }

    function onUp() {
      if (!selecting) return;
      selecting = false;
      const x = Math.min(sx, cx);
      const y = Math.min(sy, cy);
      const w = Math.abs(cx - sx);
      const h = Math.abs(cy - sy);
      cleanup();

      if (w < 8 || h < 8) {
        const ks = extractDomKanjiInRect(x, y, 20, 20);
        if (ks.length > 0) openDrawer({ text: ks.join(''), tab: 'lookup' });
        return;
      }

      const domFallback = extractDomKanjiInRect(x, y, w, h);
      let croppedUrl = null;
      if (bgImg && bgImg.complete && bgImg.naturalWidth > 0) {
        try {
          const rx = bgImg.naturalWidth / window.innerWidth;
          const ry = bgImg.naturalHeight / window.innerHeight;
          croppedUrl = downscaleImageDataUrl(bgImg, x * rx, y * ry, w * rx, h * ry, 1024);
        } catch (_) {}
      }
      processOcrImageAndOpen(croppedUrl, domFallback);
    }

    function onKey(e) {
      if (e.key === 'Escape') {
        e.preventDefault();
        cleanup();
      }
    }

    layer.addEventListener('mousedown', onDown);
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    window.addEventListener('keydown', onKey, true);

    hud.querySelector('#lk-hud-cancel').onclick = (e) => { e.stopPropagation(); cleanup(); };
    hud.querySelector('#lk-hud-all').onclick = (e) => {
      e.stopPropagation();
      cleanup();
      const ks = extractKanji(document.body ? document.body.innerText : '').slice(0, 24);
      openDrawer({ text: ks.join(''), tab: 'lookup', ocrImageUrl: '', ocrText: '', ocrNote: '' });
    };
  }

  // ---------- Runtime Message Listener ----------
  function onRuntimeMessage(req, sender, sendResponse) {
    if (!req || !req.action) return false;
    if (req.action === 'START_SCREEN_SNIP') {
      startScreenSnipping(req.imageUri || null);
      sendResponse({ ok: true });
      return false;
    }
    if (req.action === 'OPEN_OCR_IMAGE' && req.imageDataUrl) {
      downscaleDataUrlFromRaw(req.imageDataUrl, 1024).then((scaled) => {
        processOcrImageAndOpen(scaled || req.imageDataUrl, []);
      });
      sendResponse({ ok: true });
      return false;
    }
    if (req.action === 'OPEN_DRAWER' || req.action === 'OPEN_KANJI_MODAL') {
      openDrawer({ text: req.text || '', tab: req.tab || 'lookup', ocrImageUrl: '', ocrText: '', ocrNote: '' });
      sendResponse({ ok: true });
      return false;
    }
    if (req.action === 'OPEN_SAVE_VOCAB' || req.action === 'OPEN_SAVE_VOCAB_MODAL') {
      openDrawer({ text: req.text || '', tab: 'save', ocrImageUrl: '', ocrText: '', ocrNote: '' });
      sendResponse({ ok: true });
      return false;
    }
    return false;
  }

  // Wire global listeners
  document.addEventListener('mouseup', onDocMouseUp);
  document.addEventListener('mousedown', onDocMouseDown);
  window.addEventListener('scroll', onDocScroll, { passive: true });
  document.addEventListener('keydown', onDocKeyDown);
  if (darkMedia && darkMedia.addEventListener) {
    darkMedia.addEventListener('change', onSystemThemeChange);
  }
  if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.onChanged) {
    chrome.storage.onChanged.addListener(onStorageChanged);
  }
  if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.onMessage) {
    chrome.runtime.onMessage.addListener(onRuntimeMessage);
  }

  loadSettings();

  // Clean teardown for re-injection
  window.__LUYEN_KANJI_CLEANUP__ = function () {
    destroyStrokeControllers();
    removeTooltip();
    if (snippingEl) { snippingEl.remove(); snippingEl = null; }
    if (drawerEl) { drawerEl.remove(); drawerEl = null; }
    document.removeEventListener('mouseup', onDocMouseUp);
    document.removeEventListener('mousedown', onDocMouseDown);
    window.removeEventListener('scroll', onDocScroll);
    document.removeEventListener('keydown', onDocKeyDown);
    if (darkMedia && darkMedia.removeEventListener) {
      darkMedia.removeEventListener('change', onSystemThemeChange);
    }
    if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.onChanged) {
      try { chrome.storage.onChanged.removeListener(onStorageChanged); } catch (_) {}
    }
    if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.onMessage) {
      try { chrome.runtime.onMessage.removeListener(onRuntimeMessage); } catch (_) {}
    }
  };
})();
