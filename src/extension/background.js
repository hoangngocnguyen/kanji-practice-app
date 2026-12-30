/**
 * Luyện Kanji Extension v4.0 - Background Service Worker
 * Handles context menus, Ctrl+Shift+K capture, CSP-safe dictionary/OCR proxies & KanjiVG cache.
 */
'use strict';

try {
  importScripts('config.js');
} catch (_) {
  // Optional in case config.js fails; fallback values below apply.
}

const DEFAULT_CFG = {
  brandName: 'Luyện Kanji',
  webBaseUrl: 'https://luyenkanji.vercel.app',
  apiBaseUrl: 'https://luyenkanji.vercel.app',
  locale: 'vi',
};

function getConfig() {
  const c = (self && self.__LK_CONFIG__) || {};
  return {
    brandName: c.brandName || DEFAULT_CFG.brandName,
    webBaseUrl: String(c.webBaseUrl || DEFAULT_CFG.webBaseUrl).replace(/\/+$/, ''),
    apiBaseUrl: String(c.apiBaseUrl || c.webBaseUrl || DEFAULT_CFG.apiBaseUrl).replace(/\/+$/, ''),
    locale: c.locale === 'en' ? 'en' : 'vi',
  };
}

function sanitizeBaseUrl(raw, fallback) {
  try {
    const u = new URL(String(raw || '').trim());
    if (u.protocol === 'https:' || (u.protocol === 'http:' && /^(localhost|127\.0\.0\.1)$/i.test(u.hostname))) {
      return u.origin + u.pathname.replace(/\/+$/, '');
    }
  } catch (_) {}
  return fallback;
}

async function getEffectiveUrls() {
  const cfg = getConfig();
  return new Promise((resolve) => {
    chrome.storage.sync.get({ webAppUrl: '' }, (res) => {
      const custom = res && res.webAppUrl ? sanitizeBaseUrl(res.webAppUrl, '') : '';
      if (custom) {
        let origin = cfg.apiBaseUrl;
        try {
          origin = new URL(custom).origin;
        } catch (_) {}
        resolve({ webBaseUrl: custom, apiBaseUrl: origin });
      } else {
        let apiOrigin = cfg.apiBaseUrl;
        try {
          apiOrigin = new URL(cfg.apiBaseUrl).origin;
        } catch (_) {}
        resolve({ webBaseUrl: cfg.webBaseUrl, apiBaseUrl: apiOrigin });
      }
    });
  });
}

function isRestrictedUrl(url) {
  if (!url) return true;
  return (
    url.startsWith('chrome://') ||
    url.startsWith('edge://') ||
    url.startsWith('chrome-extension://') ||
    url.startsWith('devtools://') ||
    url.startsWith('about:') ||
    url.includes('chrome.google.com/webstore') ||
    url.includes('chromewebstore.google.com')
  );
}

// ---------- Context Menus ----------
chrome.runtime.onInstalled.addListener(() => {
  const cfg = getConfig();
  const isEn = cfg.locale === 'en';
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({
      id: 'lk-lookup-selection',
      title: isEn ? `Look up '%s' with ${cfg.brandName}` : `Tra cứu '%s' với ${cfg.brandName}`,
      contexts: ['selection'],
    });
    chrome.contextMenus.create({
      id: 'lk-save-vocab',
      title: isEn ? `Save '%s' to Vocabulary` : `Lưu '%s' vào Kho Từ vựng`,
      contexts: ['selection'],
    });
    chrome.contextMenus.create({
      id: 'lk-snip-screen',
      title: isEn ? 'Snip area to scan Japanese (OCR)' : 'Khoanh vùng quét ảnh chữ Nhật (OCR)',
      contexts: ['all'],
    });
  });
});

async function ensureContentScripts(tabId) {
  return new Promise((resolve) => {
    chrome.scripting.executeScript(
      {
        target: { tabId },
        files: ['config.js', 'stroke-engine.js', 'content.js'],
      },
      () => resolve(!chrome.runtime.lastError)
    );
  });
}

