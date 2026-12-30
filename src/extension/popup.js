/**
 * Luyện Kanji Extension v4.0 - Popup Controller
 */
'use strict';

document.addEventListener('DOMContentLoaded', () => {
  const cfg = window.__LK_CONFIG__ || {};
  const isEn = cfg.locale === 'en';
  const brand = cfg.brandName || 'Luyện Kanji';
  const defaultWebUrl = String(cfg.webBaseUrl || 'https://luyenkanji.vercel.app').replace(/\/+$/, '');

  const brandNameEl = document.getElementById('brand-name');
  const form = document.getElementById('search-form');
  const input = document.getElementById('quick-search-input');
  const searchBtn = document.getElementById('quick-search-btn');
  const snipBtn = document.getElementById('btn-snip-capture');
  const uploadBtn = document.getElementById('btn-upload-image');
  const fileInput = document.getElementById('popup-file-input');
  const saveBtn = document.getElementById('btn-save-vocab');
  const tooltipToggle = document.getElementById('toggle-tooltip');
  const themeSeg = document.getElementById('theme-seg');
  const statusEl = document.getElementById('popup-status');
  const openWebLink = document.getElementById('open-web-app');

  // Localize UI cleanly from single config source
  document.title = brand;
  document.documentElement.lang = isEn ? 'en' : 'vi';
  if (brandNameEl) brandNameEl.textContent = brand;
  if (input) input.placeholder = isEn ? 'Kanji, word, or kana...' : 'Tra Kanji, từ vựng, kana...';
  if (searchBtn) searchBtn.textContent = isEn ? 'Go' : 'Tra';
  const lblSnip = document.getElementById('lbl-snip');
  if (lblSnip) lblSnip.textContent = isEn ? 'Snip to scan OCR' : 'Khoanh vùng quét ảnh';
  const lblUpload = document.getElementById('lbl-upload');
  if (lblUpload) lblUpload.textContent = isEn ? 'Open / paste image' : 'Chọn / dán ảnh';
  const lblSave = document.getElementById('lbl-save');
  if (lblSave) lblSave.textContent = isEn ? 'Save word' : 'Lưu từ vựng';
  const lblTooltip = document.getElementById('lbl-tooltip');
  if (lblTooltip) lblTooltip.textContent = isEn ? 'Selection tooltip' : 'Nút nổi khi bôi đen';
  const lblTheme = document.getElementById('lbl-theme');
  if (lblTheme) lblTheme.textContent = isEn ? 'Appearance' : 'Giao diện';
  const lblHint = document.getElementById('lbl-hint');
  if (lblHint) lblHint.textContent = isEn ? 'Ctrl+V to paste image' : 'Ctrl+V dán ảnh';
  if (openWebLink) openWebLink.textContent = isEn ? 'Open Web App ↗' : 'Mở Web App ↗';

  if (themeSeg) {
    const labels = isEn
      ? { auto: 'Auto', light: 'Light', dark: 'Dark' }
      : { auto: 'Tự', light: 'Sáng', dark: 'Tối' };
    themeSeg.querySelectorAll('button').forEach((b) => {
      const k = b.dataset.theme;
      if (labels[k]) b.textContent = labels[k];
    });
  }

  const darkMedia = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  function applyTheme(mode) {
    const resolved = mode === 'dark' ? 'dark' : mode === 'light' ? 'light' : (darkMedia && darkMedia.matches ? 'dark' : 'light');
    document.documentElement.setAttribute('data-theme', resolved);
    if (themeSeg) {
      themeSeg.querySelectorAll('button').forEach((b) => {
        b.classList.toggle('active', b.dataset.theme === mode);
      });
    }
  }

  function showStatus(msg) {
    if (!statusEl) return;
    statusEl.textContent = msg;
    statusEl.style.display = 'block';
  }

  chrome.storage.sync.get({ enableFloatingTooltip: true, themeMode: 'auto' }, (res) => {
    if (tooltipToggle) tooltipToggle.checked = res.enableFloatingTooltip !== false;
    applyTheme(['auto', 'light', 'dark'].includes(res.themeMode) ? res.themeMode : 'auto');
  });

  if (tooltipToggle) {
    tooltipToggle.addEventListener('change', () => {
      chrome.storage.sync.set({ enableFloatingTooltip: tooltipToggle.checked });
    });
  }

  if (themeSeg) {
    themeSeg.querySelectorAll('button').forEach((b) => {
      b.addEventListener('click', () => {
        const mode = b.dataset.theme || 'auto';
        chrome.storage.sync.set({ themeMode: mode });
        applyTheme(mode);
      });
    });
  }

  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const text = input ? input.value.trim() : '';
      if (!text) return;
      chrome.runtime.sendMessage({ action: 'TRIGGER_SEARCH', text }, () => window.close());
    });
  }

  if (snipBtn) {
    snipBtn.addEventListener('click', () => {
      chrome.runtime.sendMessage({ action: 'TRIGGER_CAPTURE_SCREEN' }, () => window.close());
    });
  }

  if (saveBtn) {
    saveBtn.addEventListener('click', () => {
      const text = input ? input.value.trim() : '';
      chrome.runtime.sendMessage({ action: 'TRIGGER_SAVE_VOCAB', text }, () => window.close());
    });
  }

  function processImageFile(fileOrBlob) {
    if (!fileOrBlob) return;
    showStatus(isEn ? 'Reading image...' : 'Đang mở ảnh nhận diện...');
    const reader = new FileReader();
    reader.onload = (ev) => {
      const dataUrl = ev.target && ev.target.result;
      if (typeof dataUrl !== 'string') return;
      chrome.runtime.sendMessage({ action: 'TRIGGER_OCR_IMAGE', imageDataUrl: dataUrl }, () => {
        window.close();
      });
    };
    reader.readAsDataURL(fileOrBlob);
  }

  if (uploadBtn && fileInput) {
    uploadBtn.addEventListener('click', () => fileInput.click());
    fileInput.addEventListener('change', (e) => {
      const file = e.target && e.target.files && e.target.files[0];
      if (file) processImageFile(file);
    });
  }

  window.addEventListener('paste', (e) => {
    const items = e.clipboardData && e.clipboardData.items;
    if (!items) return;
    for (let i = 0; i < items.length; i++) {
      if (items[i].type && items[i].type.startsWith('image/')) {
        const blob = items[i].getAsFile();
        if (blob) {
          processImageFile(blob);
          break;
        }
      }
    }
  });

  if (openWebLink) {
    openWebLink.addEventListener('click', (e) => {
      e.preventDefault();
      chrome.tabs.create({ url: defaultWebUrl });
    });
  }

  if (input) input.focus();
});
