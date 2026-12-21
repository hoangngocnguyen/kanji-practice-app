import React, { useState } from 'react';
import JSZip from 'jszip';
import { saveAs } from 'file-saver';
import { Download, Chrome, CheckCircle2 } from 'lucide-react';
import { useTranslation, Trans } from 'react-i18next';
import { useLocale } from '../context/LocaleContext';
import { KANJI_DICTIONARY, SINO_VIETNAMESE_MAP } from '../data/kanjiDictionary';
import { preloadEnglishMeanings } from '../services/kanjiEnService';

export const ExtensionExporter: React.FC = () => {
  const { t } = useTranslation(['srs']);
  const { isEn, showHanViet, brandName } = useLocale();
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [exportDone, setExportDone] = useState<boolean>(false);
  const zipFolderName = isEn
    ? 'KanjiFlow-ChromeExtension-v3.1.0'
    : 'LuyenKanji-ChromeExtension-v3.1.0';
  const webBaseUrl = isEn
    ? 'https://luyenkanji.vercel.app/en'
    : 'https://luyenkanji.vercel.app';

  const handleDownloadZip = async () => {
    setIsExporting(true);
    setExportDone(false);

    try {
      const zip = new JSZip();

      // 1. Add Manifest V3
      zip.file('manifest.json', JSON.stringify({
        manifest_version: 3,
        name: isEn
          ? `${brandName} - Japanese Kanji Lookup & Stroke Order`
          : `${brandName} - Tra Cứu & Dịch Kanji Nhật-Việt`,
        short_name: brandName,
        version: "3.1.0",
        description: isEn
          ? "Kanji lookup extension v3.1 with animated SVG strokes, screen snipping OCR (Ctrl+Shift+K), and quick Vocabulary + Anki Cloze saving to the Web App."
          : "Tiện ích tra cứu Kanji v3.1, nét vẽ động SVG, khoanh vùng chụp màn hình OCR (Ctrl+Shift+K) và lưu nhanh Từ vựng + Cloze Anki sang Web App.",
        permissions: ["activeTab", "tabs", "storage", "contextMenus", "scripting"],
        host_permissions: ["<all_urls>"],
        action: {
          default_popup: "popup.html",
          default_icon: {
            "16": "icons/icon16.png",
            "48": "icons/icon48.png",
            "128": "icons/icon128.png"
          }
        },
        background: { service_worker: "background.js" },
        commands: {
          "capture-screen-kanji": {
            suggested_key: {
              default: "Ctrl+Shift+K",
              mac: "Command+Shift+K"
            },
            description: isEn
              ? "Snip a screen area to scan Kanji (Snipping OCR)"
              : "Khoanh vùng chụp ảnh màn hình để quét Kanji (Snipping OCR)"
          }
        },
        content_scripts: [
          {
            matches: ["<all_urls>"],
            js: ["content.js"],
            run_at: "document_idle"
          }
        ],
        icons: {
          "16": "icons/icon16.png",
          "48": "icons/icon48.png",
          "128": "icons/icon128.png"
        },
        web_accessible_resources: [
          {
            resources: ["icons/*"],
            matches: ["<all_urls>"]
          }
        ]
      }, null, 2));

      // 2. Add Background Script
      zip.file('background.js', `
chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: "luyen-kanji-analyze",
    title: ${JSON.stringify(isEn ? `Analyze Kanji '%s' with ${brandName}` : `Phân tích Kanji '%s' với ${brandName}`)},
    contexts: ["selection"]
  });
  chrome.contextMenus.create({
    id: "luyen-kanji-save-vocab",
    title: ${JSON.stringify(isEn ? "💾 Save '%s' to Vocabulary" : "💾 Lưu '%s' vào Kho Từ vựng")},
    contexts: ["selection"]
  });
  chrome.contextMenus.create({
    id: "luyen-kanji-snipping",
    title: ${JSON.stringify(isEn ? "📸 Snip screen to scan Kanji (Ctrl+Shift+K)" : "📸 Khoanh vùng quét Kanji (Ctrl+Shift+K)")},
    contexts: ["all"]
  });
});

function isRestrictedUrl(url) {
  if (!url) return true;
  return (
    url.startsWith("chrome://") ||
    url.startsWith("edge://") ||
    url.startsWith("chrome-extension://") ||
    url.startsWith("about:") ||
    url.includes("chrome.google.com/webstore") ||
    url.includes("chromewebstore.google.com")
  );
}

function handleCaptureRequest(tab) {
  if (!tab || !tab.id) return;
  if (isRestrictedUrl(tab.url)) {
    chrome.tabs.create({ url: ${JSON.stringify(webBaseUrl)} });
    return;
  }
  chrome.tabs.captureVisibleTab(tab.windowId, { format: 'png' }, (dataUrl) => {
    const imgUri = chrome.runtime.lastError ? null : dataUrl;
    chrome.tabs.sendMessage(tab.id, {
      action: "START_SCREEN_SNIP",
      imageUri: imgUri
    }, (res) => {
      if (chrome.runtime.lastError) {
        chrome.scripting.executeScript({
          target: { tabId: tab.id },
          files: ["content.js"]
        }, () => {
          setTimeout(() => {
            chrome.tabs.sendMessage(tab.id, {
              action: "START_SCREEN_SNIP",
              imageUri: imgUri
            }).catch(e => console.warn(e));
          }, 100);
        });
      }
    });
  });
}

function handleSearchRequest(tab, text) {
  if (!tab || !tab.id || !text) return;
  if (isRestrictedUrl(tab.url)) {
    chrome.tabs.create({ url: ${JSON.stringify(`${webBaseUrl}/?text=`)} + encodeURIComponent(text) });
    return;
  }
  chrome.tabs.sendMessage(tab.id, { action: "OPEN_KANJI_MODAL", text: text }, () => {
    if (chrome.runtime.lastError) {
      chrome.scripting.executeScript({
        target: { tabId: tab.id },
        files: ["content.js"]
      }, () => {
        setTimeout(() => {
          chrome.tabs.sendMessage(tab.id, { action: "OPEN_KANJI_MODAL", text: text }).catch(e => console.warn(e));
        }, 100);
      });
    }
  });
}

function handleSaveVocabRequest(tab, text) {
  const cleanText = String(text || '').trim().slice(0, 300);
  if (!tab || !tab.id || isRestrictedUrl(tab.url)) {
    const payload = { word: cleanText.slice(0, 80), reading: '', meaning: '' };
    chrome.tabs.create({ url: ${JSON.stringify(`${webBaseUrl}/vocab?quickAddVocab=`)} + encodeURIComponent(JSON.stringify(payload)) });
    return;
  }
  chrome.tabs.sendMessage(tab.id, { action: "OPEN_SAVE_VOCAB_MODAL", text: cleanText }, () => {
    if (chrome.runtime.lastError) {
      chrome.scripting.executeScript({
        target: { tabId: tab.id },
        files: ["content.js"]
      }, () => {
        setTimeout(() => {
          chrome.tabs.sendMessage(tab.id, { action: "OPEN_SAVE_VOCAB_MODAL", text: cleanText }).catch(e => console.warn(e));
        }, 100);
      });
    }
  });
}

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === "luyen-kanji-analyze" && info.selectionText && tab) {
    handleSearchRequest(tab, info.selectionText);
  } else if (info.menuItemId === "luyen-kanji-save-vocab" && info.selectionText && tab) {
    handleSaveVocabRequest(tab, info.selectionText);
  } else if (info.menuItemId === "luyen-kanji-snipping" && tab) {
    handleCaptureRequest(tab);
  }
});

if (chrome.commands && chrome.commands.onCommand) {
  chrome.commands.onCommand.addListener((command) => {
    if (command === "capture-screen-kanji") {
      chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        if (tabs[0]) handleCaptureRequest(tabs[0]);
      });
    }
  });
}

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === "TRIGGER_CAPTURE_SCREEN") {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]) handleCaptureRequest(tabs[0]);
    });
    sendResponse({ status: "ok" });
    return true;
  }
  if (request.action === "TRIGGER_SEARCH" && request.text) {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]) handleSearchRequest(tabs[0], request.text);
    });
    sendResponse({ status: "ok" });
    return true;
  }
  if (request.action === "TRIGGER_SAVE_VOCAB") {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]) handleSaveVocabRequest(tabs[0], request.text || '');
    });
    sendResponse({ status: "ok" });
    return true;
  }
});
      `);

      // Bundle complete dictionary with examples (compounds)
      const enMeaningsMap = isEn ? await preloadEnglishMeanings() : null;
      const bundledDictObj = Object.fromEntries(
        Object.entries(KANJI_DICTIONARY).map(([k, v]) => [
          k,
          {
            hanviet: showHanViet ? (v.hanViet || (SINO_VIETNAMESE_MAP[k] || 'HÁN VIỆT')) : '',
            onyomi: v.on || [],
            kunyomi: v.kun || [],
            jlpt: v.jlpt || 'N3',
            strokeCount: v.strokeCount || 5,
            meaning: isEn
              ? (enMeaningsMap?.[k] && enMeaningsMap[k].length > 0
                  ? enMeaningsMap[k].join(', ')
                  : Array.isArray(v.meanings) ? v.meanings.join(', ') : (v.meanings || `Kanji ${k}`))
              : (Array.isArray(v.meanings) ? v.meanings.join(', ') : (v.meanings || `Chữ Kanji ${k}`)),
            radical: v.radical || (isEn ? 'Radical' : 'Bộ thủ'),
            examples: v.examples || []
          }
        ])
      );
      const bundledDictJson = JSON.stringify(bundledDictObj);
      const bundledSinoVietJson = JSON.stringify(showHanViet ? SINO_VIETNAMESE_MAP : {});
      const extStrings = isEn
        ? {
            brand: brandName,
            showHanViet,
            hvFallback: '',
            radicalFallback: 'Radical',
            kanjiLabel: 'Kanji ',
            hvHintPrefix: '',
            hvHintSuffix: '',
            hoverStrokes: '▶ Strokes',
            tooltipLookup: '⛩️ Kanji',
            tooltipSaveTitle: 'Save to Vocabulary',
            tooltipSave: '💾 Save Word',
            tooltipWebTitle: `Open in ${brandName} Web App`,
            snipPrompt: '📸 <strong>Drag to snip a Kanji area</strong>',
            snipScanAll: '⚡ Quick scan page',
            snipCancel: '✕ Cancel (Esc)',
            cropWarn: 'Canvas crop error:',
            dragTitle: 'Drag to move modal window',
            modalTitlePrefix: `⛩️ ${brandName} - Text Analysis (`,
            modalTitleSuffix: ' Kanji)',
            saveVocabBtnTitle: 'Save Vocabulary & Cloze to Web App',
            saveVocabBtn: '💾 Save Word',
            openWebBtnTitle: `Open full text on ${brandName} Web`,
            openWebBtn: '🌐 Open Web',
            closeBtn: '✕ Close',
            ocrAlt: 'Snipped area',
            ocrPrefix: '<strong>Screenshot:</strong> Extracted <strong>',
            ocrSuffix: '</strong> Kanji from selected area.',
            noKanjiTitle: 'No Kanji found in the selected area',
            noKanjiDesc: 'Select Japanese text containing Kanji or snip another area.',
            strokeUnit: 'strokes',
            radicalPrefix: 'Radical: ',
            meaningPrefix: 'Meaning:',
            speakBtn: '🔊 Listen',
            practiceBtn: '✍️ Strokes',
            backToList: '← Back to list (',
            backToListSuffix: ' Kanji)',
            charPrefix: 'Kanji ',
            tabAnim: '🎬 Stroke Animation',
            tabDict: '📖 Meaning & Compounds',
            tabRadicals: '🗂️ Radicals & Tips',
            tabPractice: '✍️ Handwriting',
            loadingSvg: 'Loading SVG animation...',
            pauseBtn: '⏸️ Pause',
            resumeBtn: '▶️ Resume',
            doneStatusPrefix: 'Completed (',
            doneStatusSuffix: ' strokes)',
            strokeStepPrefix: 'Stroke ',
            playingAnim: 'Playing animation...',
            replayBtn: '🔄 Replay',
            speedPrefix: '⚡ Speed: ',
            continuousChk: 'Loop animation',
            colorChk: 'Multi-color strokes',
            numbersChk: 'Show stroke numbers',
            compoundsHeading: 'Common Compound Words:',
            hvLabel: 'Sino-Viet:',
            levelLabel: 'Level:',
            onLabel: 'On:',
            kunLabel: 'Kun:',
            mainRadicalLabel: 'Main radical:',
            radicalsHeading: 'Component Radicals & Tips:',
            radicalsDesc1: 'The Kanji ',
            radicalsDesc2: ' is built around the radical ',
            radicalsDesc3: '. Follow standard top-to-bottom, left-to-right stroke order across ',
            radicalsDesc4: ' total strokes.',
            traceHint: 'Trace over the faded guide frame below:',
            clearCanvasBtn: '🔄 Clear',
            vocabTitle: '💾 Save Vocabulary &amp; Cloze to Web App',
            vocabBackBtn: '← Back to Kanji list',
            vocabWordLabel: 'Word (Kanji / Kana) *',
            vocabWordPh: 'e.g. 図書館, 食べる...',
            vocabReadingLabel: 'Reading (Kana / Furigana)',
            vocabReadingPh: 'e.g. としょかん, たべる...',
            vocabMeaningLabel: 'Meaning',
            vocabMeaningPh: 'e.g. Library...',
            vocabExampleLabel: 'Japanese example sentence (optional)',
            vocabExamplePh: 'e.g. 毎日図書館で勉強します。',
            vocabClozeChk: 'Auto-wrap Anki Cloze <code>{{c1::word}}</code> if example contains the word',
            vocabSubmitBtn: '🌐 Save &amp; Open Vocabulary ↗',
            vocabWordRequired: 'Please enter a word before saving.',
            vocabDefaultFolder: 'Extension Vocabulary',
          }
        : {
            brand: brandName,
            showHanViet,
            hvFallback: 'HÁN VIỆT',
            radicalFallback: 'Bộ thủ',
            kanjiLabel: 'Chữ Kanji ',
            hvHintPrefix: 'Âm Hán Việt: ',
            hvHintSuffix: '. Bấm "Luyện nét" để xem chi tiết.',
            hoverStrokes: '▶ Xem nét',
            tooltipLookup: '⛩️ Tra Kanji',
            tooltipSaveTitle: 'Lưu vào Kho Từ vựng',
            tooltipSave: '💾 Lưu Từ',
            tooltipWebTitle: `Mở trên trang Web ${brandName}`,
            snipPrompt: '📸 <strong>Kéo chuột để khoanh vùng Kanji</strong>',
            snipScanAll: '⚡ Quét nhanh trang',
            snipCancel: '✕ Hủy (Esc)',
            cropWarn: 'Lỗi crop canvas:',
            dragTitle: 'Kéo thả để di chuyển cửa sổ modal',
            modalTitlePrefix: `⛩️ ${brandName} - Phân Tích Văn Bản (`,
            modalTitleSuffix: ' chữ Hán)',
            saveVocabBtnTitle: 'Lưu Từ vựng & Cloze sang Web App',
            saveVocabBtn: '💾 Lưu Từ vựng',
            openWebBtnTitle: `Mở toàn bộ đoạn văn trên Web ${brandName}`,
            openWebBtn: '🌐 Mở trên Web',
            closeBtn: '✕ Đóng',
            ocrAlt: 'Vùng ảnh vừa chụp',
            ocrPrefix: '<strong>Ảnh chụp màn hình:</strong> Đã trích xuất <strong>',
            ocrSuffix: '</strong> chữ Hán trong vùng khoanh.',
            noKanjiTitle: 'Không tìm thấy chữ Kanji nào trong vùng đã chọn',
            noKanjiDesc: 'Hãy chọn đoạn văn tiếng Nhật có chứa chữ Hán (Kanji) hoặc khoanh vùng khác.',
            strokeUnit: 'nét',
            radicalPrefix: 'Bộ: ',
            meaningPrefix: 'Nghĩa:',
            speakBtn: '🔊 Phát âm',
            practiceBtn: '✍️ Luyện nét',
            backToList: '← Quay lại danh sách (',
            backToListSuffix: ' Kanji)',
            charPrefix: 'Chữ ',
            tabAnim: '🎬 Hoạt ảnh nét vẽ',
            tabDict: '📖 Nghĩa & Từ ghép',
            tabRadicals: '🗂️ Bộ thủ & Mẹo nhớ',
            tabPractice: '✍️ Tập viết tay',
            loadingSvg: 'Đang tải hoạt ảnh SVG...',
            pauseBtn: '⏸️ Tạm dừng',
            resumeBtn: '▶️ Tiếp tục',
            doneStatusPrefix: 'Hoàn tất (',
            doneStatusSuffix: ' nét)',
            strokeStepPrefix: 'Nét thứ ',
            playingAnim: 'Đang phát hoạt ảnh...',
            replayBtn: '🔄 Vẽ lại',
            speedPrefix: '⚡ Tốc độ: ',
            continuousChk: 'Vẽ liên tục',
            colorChk: 'Đa màu nét',
            numbersChk: 'Hiển thị số nét',
            compoundsHeading: 'Từ ghép thường gặp (Compound Words):',
            hvLabel: 'Hán-Việt:',
            levelLabel: 'Trình độ:',
            onLabel: 'Âm On:',
            kunLabel: 'Âm Kun:',
            mainRadicalLabel: 'Bộ thủ chính:',
            radicalsHeading: 'Phân bóc bộ thủ cấu thành & Mẹo nhớ:',
            radicalsDesc1: 'Chữ Kanji ',
            radicalsDesc2: ' được cấu thành từ bộ ',
            radicalsDesc3: '. Viết đúng quy tắc từ trên xuống dưới, từ trái sang phải với tổng cộng ',
            radicalsDesc4: ' nét chuẩn.',
            traceHint: 'Vẽ đè lên khung hướng dẫn nét mờ màu xám đơn sắc bên dưới:',
            clearCanvasBtn: '🔄 Xóa nét vẽ',
            vocabTitle: '💾 Lưu Từ vựng &amp; Cloze vào Kho Web App',
            vocabBackBtn: '← Quay lại danh sách Kanji',
            vocabWordLabel: 'Từ vựng (Kanji / Kana) *',
            vocabWordPh: 'Ví dụ: 図書館, 食べる...',
            vocabReadingLabel: 'Âm đọc (Kana / Furigana)',
            vocabReadingPh: 'Ví dụ: としょかん, たべる...',
            vocabMeaningLabel: 'Nghĩa tiếng Việt',
            vocabMeaningPh: 'Ví dụ: Thư viện...',
            vocabExampleLabel: 'Câu ví dụ tiếng Nhật (tùy chọn)',
            vocabExamplePh: 'Ví dụ: 毎日図書館で勉強します。',
            vocabClozeChk: 'Tự động bọc Cloze Anki <code>{{c1::từ}}</code> nếu câu ví dụ có chứa từ vựng',
            vocabSubmitBtn: '🌐 Lưu &amp; Mở Kho Từ vựng ↗',
            vocabWordRequired: 'Vui lòng nhập từ vựng trước khi lưu.',
            vocabDefaultFolder: 'Từ vựng từ Extension',
          };

      // 3. Add Content Script
      const contentJsCode = `/**
 * ${brandName} - Content Script with Shadow DOM Isolation, Screen Snipping Overlay & Real SVG Stroke Order Animation
 */
(function () {
  if (typeof window.__LUYEN_KANJI_CLEANUP__ === 'function') {
    try { window.__LUYEN_KANJI_CLEANUP__(); } catch (e) { /* ignore */ }
  }
  window.__LUYEN_KANJI_CONTENT_LOADED__ = true;

  const TARGET_WEB_APP_URL = ${JSON.stringify(webBaseUrl)};
  const L = ${JSON.stringify(extStrings)};
  const KANJI_DICTIONARY = ${bundledDictJson};
  const SINO_VIETNAMESE_MAP = ${bundledSinoVietJson};

  function getKanjiDetails(k) {
    if (KANJI_DICTIONARY && KANJI_DICTIONARY[k]) {
      const d = KANJI_DICTIONARY[k];
      return {
        hanviet: L.showHanViet ? (d.hanviet || d.hanViet || (SINO_VIETNAMESE_MAP && SINO_VIETNAMESE_MAP[k]) || L.hvFallback) : '',
        onyomi: d.onyomi || d.on || ['-'],
        kunyomi: d.kunyomi || d.kun || ['-'],
        jlpt: d.jlpt || 'N3',
        strokeCount: d.strokeCount || 8,
        meaning: d.meaning || (Array.isArray(d.meanings) ? d.meanings.join(', ') : '') || (L.showHanViet && SINO_VIETNAMESE_MAP && SINO_VIETNAMESE_MAP[k] ? (L.hvHintPrefix + SINO_VIETNAMESE_MAP[k] + L.hvHintSuffix) : (L.kanjiLabel + k)),
        radical: d.radical || L.radicalFallback,
        examples: d.examples || []
      };
    }
    const hv = (L.showHanViet && typeof SINO_VIETNAMESE_MAP !== 'undefined' && SINO_VIETNAMESE_MAP[k]) ? SINO_VIETNAMESE_MAP[k] : null;
    if (hv) {
      return {
        hanviet: hv,
        onyomi: ['-'],
        kunyomi: ['-'],
        jlpt: 'N3',
        strokeCount: 8,
        meaning: L.hvHintPrefix + hv + L.hvHintSuffix,
        radical: L.radicalFallback,
        examples: []
      };
    }
    return {
      hanviet: L.hvFallback,
      onyomi: ['-'],
      kunyomi: ['-'],
      jlpt: 'N3',
      strokeCount: 5,
      meaning: L.kanjiLabel + k,
      radical: L.radicalFallback,
      examples: []
    };
  }

  const STROKE_COLORS = [
    '#2563eb', '#ef4444', '#0f172a', '#16a34a', '#d97706',
    '#9333ea', '#0891b2', '#db2777', '#4f46e5', '#ca8a04'
  ];

  function getKanjiHex(char) {
    const codePoint = char.codePointAt(0) || char.charCodeAt(0);
    return codePoint.toString(16).toLowerCase().padStart(5, '0');
  }

  const svgCache = new Map();

  async function fetchKanjiSvgDoc(char) {
    const hex = getKanjiHex(char);
    const url = 'https://cdn.jsdelivr.net/gh/kanjivg/kanjivg/kanji/' + hex + '.svg';
    let rawSvg = svgCache.get(url);
    if (!rawSvg) {
      const res = await fetch(url);
      if (!res.ok) throw new Error('HTTP ' + res.status);
      rawSvg = await res.text();
      svgCache.set(url, rawSvg);
    }
    const parser = new DOMParser();
    return parser.parseFromString(rawSvg, 'image/svg+xml');
  }

  async function renderKanjiSvgStatic(char, containerEl) {
    if (!containerEl) return;
    try {
      const doc = await fetchKanjiSvgDoc(char);
      const paths = Array.from(doc.querySelectorAll('path[d]'));
      paths.forEach((path, idx) => {
        const color = STROKE_COLORS[idx % STROKE_COLORS.length];
        path.setAttribute('stroke', color);
        path.setAttribute('style', 'stroke: ' + color + ' !important; stroke-width: 3.3px !important; stroke-linecap: round; stroke-linejoin: round; fill: none;');
      });

      const numberGroup = doc.querySelector('g[id*="StrokeNumbers"]');
      if (numberGroup) {
        numberGroup.setAttribute('style', 'display: block;');
        const textEls = Array.from(numberGroup.querySelectorAll('text'));
        textEls.forEach((textEl, idx) => {
          const numColor = STROKE_COLORS[idx % STROKE_COLORS.length];
          textEl.setAttribute('fill', numColor);
          textEl.setAttribute('style', 'fill: ' + numColor + ' !important; font-size: 6.5px !important; font-weight: 700 !important; fill-opacity: 0.9 !important;');
        });
      }

      const svgEl = doc.querySelector('svg');
      if (svgEl) {
        svgEl.setAttribute('width', '100%');
        svgEl.setAttribute('height', '100%');
        svgEl.setAttribute('style', 'width: 100%; height: 100%; display: block;');
      }

      const serializer = new XMLSerializer();
      containerEl.innerHTML = serializer.serializeToString(doc);
    } catch (err) {
      containerEl.innerHTML = '<div style="font-size: 40px; font-weight: 900; color: #0f766e;">' + char + '</div>';
    }
  }

  let hostDiv = document.getElementById('luyen-kanji-root');
  if (!hostDiv) {
    hostDiv = document.createElement('div');
    hostDiv.id = 'luyen-kanji-root';
    (document.body || document.documentElement).appendChild(hostDiv);
  }
  let shadowRoot = hostDiv.shadowRoot || hostDiv.attachShadow({ mode: 'open' });

  const css = "* { box-sizing: border-box; margin: 0; padding: 0; } " +
    ".lk-tooltip-btn { position: absolute; z-index: 2147483647; display: inline-flex; align-items: center; gap: 8px; background: #0f172a; color: #ffffff; padding: 7px 14px; border-radius: 20px; box-shadow: 0 10px 25px -5px rgba(0,0,0,0.3); cursor: pointer; font-size: 13px; font-weight: 700; border: 1px solid rgba(255,255,255,0.2); transition: all 0.15s ease; user-select: none; } " +
    ".lk-tooltip-btn:hover { background: #0f766e; transform: translateY(-2px); } " +
    ".lk-overlay { position: fixed; top: 0; left: 0; width: 100vw; height: 100vh; background: rgba(15, 23, 42, 0.45); backdrop-filter: blur(2px); z-index: 2147483646; display: flex; align-items: center; justify-content: center; padding: 16px; } " +
    ".lk-card { position: fixed; top: 60px; left: calc(50vw - 380px); width: 100%; max-width: 760px; max-height: 88vh; background: #ffffff; border-radius: 20px; box-shadow: 0 25px 50px -12px rgba(0,0,0,0.35); display: flex; flex-direction: column; overflow: hidden; border: 1px solid #cbd5e1; user-select: none; } " +
    ".lk-header { padding: 14px 20px; background: #f8fafc; border-bottom: 1px solid #e2e8f0; display: flex; align-items: center; justify-content: space-between; cursor: grab; } " +
    ".lk-header:active { cursor: grabbing; } " +
    ".lk-header h3 { font-size: 15px; font-weight: 800; color: #0f172a; display: flex; align-items: center; gap: 8px; } " +
    ".lk-body { padding: 20px; overflow-y: auto; flex: 1; user-select: text; } " +
    ".lk-ocr-banner { display: flex; align-items: center; gap: 12px; background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 12px; padding: 10px 14px; margin-bottom: 14px; } " +
    ".lk-ocr-thumb { max-width: 100px; max-height: 50px; object-fit: contain; border: 1px solid #cbd5e1; border-radius: 6px; background: #ffffff; } " +
    ".lk-kanji-card { display: flex; gap: 16px; background: #ffffff; padding: 16px; border-radius: 16px; border: 1px solid #e2e8f0; margin-bottom: 14px; align-items: center; box-shadow: 0 1px 2px rgba(0,0,0,0.05); transition: all 0.15s ease; } " +
    ".lk-kanji-card:hover { border-color: #0d9488; } " +
    ".lk-kanji-col1 { display: flex; flex-direction: column; align-items: center; justify-content: center; min-width: 90px; flex-shrink: 0; text-align: center; } " +
    ".lk-stt-badge { font-family: monospace; font-size: 12px; font-weight: 700; color: #0f766e; } " +
    ".lk-jlpt-badge { font-size: 10px; font-weight: 700; padding: 2px 6px; border-radius: 4px; background: #ccfbf1; color: #115e59; border: 1px solid #99f6e4; } " +
    ".lk-kanji-big { font-size: 42px; font-weight: 900; color: #0f172a; margin: 2px 0; } " +
    ".lk-hanviet-badge { font-size: 12px; font-weight: 700; background: #f0fdf4; color: #166534; border: 1px solid #bbf7d0; padding: 2px 8px; border-radius: 6px; margin-bottom: 4px; } " +
    ".lk-kanji-col2 { width: 88px; height: 88px; background: #f8fafc; border: 2px solid #e2e8f0; border-radius: 16px; padding: 6px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; cursor: pointer; position: relative; overflow: hidden; } " +
    ".lk-kanji-col2:hover { border-color: #0d9488; } " +
    ".lk-kanji-col2::after { content: '${isEn ? '▶ Strokes' : '▶ Xem nét'}'; position: absolute; inset: 0; background: rgba(15, 23, 42, 0.75); color: #fff; font-size: 10px; font-weight: 700; display: flex; align-items: center; justify-content: center; opacity: 0; transition: opacity 0.15s ease; } " +
    ".lk-kanji-col2:hover::after { opacity: 1; } " +
    ".lk-kanji-col3 { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 6px; } " +
    ".lk-badge-row { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; } " +
    ".lk-pill { font-size: 11px; font-weight: 600; padding: 2px 8px; border-radius: 6px; background: #f1f5f9; color: #475569; } " +
    ".lk-pill-on { background: #eff6ff; color: #1e40af; border: 1px solid #bfdbfe; font-family: monospace; } " +
    ".lk-pill-kun { background: #ecfdf5; color: #065f46; border: 1px solid #a7f3d0; font-family: monospace; } " +
    ".lk-meaning { font-size: 12px; color: #334155; font-weight: 500; line-height: 1.4; } " +
    ".lk-btn-row { display: flex; gap: 8px; margin-top: 4px; } " +
    ".lk-btn { padding: 6px 12px; font-size: 12px; font-weight: 700; border-radius: 8px; border: 1px solid #cbd5e1; background: #ffffff; color: #334155; cursor: pointer; display: inline-flex; align-items: center; gap: 4px; transition: all 0.15s ease; } " +
    ".lk-btn:hover { background: #f8fafc; color: #0f172a; } " +
    ".lk-btn-primary { background: #0d9488; color: #fff; border-color: #0d9488; } " +
    ".lk-btn-primary:hover { background: #0f766e; } " +
    ".lk-practice-subtabs { display: flex; background: #f1f5f9; border-bottom: 1px solid #e2e8f0; padding: 0 16px; gap: 4px; margin-bottom: 16px; border-radius: 12px; } " +
    ".lk-subtab { padding: 10px 14px; font-size: 12px; font-weight: 700; color: #64748b; border: none; background: transparent; cursor: pointer; border-bottom: 2px solid transparent; } " +
    ".lk-subtab.active { color: #0f766e; border-bottom-color: #0f766e; background: #ffffff; } " +
    ".lk-canvas-wrap { display: flex; flex-direction: column; align-items: center; gap: 14px; margin-top: 10px; } " +
    "canvas { border: 2px dashed #cbd5e1; border-radius: 16px; background: #ffffff; cursor: crosshair; } " +
    ".lk-snipping-layer { position: fixed; top: 0; left: 0; width: 100vw; height: 100vh; z-index: 2147483647; cursor: crosshair; user-select: none; background: rgba(15, 23, 42, 0.45); } " +
    ".lk-snipping-canvas { position: absolute; top: 0; left: 0; width: 100vw; height: 100vh; display: block; pointer-events: none; border: none !important; border-radius: 0 !important; background: transparent !important; } " +
    ".lk-snipping-hud { position: fixed; top: 20px; left: 50%; transform: translateX(-50%); background: rgba(15, 23, 42, 0.95); color: #ffffff; padding: 10px 24px; border-radius: 9999px; font-size: 13px; font-weight: 600; display: flex; align-items: center; gap: 14px; box-shadow: 0 12px 36px rgba(0,0,0,0.6); border: 1px solid rgba(255,255,255,0.25); z-index: 2147483647; cursor: default; } " +
    ".lk-hud-btn { background: rgba(255,255,255,0.18); color: #fff; border: 1px solid rgba(255,255,255,0.3); padding: 5px 12px; border-radius: 8px; font-size: 11px; font-weight: 700; cursor: pointer; transition: background 0.15s; } " +
    ".lk-hud-btn:hover { background: rgba(255,255,255,0.35); } " +
    ".lk-hud-btn-cancel { background: #ef4444; border-color: #f87171; } " +
    ".lk-hud-btn-cancel:hover { background: #dc2626; } " +
    ".lk-vocab-form { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 14px; padding: 16px; display: flex; flex-direction: column; gap: 10px; } " +
    ".lk-vocab-field { display: flex; flex-direction: column; gap: 4px; } " +
    ".lk-vocab-label { font-size: 12px; font-weight: 700; color: #334155; } " +
    ".lk-vocab-input, .lk-vocab-textarea { width: 100%; padding: 8px 12px; border: 1px solid #cbd5e1; border-radius: 8px; font-size: 13px; color: #0f172a; background: #ffffff; outline: none; font-family: inherit; } " +
    ".lk-vocab-input:focus, .lk-vocab-textarea:focus { border-color: #0d9488; box-shadow: 0 0 0 2px rgba(13,148,136,0.18); } " +
    ".lk-vocab-error { font-size: 12px; color: #be123c; background: #fff1f2; border: 1px solid #fecdd3; border-radius: 8px; padding: 8px 10px; display: none; }";

  const styleEl = document.createElement('style');
  styleEl.textContent = css;
  shadowRoot.appendChild(styleEl);

  let currentTooltip = null;
  let currentModal = null;
  let activePracticeTab = 'animation';
  let animTimerId = null;
  let snippingContainer = null;

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function extractKanji(text) {
    if (!text) return [];
    var matches = text.match(/[\\u4e00-\\u9faf\\u3400-\\u4dbf]/g) || [];
    return [...new Set(matches)];
  }

  function hasJapaneseChars(text) {
    if (!text) return false;
    return /[\\u3040-\\u309f\\u30a0-\\u30ff\\u4e00-\\u9faf]/.test(text);
  }

  function speakJapanese(text) {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'ja-JP';
    utterance.rate = 0.9;
    window.speechSynthesis.speak(utterance);
  }

  const onDocMouseUp = (e) => {
    if (snippingContainer) return;
    if (e.target && e.target.closest && e.target.closest('#luyen-kanji-root')) return;

    setTimeout(() => {
      const selection = window.getSelection();
      const text = selection ? selection.toString().trim() : '';

      if (currentTooltip) {
        currentTooltip.remove();
        currentTooltip = null;
      }

      const kanjis = extractKanji(text);
      if (text && (kanjis.length > 0 || hasJapaneseChars(text))) {
        const range = selection.getRangeAt(0);
        const rect = range.getBoundingClientRect();

        const btn = document.createElement('div');
        btn.className = 'lk-tooltip-btn';
        btn.innerHTML =
          (kanjis.length > 0
            ? '<span id="lk-btn-modal" style="display:inline-flex; align-items:center; gap:4px;">' + L.tooltipLookup + ' (' + kanjis.length + ')</span><span style="opacity:0.3; margin:0 2px;">|</span>'
            : '') +
          '<span id="lk-btn-save-vocab" style="display:inline-flex; align-items:center; gap:4px;" title="' + escapeHtml(L.tooltipSaveTitle) + '">' + L.tooltipSave + '</span>' +
          '<span style="opacity:0.3; margin:0 2px;">|</span>' +
          '<span id="lk-btn-web" style="display:inline-flex; align-items:center; gap:4px;" title="' + escapeHtml(L.tooltipWebTitle) + '">🌐 Web</span>';
        btn.style.left = Math.max(8, window.scrollX + rect.left + (rect.width / 2) - 120) + 'px';
        btn.style.top = Math.max(8, window.scrollY + rect.top - 42) + 'px';

        const modalEl = btn.querySelector('#lk-btn-modal');
        if (modalEl) {
          modalEl.onclick = (evt) => {
            evt.stopPropagation();
            openModal(text);
            btn.remove();
            currentTooltip = null;
          };
        }

        const saveVocabEl = btn.querySelector('#lk-btn-save-vocab');
        if (saveVocabEl) {
          saveVocabEl.onclick = (evt) => {
            evt.stopPropagation();
            openSaveVocabModal(text);
            btn.remove();
            currentTooltip = null;
          };
        }

        const webEl = btn.querySelector('#lk-btn-web');
        if (webEl) {
          webEl.onclick = (evt) => {
            evt.stopPropagation();
            const targetUrl = TARGET_WEB_APP_URL + '/?text=' + encodeURIComponent(text);
            window.open(targetUrl, '_blank');
            btn.remove();
            currentTooltip = null;
          };
        }

        shadowRoot.appendChild(btn);
        currentTooltip = btn;
      }
    }, 10);
  };
  document.addEventListener('mouseup', onDocMouseUp);

  // ========== SCREEN SNIPPING OVERLAY ==========
  function startScreenSnipping(imageUri) {
    if (snippingContainer) {
      snippingContainer.remove();
      snippingContainer = null;
    }

    const container = document.createElement('div');
    container.className = 'lk-snipping-layer';

    const canvas = document.createElement('canvas');
    canvas.className = 'lk-snipping-canvas';
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    container.appendChild(canvas);

    const hud = document.createElement('div');
    hud.className = 'lk-snipping-hud';
    hud.innerHTML = '<span>' + L.snipPrompt + '</span>' +
      '<span style="opacity: 0.5;">|</span>' +
      '<button class="lk-hud-btn" id="lk-hud-scan-all">' + L.snipScanAll + '</button>' +
      '<button class="lk-hud-btn lk-hud-btn-cancel" id="lk-hud-cancel">' + L.snipCancel + '</button>';
    container.appendChild(hud);

    shadowRoot.appendChild(container);
    snippingContainer = container;

    const ctx = canvas.getContext('2d');
    let bgImg = null;
    if (imageUri) {
      bgImg = new Image();
    }

    let isSelecting = false;
    let startX = 0, startY = 0;
    let currentX = 0, currentY = 0;

    function renderSelection() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Lớp phủ tối mờ
      ctx.fillStyle = 'rgba(15, 23, 42, 0.62)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      if (isSelecting) {
        const x = Math.min(startX, currentX);
        const y = Math.min(startY, currentY);
        const w = Math.abs(currentX - startX);
        const h = Math.abs(currentY - startY);

        // Khoét vùng chọn trong suốt
        ctx.clearRect(x, y, w, h);

        // Viền vùng chọn
        ctx.strokeStyle = '#2dd4bf';
        ctx.lineWidth = 2.5;
        ctx.strokeRect(x, y, w, h);

        // Nhãn kích thước
        const badgeY = y - 24 > 0 ? y - 24 : y + h + 6;
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(x, badgeY, 96, 20);
        ctx.fillStyle = '#2dd4bf';
        ctx.font = 'bold 11px monospace';
        ctx.fillText(Math.round(w) + ' × ' + Math.round(h) + ' px', x + 6, badgeY + 14);
      }
    }

    // 1. Vẽ NGAY LẬP TỨC để lớp phủ và HUD hiển thị không có độ trễ
    renderSelection();

    // 2. onload chỉ làm nhiệm vụ vẽ lại canvas sau khi ảnh Base64 tải xong
    if (bgImg) {
      bgImg.onload = () => {
        renderSelection();
      };
      bgImg.src = imageUri;
    }

    const handleMouseDown = (e) => {
      if (e.target && e.target.closest && e.target.closest('.lk-snipping-hud')) return;
      isSelecting = true;
      startX = e.clientX;
      startY = e.clientY;
      currentX = startX;
      currentY = startY;
      renderSelection();
    };

    const handleMouseMove = (e) => {
      if (!isSelecting) return;
      currentX = e.clientX;
      currentY = e.clientY;
      renderSelection();
    };

    const handleMouseUp = () => {
      if (!isSelecting) return;
      isSelecting = false;

      const cropX = Math.min(startX, currentX);
      const cropY = Math.min(startY, currentY);
      const cropW = Math.abs(currentX - startX);
      const cropH = Math.abs(currentY - startY);

      cleanup();

      if (cropW >= 8 && cropH >= 8) {
        processSnippedArea(bgImg, cropX, cropY, cropW, cropH);
      } else {
        const elements = document.elementsFromPoint(cropX, cropY);
        let found = [];
        for (const el of elements) {
          if (el.id === 'luyen-kanji-root') continue;
          const t = el.innerText || el.textContent || '';
          const ks = extractKanji(t);
          if (ks.length > 0) found = found.concat(ks);
        }
        found = [...new Set(found)];
        openModal(found.join(''));
      }
    };

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') cleanup();
    };

    function cleanup() {
      window.removeEventListener('keydown', handleKeyDown, true);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      if (snippingContainer) {
        snippingContainer.remove();
        snippingContainer = null;
      }
    }

    container.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    window.addEventListener('keydown', handleKeyDown, true);

    hud.querySelector('#lk-hud-cancel').onclick = (e) => {
      e.stopPropagation();
      cleanup();
    };

    hud.querySelector('#lk-hud-scan-all').onclick = (e) => {
      e.stopPropagation();
      cleanup();
      const allText = document.body ? document.body.innerText : '';
      const ks = extractKanji(allText);
      openModal(ks.slice(0, 20).join(''));
    };
  }

  function processSnippedArea(img, x, y, w, h) {
    let croppedDataUrl = null;

    if (img && img.complete && img.naturalWidth > 0) {
      try {
        const scaleX = img.naturalWidth / window.innerWidth;
        const scaleY = img.naturalHeight / window.innerHeight;
        const cropCanvas = document.createElement('canvas');
        cropCanvas.width = w;
        cropCanvas.height = h;
        const cropCtx = cropCanvas.getContext('2d');
        cropCtx.drawImage(img, x * scaleX, y * scaleY, w * scaleX, h * scaleY, 0, 0, w, h);
        croppedDataUrl = cropCanvas.toDataURL('image/png');
      } catch (err) {
        console.warn(L.cropWarn, err);
      }
    }

    let detected = [];
    const samplePoints = [
      { x: x + w * 0.2, y: y + h * 0.2 },
      { x: x + w * 0.5, y: y + h * 0.5 },
      { x: x + w * 0.8, y: y + h * 0.8 },
      { x: x + w * 0.5, y: y + h * 0.2 },
      { x: x + w * 0.5, y: y + h * 0.8 }
    ];

    for (const pt of samplePoints) {
      const elements = document.elementsFromPoint(pt.x, pt.y);
      for (const el of elements) {
        if (el.id === 'luyen-kanji-root') continue;
        const t = el.innerText || el.textContent || '';
        const ks = extractKanji(t);
        if (ks.length > 0) detected = detected.concat(ks);
      }
    }

    detected = [...new Set(detected)];
    openModal(detected.join(''), croppedDataUrl);
  }

  window.__LUYEN_KANJI_START_SNIP__ = startScreenSnipping;
  // ========== END SCREEN SNIPPING ==========

  function openModal(text, croppedImgUrl) {
    if (currentModal) currentModal.remove();
    if (animTimerId) { clearTimeout(animTimerId); animTimerId = null; }

    const kanjis = extractKanji(text);

    const overlay = document.createElement('div');
    overlay.className = 'lk-overlay';

    overlay.innerHTML = '<div class="lk-card" id="lk-card-element">' +
      '<div class="lk-header" id="lk-header-drag" title="' + escapeHtml(L.dragTitle) + '">' +
        '<h3><span style="opacity: 0.6; font-size: 16px;">⠿</span><span>' + escapeHtml(L.modalTitlePrefix) + kanjis.length + escapeHtml(L.modalTitleSuffix) + '</span></h3>' +
        '<div style="display:flex; gap:8px; align-items:center;">' +
          '<button class="lk-btn" id="lk-modal-save-vocab" title="' + escapeHtml(L.saveVocabBtnTitle) + '">' + L.saveVocabBtn + '</button>' +
          '<button class="lk-btn lk-btn-primary" id="lk-open-web-app" title="' + escapeHtml(L.openWebBtnTitle) + '">' + L.openWebBtn + '</button>' +
          '<button class="lk-btn" id="lk-close-modal">' + L.closeBtn + '</button>' +
        '</div>' +
      '</div>' +
      '<div class="lk-body" id="lk-modal-content"></div>' +
    '</div>';

    shadowRoot.appendChild(overlay);
    currentModal = overlay;

    const cardEl = overlay.querySelector('#lk-card-element');
    const headerEl = overlay.querySelector('#lk-header-drag');

    let isDragging = false;
    let startX = 0, startY = 0;
    let initialLeft = 0, initialTop = 0;

    headerEl.onmousedown = (e) => {
      if (e.target.closest('button') || e.target.closest('.lk-btn')) return;
      isDragging = true;
      startX = e.clientX;
      startY = e.clientY;

      const rect = cardEl.getBoundingClientRect();
      initialLeft = rect.left;
      initialTop = rect.top;

      cardEl.style.left = initialLeft + 'px';
      cardEl.style.top = initialTop + 'px';
    };

    const handleMouseMove = (e) => {
      if (!isDragging) return;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;

      let newLeft = initialLeft + dx;
      let newTop = initialTop + dy;

      const maxLeft = window.innerWidth - cardEl.offsetWidth - 10;
      const maxTop = window.innerHeight - 80;

      newLeft = Math.max(10, Math.min(maxLeft, newLeft));
      newTop = Math.max(10, Math.min(maxTop, newTop));

      cardEl.style.left = newLeft + 'px';
      cardEl.style.top = newTop + 'px';
    };

    const handleMouseUp = () => {
      isDragging = false;
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);

    const closeModal = () => {
      if (animTimerId) { clearTimeout(animTimerId); animTimerId = null; }
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      overlay.remove();
      currentModal = null;
    };

    overlay.querySelector('#lk-close-modal').onclick = closeModal;
    overlay.querySelector('#lk-open-web-app').onclick = (e) => {
      e.stopPropagation();
      const targetUrl = TARGET_WEB_APP_URL + '/?text=' + encodeURIComponent(text);
      window.open(targetUrl, '_blank');
    };
    overlay.querySelector('#lk-modal-save-vocab').onclick = (e) => {
      e.stopPropagation();
      renderSaveVocabForm(text, () => renderMainKanjiList(text, kanjis, croppedImgUrl));
    };

    overlay.onclick = (e) => {
      if (e.target === overlay) {
        closeModal();
      }
    };

    renderMainKanjiList(text, kanjis, croppedImgUrl);
  }

  function renderMainKanjiList(rawText, kanjis, croppedImgUrl) {
    const container = currentModal.querySelector('#lk-modal-content');
    if (!container) return;

    let bannerHtml = '';
    if (croppedImgUrl) {
      bannerHtml = '<div class="lk-ocr-banner">' +
        '<img src="' + croppedImgUrl + '" class="lk-ocr-thumb" alt="' + escapeHtml(L.ocrAlt) + '" />' +
        '<div style="flex: 1; font-size: 12px; color: #166534;">' + L.ocrPrefix + kanjis.length + L.ocrSuffix + '</div>' +
      '</div>';
    }

    if (kanjis.length === 0) {
      container.innerHTML = bannerHtml + '<div style="text-align:center; padding: 40px 20px; color: #64748b;">' +
        '<div style="font-size: 32px; margin-bottom: 8px;">🔍</div>' +
        '<div style="font-size: 14px; font-weight: 700; color: #0f172a;">' + L.noKanjiTitle + '</div>' +
        '<div style="font-size: 12px; margin-top: 4px;">' + L.noKanjiDesc + '</div>' +
      '</div>';
      return;
    }

    container.innerHTML = bannerHtml + kanjis.map((k, idx) => {
      const info = getKanjiDetails(k);

      const onyomiStr = Array.isArray(info.onyomi) ? info.onyomi.join(', ') : info.onyomi;
      const kunyomiStr = Array.isArray(info.kunyomi) ? info.kunyomi.join(', ') : info.kunyomi;

      return '<div class="lk-kanji-card">' +
        '<div class="lk-kanji-col1">' +
          '<div style="display:flex; gap:4px; align-items:center; margin-bottom:2px;"><span class="lk-stt-badge">#' + (idx + 1) + '</span><span class="lk-jlpt-badge">' + info.jlpt + '</span></div>' +
          '<div class="lk-kanji-big">' + k + '</div>' +
          (L.showHanViet && info.hanviet ? '<div class="lk-hanviet-badge">' + info.hanviet + '</div>' : '') +
        '</div>' +
        '<div class="lk-kanji-col2 lk-btn-open-practice" data-char="' + k + '" id="lk-col2-svg-' + idx + '"></div>' +
        '<div class="lk-kanji-col3">' +
          '<div class="lk-badge-row"><span class="lk-pill">' + info.strokeCount + ' ' + L.strokeUnit + '</span><span class="lk-pill">' + L.radicalPrefix + info.radical + '</span></div>' +
          '<div class="lk-badge-row"><span class="lk-pill lk-pill-on">On: ' + onyomiStr + '</span><span class="lk-pill lk-pill-kun">Kun: ' + kunyomiStr + '</span></div>' +
          '<div class="lk-meaning"><strong>' + L.meaningPrefix + '</strong> ' + info.meaning + '</div>' +
          '<div class="lk-btn-row"><button class="lk-btn lk-btn-speak" data-text="' + k + '">' + L.speakBtn + '</button><button class="lk-btn lk-btn-primary lk-btn-open-practice" data-char="' + k + '">' + L.practiceBtn + '</button></div>' +
        '</div>' +
      '</div>';
    }).join('');

    kanjis.forEach((k, idx) => {
      const col2El = container.querySelector('#lk-col2-svg-' + idx);
      if (col2El) {
        renderKanjiSvgStatic(k, col2El);
      }
    });

    container.querySelectorAll('.lk-btn-speak').forEach(btn => {
      btn.onclick = () => speakJapanese(btn.dataset.text);
    });

    container.querySelectorAll('.lk-btn-open-practice').forEach(btn => {
      btn.onclick = () => {
        openPracticeModal(btn.dataset.char, rawText, kanjis);
      };
    });
  }

  function openPracticeModal(char, rawText, kanjis) {
    activePracticeTab = 'animation';
    const info = getKanjiDetails(char);

    const container = currentModal.querySelector('#lk-modal-content');
    if (!container) return;

    renderPracticeContent(container, char, info, rawText, kanjis);
  }

  function renderPracticeContent(container, char, info, rawText, kanjis) {
    const isAnim = activePracticeTab === 'animation';
    const isDict = activePracticeTab === 'dictionary';
    const isRad = activePracticeTab === 'radicals';
    const isPrac = activePracticeTab === 'practice';

    container.innerHTML = '<div style="margin-bottom: 12px; display: flex; align-items: center; justify-content: space-between;"><button class="lk-btn" id="lk-back-to-list">' + L.backToList + kanjis.length + L.backToListSuffix + '</button><div style="font-size: 14px; font-weight: 800; color: #0f172a;">' + L.charPrefix + '<span style="font-size: 20px; color: #0d9488;">' + char + '</span>' + (L.showHanViet && info.hanviet ? ' (' + info.hanviet + ')' : '') + '</div></div><div class="lk-practice-subtabs"><button class="lk-subtab ' + (isAnim ? 'active' : '') + '" data-subtab="animation">' + L.tabAnim + '</button><button class="lk-subtab ' + (isDict ? 'active' : '') + '" data-subtab="dictionary">' + L.tabDict + '</button><button class="lk-subtab ' + (isRad ? 'active' : '') + '" data-subtab="radicals">' + L.tabRadicals + '</button><button class="lk-subtab ' + (isPrac ? 'active' : '') + '" data-subtab="practice">' + L.tabPractice + '</button></div><div id="lk-subtab-body"></div>';

    container.querySelector('#lk-back-to-list').onclick = () => {
      if (animTimerId) { clearTimeout(animTimerId); animTimerId = null; }
      renderMainKanjiList(rawText, kanjis, null);
    };

    const subtabs = container.querySelectorAll('.lk-subtab');
    subtabs.forEach(st => {
      st.onclick = () => {
        if (animTimerId) { clearTimeout(animTimerId); animTimerId = null; }
        subtabs.forEach(t => t.classList.remove('active'));
        st.classList.add('active');
        activePracticeTab = st.dataset.subtab;
        renderSubtabBody(container.querySelector('#lk-subtab-body'), char, info);
      };
    });

    renderSubtabBody(container.querySelector('#lk-subtab-body'), char, info);
  }

  let strokeAnimConfig = {
    playing: true,
    speed: 1.0,
    continuous: true,
    multicolor: true,
    showNumbers: true
  };

  async function startStrokeAnimation(char, boxEl, statusPillEl, togglePlayBtn) {
    if (animTimerId) { clearTimeout(animTimerId); animTimerId = null; }
    boxEl.innerHTML = '<div style="font-size: 12px; color: #94a3b8;">' + L.loadingSvg + '</div>';

    try {
      const doc = await fetchKanjiSvgDoc(char);
      const paths = Array.from(doc.querySelectorAll('path[d]'));
      const numberGroup = doc.querySelector('g[id*="StrokeNumbers"]');

      if (paths.length === 0) {
        boxEl.innerHTML = '<div style="font-size: 48px; font-weight: 900; color: #0d9488;">' + char + '</div>';
        return;
      }

      // Format SVG canvas with background grid lines
      const svgEl = doc.querySelector('svg');
      if (svgEl) {
        svgEl.setAttribute('width', '100%');
        svgEl.setAttribute('height', '100%');
        svgEl.setAttribute('style', 'width: 100%; height: 100%; display: block;');

        // Background guide grid lines
        const gridGroup = doc.createElementNS('http://www.w3.org/2000/svg', 'g');
        gridGroup.setAttribute('id', 'lk-grid-lines');
        gridGroup.innerHTML = '<line x1="0" y1="54" x2="109" y2="54" stroke="#e2e8f0" stroke-width="0.8" stroke-dasharray="2,2"/><line x1="54.5" y1="0" x2="54.5" y2="109" stroke="#e2e8f0" stroke-width="0.8" stroke-dasharray="2,2"/>';
        svgEl.insertBefore(gridGroup, svgEl.firstChild);
      }

      // Configure numbers group
      if (numberGroup) {
        numberGroup.setAttribute('style', strokeAnimConfig.showNumbers ? 'display: block;' : 'display: none;');
        const textEls = Array.from(numberGroup.querySelectorAll('text'));
        textEls.forEach((textEl, idx) => {
          const numColor = strokeAnimConfig.multicolor ? STROKE_COLORS[idx % STROKE_COLORS.length] : '#0d9488';
          textEl.setAttribute('fill', numColor);
          textEl.setAttribute('style', 'fill: ' + numColor + ' !important; font-size: 6.5px !important; font-weight: 700 !important;');
        });
      }

      // Prepare paths strokeDasharray
      const pathLengths = paths.map(p => {
        const len = p.getTotalLength();
        p.style.strokeDasharray = len + ' ' + len;
        p.style.strokeDashoffset = len + '';
        p.style.transition = 'none';
        const color = strokeAnimConfig.multicolor ? STROKE_COLORS[paths.indexOf(p) % STROKE_COLORS.length] : '#0f766e';
        p.setAttribute('stroke', color);
        p.setAttribute('style', 'stroke: ' + color + ' !important; stroke-width: 3.5px !important; stroke-linecap: round; stroke-linejoin: round; fill: none; stroke-dasharray: ' + len + ' ' + len + '; stroke-dashoffset: ' + len + ';');
        return len;
      });

      const serializer = new XMLSerializer();
      boxEl.innerHTML = serializer.serializeToString(doc);

      // Re-query newly attached DOM elements inside boxEl
      const domBox = boxEl.querySelector('svg');
      const domPaths = Array.from(domBox.querySelectorAll('path[d]'));

      let currentIdx = 0;
      strokeAnimConfig.playing = true;
      if (togglePlayBtn) togglePlayBtn.innerHTML = L.pauseBtn;

      function playStep() {
        if (!strokeAnimConfig.playing) return;

        if (currentIdx >= domPaths.length) {
          statusPillEl.textContent = L.doneStatusPrefix + domPaths.length + '/' + domPaths.length + ' ' + L.strokeUnit + L.doneStatusSuffix.replace(/^\s*nét/, '').replace(/^\s*strokes/, '');
          if (strokeAnimConfig.continuous) {
            animTimerId = setTimeout(() => {
              // Reset all paths
              domPaths.forEach((p, idx) => {
                p.style.transition = 'none';
                p.style.strokeDashoffset = pathLengths[idx] + '';
              });
              currentIdx = 0;
              playStep();
            }, 1000);
          } else {
            strokeAnimConfig.playing = false;
            if (togglePlayBtn) togglePlayBtn.innerHTML = L.resumeBtn;
          }
          return;
        }

        const strokeNum = currentIdx + 1;
        statusPillEl.textContent = L.strokeStepPrefix + strokeNum + ' / ' + domPaths.length;

        const curPath = domPaths[currentIdx];
        const len = pathLengths[currentIdx];
        const duration = 0.45 / strokeAnimConfig.speed;

        curPath.style.transition = 'stroke-dashoffset ' + duration + 's linear';
        curPath.style.strokeDashoffset = '0';

        currentIdx++;
        animTimerId = setTimeout(playStep, (duration * 1000) + 40);
      }

      playStep();

    } catch (err) {
      boxEl.innerHTML = '<div style="font-size: 48px; font-weight: 900; color: #0d9488;">' + char + '</div>';
    }
  }

  function renderSubtabBody(body, char, info) {
    if (!body) return;

    if (activePracticeTab === 'animation') {
      body.innerHTML = '<div style="text-align: center; padding: 10px 0;">' +
        '<div style="display:inline-flex; align-items:center; gap:8px; background:#f0fdf4; border:1px solid #bbf7d0; color:#166534; padding:4px 12px; border-radius:20px; font-size:12px; font-weight:700; margin-bottom:12px;" id="lk-stroke-status-pill">' +
          L.playingAnim +
        '</div>' +
        '<div style="width: 250px; height: 250px; margin: 0 auto; background: #ffffff; border: 2px solid #e2e8f0; border-radius: 16px; padding: 12px; display: flex; align-items: center; justify-content: center; position: relative; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.05);" id="lk-anim-svg-box"></div>' +
        '<div style="margin-top: 14px; display: flex; flex-wrap: wrap; gap: 8px; justify-content: center; align-items: center;">' +
          '<button class="lk-btn lk-btn-primary" id="lk-anim-toggle-play">' + L.pauseBtn + '</button>' +
          '<button class="lk-btn" id="lk-anim-replay">' + L.replayBtn + '</button>' +
          '<button class="lk-btn" id="lk-anim-speed-btn">' + L.speedPrefix + '1.0x</button>' +
          '<button class="lk-btn" id="lk-anim-speak-btn">' + L.speakBtn + '</button>' +
        '</div>' +
        '<div style="margin-top: 10px; display: flex; gap: 10px; justify-content: center; font-size: 11px; color: #475569;">' +
          '<label style="cursor:pointer; display:flex; align-items:center; gap:4px;"><input type="checkbox" id="lk-anim-chk-continuous" /> ' + L.continuousChk + '</label>' +
          '<label style="cursor:pointer; display:flex; align-items:center; gap:4px;"><input type="checkbox" id="lk-anim-chk-color" checked /> ' + L.colorChk + '</label>' +
          '<label style="cursor:pointer; display:flex; align-items:center; gap:4px;"><input type="checkbox" id="lk-anim-chk-numbers" checked /> ' + L.numbersChk + '</label>' +
        '</div>' +
      '</div>';

      const animBox = body.querySelector('#lk-anim-svg-box');
      const statusPill = body.querySelector('#lk-stroke-status-pill');
      const togglePlayBtn = body.querySelector('#lk-anim-toggle-play');

      startStrokeAnimation(char, animBox, statusPill, togglePlayBtn);

      togglePlayBtn.onclick = () => {
        strokeAnimConfig.playing = !strokeAnimConfig.playing;
        togglePlayBtn.innerHTML = strokeAnimConfig.playing ? L.pauseBtn : L.resumeBtn;
        if (strokeAnimConfig.playing) {
          startStrokeAnimation(char, animBox, statusPill, togglePlayBtn);
        } else if (animTimerId) {
          clearTimeout(animTimerId);
          animTimerId = null;
        }
      };

      body.querySelector('#lk-anim-replay').onclick = () => {
        startStrokeAnimation(char, animBox, statusPill, togglePlayBtn);
      };

      const speedBtn = body.querySelector('#lk-anim-speed-btn');
      speedBtn.onclick = () => {
        if (strokeAnimConfig.speed === 1.0) strokeAnimConfig.speed = 1.5;
        else if (strokeAnimConfig.speed === 1.5) strokeAnimConfig.speed = 2.0;
        else strokeAnimConfig.speed = 1.0;
        speedBtn.textContent = L.speedPrefix + strokeAnimConfig.speed.toFixed(1) + 'x';
        startStrokeAnimation(char, animBox, statusPill, togglePlayBtn);
      };

      body.querySelector('#lk-anim-speak-btn').onclick = () => speakJapanese(char);

      const chkContinuous = body.querySelector('#lk-anim-chk-continuous');
      chkContinuous.onchange = (e) => { strokeAnimConfig.continuous = e.target.checked; };

      const chkColor = body.querySelector('#lk-anim-chk-color');
      chkColor.onchange = (e) => {
        strokeAnimConfig.multicolor = e.target.checked;
        startStrokeAnimation(char, animBox, statusPill, togglePlayBtn);
      };

      const chkNumbers = body.querySelector('#lk-anim-chk-numbers');
      chkNumbers.onchange = (e) => {
        strokeAnimConfig.showNumbers = e.target.checked;
        startStrokeAnimation(char, animBox, statusPill, togglePlayBtn);
      };

    } else if (activePracticeTab === 'dictionary') {
      const onyomiStr = Array.isArray(info.onyomi) ? info.onyomi.join(', ') : info.onyomi;
      const kunyomiStr = Array.isArray(info.kunyomi) ? info.kunyomi.join(', ') : info.kunyomi;

      let compoundsHtml = '';
      if (info.examples && info.examples.length > 0) {
        compoundsHtml = '<div style="margin-top: 14px;"><div style="font-size: 13px; font-weight: 800; color: #0f172a; margin-bottom: 8px;">' + L.compoundsHeading + '</div>' +
          '<div style="display: flex; flex-direction: column; gap: 6px;">' +
          info.examples.map(ex => (
            '<div style="background: #ffffff; padding: 8px 12px; border-radius: 8px; border: 1px solid #cbd5e1; font-size: 12px; display: flex; justify-content: space-between; align-items: center;">' +
              '<div><strong style="color: #0f766e; font-size: 14px;">' + ex.word + '</strong> <span style="color: #64748b; font-size: 11px;">(' + (ex.reading || ex.hiragana || '') + ')</span></div>' +
              '<div style="color: #334155; font-weight: 500;">' + ex.meaning + '</div>' +
            '</div>'
          )).join('') +
          '</div></div>';
      }

      body.innerHTML = '<div style="background: #f8fafc; padding: 16px; border-radius: 14px; border: 1px solid #e2e8f0;">' +
        '<div style="font-size: 13px; font-weight: 700; color: #0f172a; margin-bottom: 8px;">' + (L.showHanViet && info.hanviet ? (L.hvLabel + ' <span style="color: #0d9488;">' + info.hanviet + '</span> • ') : '') + L.levelLabel + ' <span style="color: #0f766e;">' + info.jlpt + '</span></div>' +
        '<div style="font-size: 13px; color: #334155; margin-bottom: 6px;"><strong>' + L.onLabel + '</strong> ' + onyomiStr + ' | <strong>' + L.kunLabel + '</strong> ' + kunyomiStr + '</div>' +
        '<div style="font-size: 13px; color: #334155; margin-bottom: 8px;"><strong>' + L.meaningPrefix + '</strong> ' + info.meaning + '</div>' +
        '<div style="font-size: 12px; color: #64748b;">' + L.mainRadicalLabel + ' <strong>' + info.radical + '</strong> (' + info.strokeCount + ' ' + L.strokeUnit + ')</div>' +
        compoundsHtml +
      '</div>';

    } else if (activePracticeTab === 'radicals') {
      body.innerHTML = '<div style="background: #f8fafc; padding: 16px; border-radius: 14px; border: 1px solid #e2e8f0;">' +
        '<div style="font-size: 13px; font-weight: 700; color: #0f172a; margin-bottom: 6px;">' + L.radicalsHeading + '</div>' +
        '<div style="font-size: 15px; font-weight: 700; color: #0d9488; margin-bottom: 10px;">' + L.mainRadicalLabel + ' ' + info.radical + ' (' + info.strokeCount + ' ' + L.strokeUnit + ')</div>' +
        '<div style="font-size: 12px; color: #475569; line-height: 1.6;">' + L.radicalsDesc1 + '<strong>' + char + '</strong>' + (L.showHanViet && info.hanviet ? ' (' + info.hanviet + ')' : '') + L.radicalsDesc2 + '<strong>' + info.radical + '</strong>' + L.radicalsDesc3 + '<strong>' + info.strokeCount + '</strong>' + L.radicalsDesc4 + '</div>' +
      '</div>';

    } else if (activePracticeTab === 'practice') {
      body.innerHTML = '<div style="text-align: center;">' +
        '<p style="font-size: 12px; color: #64748b; margin-bottom: 12px;">' + L.traceHint + '</p>' +
        '<div class="lk-canvas-wrap">' +
          '<canvas id="lk-practice-canvas" width="260" height="260"></canvas>' +
          '<div style="display: flex; gap: 10px;">' +
            '<button class="lk-btn" id="lk-clear-practice">' + L.clearCanvasBtn + '</button>' +
            '<button class="lk-btn lk-btn-primary" id="lk-speak-practice">' + L.speakBtn + '</button>' +
          '</div>' +
        '</div>' +
      '</div>';

      setupPracticeCanvas(body.querySelector('#lk-practice-canvas'), char);
      body.querySelector('#lk-speak-practice').onclick = () => speakJapanese(char);
    }
  }

  function setupPracticeCanvas(canvas, char) {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    function drawTemplate() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(130, 0); ctx.lineTo(130, 260);
      ctx.moveTo(0, 130); ctx.lineTo(260, 130);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.font = '170px "Noto Sans JP", "Hiragino Sans", sans-serif';
      ctx.fillStyle = '#cbd5e1';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(char, 130, 135);
    }

    drawTemplate();

    let isDrawing = false;
    ctx.strokeStyle = '#0d9488';
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    function startDraw(x, y) {
      isDrawing = true;
      ctx.beginPath();
      ctx.moveTo(x, y);
    }
    function moveDraw(x, y) {
      if (!isDrawing) return;
      ctx.lineTo(x, y);
      ctx.stroke();
    }
    function endDraw() { isDrawing = false; }

    canvas.onmousedown = (e) => startDraw(e.offsetX, e.offsetY);
    canvas.onmousemove = (e) => moveDraw(e.offsetX, e.offsetY);
    canvas.onmouseup = endDraw;

    canvas.ontouchstart = (e) => {
      const rect = canvas.getBoundingClientRect();
      const touch = e.touches[0];
      startDraw(touch.clientX - rect.left, touch.clientY - rect.top);
    };
    canvas.ontouchmove = (e) => {
      const rect = canvas.getBoundingClientRect();
      const touch = e.touches[0];
      moveDraw(touch.clientX - rect.left, touch.clientY - rect.top);
    };
    canvas.ontouchend = endDraw;

    const clearBtn = shadowRoot.querySelector('#lk-clear-practice');
    if (clearBtn) clearBtn.onclick = drawTemplate;
  }

  function renderSaveVocabForm(initialSelection, onBackToKanjiList) {
    if (!currentModal) {
      openModal(initialSelection || '');
    }
    const container = currentModal ? currentModal.querySelector('#lk-modal-content') : null;
    if (!container) return;

    const trimmed = String(initialSelection || '').trim();
    const isSentence = trimmed.length > 20 || /[。！？\\n]/.test(trimmed);
    const defaultWord = isSentence ? '' : trimmed.slice(0, 80);
    const defaultExample = isSentence ? trimmed.slice(0, 300) : '';

    container.innerHTML =
      '<div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:12px;">' +
        '<div style="font-size:14px; font-weight:800; color:#0f172a;">' + L.vocabTitle + '</div>' +
        (typeof onBackToKanjiList === 'function' ? '<button class="lk-btn" id="lk-vocab-back-btn">' + L.vocabBackBtn + '</button>' : '') +
      '</div>' +
      '<div class="lk-vocab-form">' +
        '<div class="lk-vocab-error" id="lk-vocab-error"></div>' +
        '<div class="lk-vocab-field">' +
          '<label class="lk-vocab-label" for="lk-vocab-word">' + L.vocabWordLabel + '</label>' +
          '<input type="text" id="lk-vocab-word" class="lk-vocab-input" placeholder="' + escapeHtml(L.vocabWordPh) + '" value="' + escapeHtml(defaultWord) + '" />' +
        '</div>' +
        '<div class="lk-vocab-field">' +
          '<label class="lk-vocab-label" for="lk-vocab-reading">' + L.vocabReadingLabel + '</label>' +
          '<input type="text" id="lk-vocab-reading" class="lk-vocab-input" placeholder="' + escapeHtml(L.vocabReadingPh) + '" />' +
        '</div>' +
        '<div class="lk-vocab-field">' +
          '<label class="lk-vocab-label" for="lk-vocab-meaning">' + L.vocabMeaningLabel + '</label>' +
          '<input type="text" id="lk-vocab-meaning" class="lk-vocab-input" placeholder="' + escapeHtml(L.vocabMeaningPh) + '" />' +
        '</div>' +
        '<div class="lk-vocab-field">' +
          '<label class="lk-vocab-label" for="lk-vocab-example">' + L.vocabExampleLabel + '</label>' +
          '<textarea id="lk-vocab-example" class="lk-vocab-textarea" rows="3" placeholder="' + escapeHtml(L.vocabExamplePh) + '">' + escapeHtml(defaultExample) + '</textarea>' +
        '</div>' +
        '<label style="display:flex; align-items:center; gap:8px; font-size:12px; color:#334155; cursor:pointer;">' +
          '<input type="checkbox" id="lk-vocab-cloze-chk" checked />' +
          '<span>' + L.vocabClozeChk + '</span>' +
        '</label>' +
        '<div style="display:flex; justify-content:flex-end; gap:8px; margin-top:4px;">' +
          '<button type="button" class="lk-btn lk-btn-primary" id="lk-vocab-submit-btn">' + L.vocabSubmitBtn + '</button>' +
        '</div>' +
      '</div>';

    const backBtn = container.querySelector('#lk-vocab-back-btn');
    if (backBtn && typeof onBackToKanjiList === 'function') {
      backBtn.onclick = onBackToKanjiList;
    }

    const submitBtn = container.querySelector('#lk-vocab-submit-btn');
    const errBox = container.querySelector('#lk-vocab-error');
    if (submitBtn) {
      submitBtn.onclick = () => {
        const word = (container.querySelector('#lk-vocab-word')?.value || '').trim().slice(0, 100);
        const reading = (container.querySelector('#lk-vocab-reading')?.value || '').trim().slice(0, 120);
        const meaning = (container.querySelector('#lk-vocab-meaning')?.value || '').trim().slice(0, 200);
        let exampleJp = (container.querySelector('#lk-vocab-example')?.value || '').trim().slice(0, 350);
        const wrapCloze = Boolean(container.querySelector('#lk-vocab-cloze-chk')?.checked);

        if (!word) {
          if (errBox) {
            errBox.textContent = L.vocabWordRequired;
            errBox.style.display = 'block';
          }
          return;
        }
        if (errBox) errBox.style.display = 'none';

        if (wrapCloze && exampleJp && !exampleJp.includes('{{c1::') && exampleJp.includes(word)) {
          exampleJp = exampleJp.replace(word, '{{c1::' + word + '}}');
        }

        const payload = {
          word: word,
          reading: reading,
          meaning: meaning,
          exampleJp: exampleJp,
          folderName: L.vocabDefaultFolder,
        };
        const targetUrl = TARGET_WEB_APP_URL + '/vocab?quickAddVocab=' + encodeURIComponent(JSON.stringify(payload));
        window.open(targetUrl, '_blank');
      };
    }
  }

  function openSaveVocabModal(initialSelection) {
    openModal(initialSelection || '');
    renderSaveVocabForm(initialSelection || '', null);
  }

  const onRuntimeMessage = (req, sender, sendResponse) => {
    if (req.action === "START_SCREEN_SNIP" || req.action === "ACTIVATE_SNIP_MODE") {
      startScreenSnipping(req.imageUri || null);
      sendResponse({ success: true });
      return true;
    }
    if (req.action === "OPEN_KANJI_MODAL" && req.text) {
      openModal(req.text);
      sendResponse({ success: true });
      return true;
    }
    if (req.action === "OPEN_SAVE_VOCAB_MODAL") {
      openSaveVocabModal(req.text || '');
      sendResponse({ success: true });
      return true;
    }
  };

  if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.onMessage) {
    chrome.runtime.onMessage.addListener(onRuntimeMessage);
  }

  // Cho phép bản script kế tiếp dọn sạch bản này trước khi chạy
  window.__LUYEN_KANJI_CLEANUP__ = function () {
    try { document.removeEventListener('mouseup', onDocMouseUp); } catch (e) {}
    try {
      if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.onMessage) {
        chrome.runtime.onMessage.removeListener(onRuntimeMessage);
      }
    } catch (e) {}
    try { if (snippingContainer) { snippingContainer.remove(); snippingContainer = null; } } catch (e) {}
    try { if (currentModal) { currentModal.remove(); currentModal = null; } } catch (e) {}
    try { if (currentTooltip) { currentTooltip.remove(); currentTooltip = null; } } catch (e) {}
    try { if (animTimerId) { clearTimeout(animTimerId); animTimerId = null; } } catch (e) {}
    try { if (styleEl && styleEl.parentNode) styleEl.parentNode.removeChild(styleEl); } catch (e) {}
  };
})();`;
      zip.file('content.js', contentJsCode);

      // 4. Add Popup HTML & JS
      zip.file('popup.html', `<!DOCTYPE html>
<html lang="${isEn ? 'en' : 'vi'}">
<head>
  <meta charset="UTF-8">
  <title>${brandName} Popup</title>
  <style>
    body { width: 340px; margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background-color: #ffffff; color: #0f172a; }
    .header { background: #0f172a; color: #ffffff; padding: 12px 16px; display: flex; align-items: center; justify-content: space-between; }
    .header h2 { margin: 0; font-size: 15px; font-weight: 800; display: flex; align-items: center; gap: 8px; }
    .badge { font-size: 10px; background: #0d9488; color: #ffffff; padding: 2px 7px; border-radius: 9999px; font-weight: 700; }
    .content { padding: 16px; }
    .btn-snip { width: 100%; display: flex; align-items: center; justify-content: center; gap: 8px; padding: 10px 14px; background: #0d9488; color: #ffffff; border: none; border-radius: 10px; font-size: 12.5px; font-weight: 700; cursor: pointer; margin-bottom: 8px; transition: background 0.15s; }
    .btn-snip:hover { background: #0f766e; }
    .btn-upload { background: #0f172a; margin-bottom: 14px; }
    .btn-upload:hover { background: #1e293b; }
    .search-box { display: flex; gap: 6px; margin-bottom: 14px; }
    input[type="text"] { flex: 1; padding: 8px 12px; border: 1px solid #cbd5e1; border-radius: 8px; font-size: 13px; outline: none; }
    input[type="text"]:focus { border-color: #0d9488; }
    .btn-search { padding: 8px 14px; background: #0f172a; color: #ffffff; border: none; border-radius: 8px; font-size: 13px; font-weight: 600; cursor: pointer; }
    .footer { padding: 10px 16px; background: #f8fafc; border-top: 1px solid #e2e8f0; font-size: 11px; display: flex; align-items: center; justify-content: space-between; color: #64748b; }
    .footer a { color: #0d9488; text-decoration: none; font-weight: 700; }
  </style>
</head>
<body>
  <div class="header">
    <h2>⛩️ ${brandName} <span class="badge">v3.1</span></h2>
  </div>
  <div class="content">
    <button class="btn-snip" id="btn-snip-capture">
      <span>${isEn ? '📸 Snip Screen to Scan Kanji (Ctrl+Shift+K)' : '📸 Khoanh vùng quét Kanji (Ctrl+Shift+K)'}</span>
    </button>
    <button class="btn-snip btn-upload" id="btn-save-vocab-popup" style="margin-bottom: 8px;">
      <span>${isEn ? '💾 Save Word &amp; Cloze to Vocabulary' : '💾 Lưu Từ vựng &amp; Cloze vào Kho'}</span>
    </button>
    <input type="file" id="popup-file-input" accept="image/*" style="display:none;" />
    <button class="btn-snip btn-upload" id="btn-upload-image">
      <span>${isEn ? '🖼️ Choose Image / Paste Image (Ctrl+V)' : '🖼️ Chọn tệp ảnh / Dán ảnh (Ctrl+V)'}</span>
    </button>
    <div style="font-size: 11px; font-weight: 700; color: #64748b; margin-bottom: 6px;">${isEn ? 'QUICK KANJI LOOKUP' : 'TRA CỨU NHANH KANJI'}</div>
    <div class="search-box">
      <input type="text" id="quick-search-input" placeholder="${isEn ? 'e.g. 日本語, 勉強, 駅...' : 'Ví dụ: 日本語, 勉強, 駅...'}">
      <button class="btn-search" id="quick-search-btn">${isEn ? 'Go' : 'Tra'}</button>
    </div>
  </div>
  <div class="footer">
    <span>${brandName} Extension</span>
    <a href="${webBaseUrl}" target="_blank" rel="noopener noreferrer" id="open-web-app">🌐 Web App ↗</a>
  </div>
  <script src="popup.js"></script>
</body>
</html>`);

      zip.file('popup.js', `document.addEventListener('DOMContentLoaded', () => {
  const searchInput = document.getElementById('quick-search-input');
  const searchBtn = document.getElementById('quick-search-btn');
  const snipBtn = document.getElementById('btn-snip-capture');
  const saveVocabBtn = document.getElementById('btn-save-vocab-popup');
  const uploadBtn = document.getElementById('btn-upload-image');
  const fileInput = document.getElementById('popup-file-input');
  const openWebLink = document.getElementById('open-web-app');

  if (saveVocabBtn) {
    saveVocabBtn.addEventListener('click', () => {
      const text = searchInput ? searchInput.value.trim() : '';
      chrome.runtime.sendMessage({ action: "TRIGGER_SAVE_VOCAB", text: text }, () => window.close());
    });
  }

  if (snipBtn) {
    snipBtn.addEventListener('click', () => {
      chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        const tabId = tabs[0]?.id;
        if (tabId) {
          chrome.tabs.sendMessage(tabId, { action: "START_SCREEN_SNIP" }, () => {
            if (chrome.runtime.lastError) {
              chrome.scripting.executeScript({ target: { tabId: tabId }, files: ["content.js"] }, () => {
                chrome.tabs.sendMessage(tabId, { action: "START_SCREEN_SNIP" });
                window.close();
              });
            } else {
              window.close();
            }
          });
        } else {
          chrome.runtime.sendMessage({ action: "TRIGGER_CAPTURE_SCREEN" }, () => window.close());
        }
      });
    });
  }

  if (uploadBtn && fileInput) {
    uploadBtn.addEventListener('click', () => {
      fileInput.click();
    });
    fileInput.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (file) processImageFileInPopup(file);
    });
  }

  window.addEventListener('paste', (e) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (let i = 0; i < items.length; i++) {
      if (items[i].type.startsWith('image/')) {
        const blob = items[i].getAsFile();
        if (blob) {
          processImageFileInPopup(blob);
          break;
        }
      }
    }
  });

  function processImageFileInPopup(fileOrBlob) {
    if (!fileOrBlob) return;
    if (uploadBtn) uploadBtn.innerText = ${JSON.stringify(isEn ? '⌛ Reading image...' : '⌛ Đang đọc ảnh...')};

    const reader = new FileReader();
    reader.onload = (e) => {
      const dataUrl = e.target?.result;
      if (!dataUrl) return;

      chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        const tabId = tabs[0]?.id;
        if (tabId) {
          chrome.tabs.sendMessage(tabId, { action: "START_SCREEN_SNIP_DATA_URL", imageUri: dataUrl }, () => {
            if (chrome.runtime.lastError) {
              chrome.scripting.executeScript({ target: { tabId: tabId }, files: ["content.js"] }, () => {
                chrome.tabs.sendMessage(tabId, { action: "START_SCREEN_SNIP_DATA_URL", imageUri: dataUrl });
                window.close();
              });
            } else {
              window.close();
            }
          });
        }
      });
    };
    reader.readAsDataURL(fileOrBlob);
  }

  function triggerSearch() {
    const text = searchInput ? searchInput.value.trim() : '';
    if (!text) return;
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const tabId = tabs[0]?.id;
      if (tabId) {
        chrome.tabs.sendMessage(tabId, { action: "OPEN_KANJI_MODAL", text: text }, () => {
          if (chrome.runtime.lastError) {
            chrome.scripting.executeScript({ target: { tabId: tabId }, files: ["content.js"] }, () => {
              chrome.tabs.sendMessage(tabId, { action: "OPEN_KANJI_MODAL", text: text });
              window.close();
            });
          } else {
            window.close();
          }
        });
      }
    });
  }

  if (searchBtn) searchBtn.addEventListener('click', triggerSearch);
  if (searchInput) searchInput.addEventListener('keypress', (e) => { if (e.key === 'Enter') triggerSearch(); });
  if (openWebLink) {
    openWebLink.addEventListener('click', (e) => {
      e.preventDefault();
      chrome.tabs.create({ url: ${JSON.stringify(webBaseUrl)} });
    });
  }
});`);

      // 5. Generate actual PNG icons for Chrome Extension Manifest V3
      const createIconBlob = (size: number): Promise<Blob> => {
        return new Promise((resolve) => {
          const canvas = document.createElement('canvas');
          canvas.width = size;
          canvas.height = size;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.fillStyle = '#0f172a';
            ctx.fillRect(0, 0, size, size);

            ctx.fillStyle = '#0d9488';
            ctx.beginPath();
            ctx.arc(size / 2, size / 2, size * 0.45, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = '#ffffff';
            ctx.font = `bold ${Math.floor(size * 0.5)}px sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('漢', size / 2, size / 2 + size * 0.04);
          }
          canvas.toBlob((blob) => {
            if (blob) resolve(blob);
          }, 'image/png');
        });
      };

      const icon16 = await createIconBlob(16);
      const icon48 = await createIconBlob(48);
      const icon128 = await createIconBlob(128);

      const iconsFolder = zip.folder('icons');
      if (iconsFolder) {
        iconsFolder.file('icon16.png', icon16);
        iconsFolder.file('icon48.png', icon48);
        iconsFolder.file('icon128.png', icon128);
      }

      // Generate ZIP blob
      const content = await zip.generateAsync({ type: 'blob' });
      saveAs(content, `${zipFolderName}.zip`);

      setExportDone(true);
    } catch (err) {
      console.error('Error packaging ZIP file:', err);
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="bg-gradient-to-br from-slate-900 via-teal-950 to-slate-900 text-white rounded-2xl p-6 sm:p-8 shadow-xl border border-teal-800/40 my-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div>
          <div className="flex items-center gap-2.5 mb-2">
            <span className="p-2 bg-teal-500/20 text-teal-300 rounded-xl border border-teal-500/30">
              <Chrome className="w-5 h-5" />
            </span>
            <span className="text-xs font-bold uppercase tracking-wider text-teal-400 bg-teal-950/80 px-2.5 py-1 rounded-full border border-teal-700/50">
              {t('srs:extensionCard.badge')}
            </span>
          </div>
          <h3 className="text-xl sm:text-2xl font-black text-white tracking-tight">
            {t('srs:extensionCard.title', { brandName })}
          </h3>
          <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-2xl leading-relaxed">
            <Trans
              ns="srs"
              i18nKey="extensionCard.description"
              components={{
                bold1: <strong />,
                bold2: <strong />,
                code: <code>{isEn ? '{{c1::word}}' : '{{c1::từ}}'}</code>,
              }}
            />
          </p>
        </div>

        <button
          type="button"
          onClick={handleDownloadZip}
          disabled={isExporting}
          className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold px-6 py-3.5 rounded-xl transition-all shadow-lg shadow-emerald-500/25 flex items-center justify-center gap-2.5 cursor-pointer shrink-0 disabled:opacity-50 text-xs sm:text-[13px] active:scale-95"
        >
          {isExporting ? (
            <>
              <div className="w-4 h-4 border-2 border-slate-950 border-t-transparent rounded-full animate-spin" />
              <span>{t('srs:extensionCard.zippingBtn')}</span>
            </>
          ) : exportDone ? (
            <>
              <CheckCircle2 className="w-5 h-5 text-slate-950" />
              <span>{t('srs:extensionCard.downloadedBtn')}</span>
            </>
          ) : (
            <>
              <Download className="w-5 h-5 text-slate-950" />
              <span>{t('srs:extensionCard.downloadBtn')}</span>
            </>
          )}
        </button>
      </div>

      {/* Installation steps guide */}
      <div className="mt-6 pt-6 border-t border-slate-800/80 grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-slate-300">
        <div className="bg-slate-800/50 p-3.5 rounded-xl border border-slate-700/50">
          <div className="font-bold text-white mb-1">{t('srs:extensionCard.step1Title')}</div>
          <div>
            <Trans
              ns="srs"
              i18nKey="extensionCard.step1Desc"
              components={{ code: <code>{zipFolderName}</code> }}
            />
          </div>
        </div>
        <div className="bg-slate-800/50 p-3.5 rounded-xl border border-slate-700/50">
          <div className="font-bold text-white mb-1">{t('srs:extensionCard.step2Title')}</div>
          <div>
            <Trans
              ns="srs"
              i18nKey="extensionCard.step2Desc"
              components={{
                code: <code>chrome://extensions</code>,
                bold: <strong />,
              }}
            />
          </div>
        </div>
        <div className="bg-slate-800/50 p-3.5 rounded-xl border border-slate-700/50">
          <div className="font-bold text-white mb-1">{t('srs:extensionCard.step3Title')}</div>
          <div>
            <Trans
              ns="srs"
              i18nKey="extensionCard.step3Desc"
              components={{ bold: <strong /> }}
            />
          </div>
        </div>
      </div>
    </div>
  );
};