async function sendToTab(tabId, message) {
  return new Promise((resolve) => {
    chrome.tabs.sendMessage(tabId, message, async (res) => {
      if (chrome.runtime.lastError) {
        const ok = await ensureContentScripts(tabId);
        if (!ok) {
          resolve({ ok: false });
          return;
        }
        setTimeout(() => {
          chrome.tabs.sendMessage(tabId, message, (res2) => {
            resolve({ ok: !chrome.runtime.lastError, res: res2 });
          });
        }, 120);
      } else {
        resolve({ ok: true, res });
      }
    });
  });
}

async function handleCaptureRequest(tab) {
  if (!tab || !tab.id) return;
  const { webBaseUrl } = await getEffectiveUrls();
  if (isRestrictedUrl(tab.url)) {
    chrome.tabs.create({ url: webBaseUrl });
    return;
  }
  chrome.tabs.captureVisibleTab(tab.windowId, { format: 'png' }, (dataUrl) => {
    const imageUri = chrome.runtime.lastError ? null : dataUrl;
    sendToTab(tab.id, { action: 'START_SCREEN_SNIP', imageUri });
  });
}

async function handleLookupRequest(tab, text, openPractice) {
  const cleanText = String(text || '').trim().slice(0, 300);
  const { webBaseUrl } = await getEffectiveUrls();
  if (!tab || !tab.id || isRestrictedUrl(tab.url)) {
    const q = cleanText ? `/?text=${encodeURIComponent(cleanText)}` : '';
    chrome.tabs.create({ url: webBaseUrl + q });
    return;
  }
  sendToTab(tab.id, { action: 'OPEN_DRAWER', text: cleanText, tab: openPractice ? 'practice' : 'lookup' });
}

async function handleSaveVocabRequest(tab, text) {
  const cleanText = String(text || '').trim().slice(0, 300);
  const { webBaseUrl } = await getEffectiveUrls();
  if (!tab || !tab.id || isRestrictedUrl(tab.url)) {
    const payload = { word: cleanText.slice(0, 80), reading: '', meaning: '' };
    chrome.tabs.create({
      url: `${webBaseUrl}/vocab?quickAddVocab=${encodeURIComponent(JSON.stringify(payload))}`,
    });
    return;
  }
  sendToTab(tab.id, { action: 'OPEN_SAVE_VOCAB', text: cleanText });
}

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (!tab) return;
  if (info.menuItemId === 'lk-lookup-selection' && info.selectionText) {
    handleLookupRequest(tab, info.selectionText, false);
  } else if (info.menuItemId === 'lk-save-vocab' && info.selectionText) {
    handleSaveVocabRequest(tab, info.selectionText);
  } else if (info.menuItemId === 'lk-snip-screen') {
    handleCaptureRequest(tab);
  }
});

if (chrome.commands && chrome.commands.onCommand) {
  chrome.commands.onCommand.addListener((command) => {
    if (command === 'capture-screen-kanji') {
      chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        if (tabs[0]) handleCaptureRequest(tabs[0]);
      });
    }
  });
}

// ---------- In-Memory + Persistent LRU Caches ----------
const svgMemoryCache = new Map();
const dictMemoryCache = new Map();
const DICT_CACHE_KEY = 'lk_dict_lru_v4';
const DICT_CACHE_MAX = 160;
const DICT_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days

function loadDictStorageCache() {
  return new Promise((resolve) => {
    chrome.storage.local.get({ [DICT_CACHE_KEY]: {} }, (res) => {
      resolve(res && res[DICT_CACHE_KEY] && typeof res[DICT_CACHE_KEY] === 'object' ? res[DICT_CACHE_KEY] : {});
    });
  });
}

async function getCachedDict(key) {
  const mem = dictMemoryCache.get(key);
  if (mem && Date.now() - mem.ts < DICT_TTL_MS) return mem.data;
  const store = await loadDictStorageCache();
  const entry = store[key];
  if (entry && Date.now() - entry.ts < DICT_TTL_MS) {
    dictMemoryCache.set(key, entry);
    return entry.data;
  }
  return null;
}

async function setCachedDict(key, data) {
  const entry = { ts: Date.now(), data };
  dictMemoryCache.set(key, entry);
  if (dictMemoryCache.size > DICT_CACHE_MAX) {
    const oldest = dictMemoryCache.keys().next().value;
    dictMemoryCache.delete(oldest);
  }
  try {
    const store = await loadDictStorageCache();
    store[key] = entry;
    const keys = Object.keys(store);
    if (keys.length > DICT_CACHE_MAX) {
      keys.sort((a, b) => (store[a]?.ts || 0) - (store[b]?.ts || 0));
      while (keys.length > DICT_CACHE_MAX) {
        const drop = keys.shift();
        delete store[drop];
      }
    }
    chrome.storage.local.set({ [DICT_CACHE_KEY]: store });
  } catch (_) {}
}

function getKanjiHex(char) {
  const cp = String(char || '').codePointAt(0);
  if (!cp) return '';
  return cp.toString(16).toLowerCase().padStart(5, '0');
}

async function fetchKanjiSvg(char) {
  const hex = getKanjiHex(char);
  if (!hex) return { ok: false, error: 'INVALID_CHAR' };
  if (svgMemoryCache.has(hex)) {
    return { ok: true, svg: svgMemoryCache.get(hex) };
  }
  const url = `https://cdn.jsdelivr.net/gh/kanjivg/kanjivg/kanji/${hex}.svg`;
  try {
    const res = await fetch(url);
    if (!res.ok) return { ok: false, error: `HTTP_${res.status}` };
    const svg = await res.text();
    if (!svg.includes('<svg')) return { ok: false, error: 'BAD_SVG' };
    svgMemoryCache.set(hex, svg);
    if (svgMemoryCache.size > 200) {
      svgMemoryCache.delete(svgMemoryCache.keys().next().value);
    }
    return { ok: true, svg };
  } catch (err) {
    return { ok: false, error: String(err && err.message || 'NETWORK_ERROR') };
  }
}

async function fetchDictionary(query, lang) {
  const cleanQ = String(query || '').trim().slice(0, 80);
  if (!cleanQ) return { ok: false, items: [] };
  const targetLang = lang === 'en' ? 'en' : 'vi';
  const cacheKey = `${targetLang}:${cleanQ.toLowerCase()}`;

  const cached = await getCachedDict(cacheKey);
  if (cached && Array.isArray(cached.items)) {
    const hasVi = targetLang !== 'vi' || cached.items.slice(0, 3).every((it) => Boolean(it.shortVi || (it.sensesVi && it.sensesVi.length)));
    if (hasVi || cached.items.length === 0) {
      return { ok: true, items: cached.items, cached: true };
    }
  }

  const { apiBaseUrl } = await getEffectiveUrls();
  const url = `${apiBaseUrl}/api/dictionary?q=${encodeURIComponent(cleanQ)}&lang=${targetLang}`;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    const res = await fetch(url, { signal: controller.signal, headers: { Accept: 'application/json' } });
    clearTimeout(timer);
    if (!res.ok) {
      if (cached) return { ok: true, items: cached.items, cached: true };
      return { ok: false, error: `HTTP_${res.status}`, items: [] };
    }
    const data = await res.json();
    const items = Array.isArray(data && data.items) ? data.items : [];
    await setCachedDict(cacheKey, { items });
    return { ok: true, items, cached: false };
  } catch (err) {
    if (cached) return { ok: true, items: cached.items, cached: true };
    return { ok: false, error: String(err && err.message || 'NETWORK_ERROR'), items: [] };
  }
}

async function translateDictionaryBatch(items, cacheQueryKey) {
  if (!Array.isArray(items) || items.length === 0) return { ok: false, translations: {} };
  const { apiBaseUrl } = await getEffectiveUrls();
  const url = `${apiBaseUrl}/api/dictionary`;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 14000);
    const res = await fetch(url, {
      method: 'POST',
      signal: controller.signal,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items: items.slice(0, 6) }),
    });
    clearTimeout(timer);
    if (!res.ok) return { ok: false, translations: {} };
    const data = await res.json();
    const translations = (data && data.translations && typeof data.translations === 'object') ? data.translations : {};

    if (cacheQueryKey && Object.keys(translations).length > 0) {
      const existing = await getCachedDict(cacheQueryKey);
      if (existing && Array.isArray(existing.items)) {
        const merged = existing.items.map((it) => {
          const wk = `${String(it.word || '').trim().toLowerCase()}|${String(it.reading || '').trim().toLowerCase()}`;
          const tr = translations[wk];
          if (tr && (tr.shortVi || (tr.sensesVi && tr.sensesVi.length))) {
            return Object.assign({}, it, {
              shortVi: tr.shortVi || it.shortVi,
              sensesVi: tr.sensesVi || it.sensesVi,
              viSource: tr.source || 'ai',
            });
          }
          return it;
        });
        await setCachedDict(cacheQueryKey, { items: merged });
      }
    }
    return { ok: true, translations };
  } catch (err) {
    return { ok: false, translations: {} };
  }
}

async function runImageOcr(imageDataUrl) {
  if (typeof imageDataUrl !== 'string' || !/^data:image\/(png|jpeg|webp);base64,/.test(imageDataUrl)) {
    return { ok: false, error: 'INVALID_IMAGE', text: '', kanjis: [] };
  }
  const { apiBaseUrl } = await getEffectiveUrls();
  const url = `${apiBaseUrl}/api/dictionary`;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 16000);
    const res = await fetch(url, {
      method: 'POST',
      signal: controller.signal,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode: 'ocr', imageDataUrl }),
    });
    clearTimeout(timer);
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return { ok: false, error: data.error || `HTTP_${res.status}`, text: '', kanjis: [] };
    }
    return {
      ok: true,
      text: String(data.text || ''),
      kanjis: Array.isArray(data.kanjis) ? data.kanjis : [],
    };
  } catch (err) {
    return { ok: false, error: String(err && err.message || 'NETWORK_ERROR'), text: '', kanjis: [] };
  }
}

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (!request || !request.action) return false;

  if (request.action === 'TRIGGER_CAPTURE_SCREEN') {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]) handleCaptureRequest(tabs[0]);
    });
    sendResponse({ ok: true });
    return false;
  }
  if (request.action === 'TRIGGER_SEARCH') {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]) handleLookupRequest(tabs[0], request.text || '', Boolean(request.practice));
    });
    sendResponse({ ok: true });
    return false;
  }
  if (request.action === 'TRIGGER_SAVE_VOCAB') {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]) handleSaveVocabRequest(tabs[0], request.text || '');
    });
    sendResponse({ ok: true });
    return false;
  }
  if (request.action === 'TRIGGER_OCR_IMAGE' && request.imageDataUrl) {
    chrome.tabs.query({ active: true, currentWindow: true }, async (tabs) => {
      const tab = tabs[0];
      if (!tab || !tab.id || isRestrictedUrl(tab.url)) {
        sendResponse({ ok: false });
        return;
      }
      await sendToTab(tab.id, { action: 'OPEN_OCR_IMAGE', imageDataUrl: request.imageDataUrl });
      sendResponse({ ok: true });
    });
    return true;
  }
  if (request.action === 'FETCH_KANJIVG') {
    fetchKanjiSvg(request.char).then(sendResponse);
    return true;
  }
  if (request.action === 'FETCH_DICTIONARY') {
    fetchDictionary(request.query, request.lang).then(sendResponse);
    return true;
  }
  if (request.action === 'TRANSLATE_DICTIONARY') {
    translateDictionaryBatch(request.items, request.cacheQueryKey).then(sendResponse);
    return true;
  }
  if (request.action === 'RUN_IMAGE_OCR') {
    runImageOcr(request.imageDataUrl).then(sendResponse);
    return true;
  }
  return false;
});
