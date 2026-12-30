import React, { useState } from 'react';
import JSZip from 'jszip';
import { saveAs } from 'file-saver';
import { Download, Chrome, CheckCircle2 } from 'lucide-react';
import { useTranslation, Trans } from 'react-i18next';
import { useLocale } from '../context/LocaleContext';
import { KANJI_DICTIONARY, SINO_VIETNAMESE_MAP } from '../data/kanjiDictionary';
import { preloadEnglishMeanings } from '../services/kanjiEnService';

import manifestRaw from '../extension/manifest.json?raw';
import stylesRaw from '../extension/styles.css?raw';
import backgroundRaw from '../extension/background.js?raw';
import strokeEngineRaw from '../extension/stroke-engine.js?raw';
import contentRaw from '../extension/content.js?raw';
import popupHtmlRaw from '../extension/popup.html?raw';
import popupJsRaw from '../extension/popup.js?raw';

const EXTENSION_VERSION = '4.0.0';

function buildExtensionStrings(isEn: boolean, brandName: string) {
  if (isEn) {
    return {
      brand: brandName,
      searchPh: 'Kanji, word, or kana...',
      searchBtn: 'Go',
      tabLookup: 'Lookup',
      tabPractice: 'Strokes',
      tabSave: 'Save',
      modeAnim: 'Animate',
      modeTrace: 'Practice',
      tooltipLookup: 'Lookup',
      tooltipSave: 'Save',
      tooltipWeb: 'Web',
      tooltipLookupTitle: 'Open Side Drawer lookup',
      tooltipSaveTitle: 'Save Word & Cloze',
      tooltipWebTitle: `Open in ${brandName} Web App`,
      snipPrompt: 'Drag to select Japanese text area',
      snipScanAll: 'Scan page',
      snipCancel: 'Cancel (Esc)',
      ocrScanning: 'Recognizing Japanese text...',
      ocrFallbackNote: 'Image OCR is unavailable; showing selectable text in that area.',
      ocrEmptyNote: 'No Japanese text detected in the selected region.',
      ocrResultPrefix: 'Scanned image',
      vocabSection: 'Vocabulary',
      kanjiSection: 'Kanji Breakdown',
      showOriginalEn: 'Show EN',
      hideOriginalEn: 'Hide EN',
      originalEnLabel: 'English Gloss',
      emptyLookupTitle: 'Type or highlight Japanese',
      emptyLookupDesc: 'Supports compounds (発見, 伝統文化), single Kanji, and Ctrl+Shift+K screen OCR.',
      noKanjiTitle: 'No Kanji found',
      noKanjiDesc: 'Try selecting another Japanese phrase or snipping an image region.',
      lookupLoading: 'Looking up word...',
      lookupOffline: 'Showing offline Kanji data.',
      strokeUnit: 'strokes',
      radicalLabel: 'Radical',
      onLabel: 'On',
      kunLabel: 'Kun',
      meaningLabel: 'Meaning',
      levelLabel: 'Level',
      compoundsTitle: 'Common Compounds',
      hvLabel: 'Sino-Viet',
      speak: 'Listen',
      practiceBtn: 'Strokes',
      saveThisWord: 'Save',
      saveWordLabel: 'Word (Kanji / Kana)',
      saveReadingLabel: 'Reading (Kana)',
      saveMeaningLabel: 'Meaning',
      saveExampleLabel: 'Example sentence (optional)',
      saveClozeLabel: 'Auto-wrap Anki Cloze {{c1::word}} when found in example',
      saveSubmit: 'Save & Open Web Vault',
      saveWordRequired: 'Please enter a word before saving.',
      saveDefaultFolder: 'Extension Vocabulary',
      saveWordPh: 'e.g. 発見, 図書館...',
      saveReadingPh: 'e.g. はっけん, としょかん...',
      saveMeaningPh: 'e.g. discovery, library...',
      saveExamplePh: 'e.g. 新しい方法を発見した。',
      openWeb: 'Open Web App',
      close: 'Close',
      expand: 'Widen drawer',
      collapse: 'Compact drawer',
      themeTitle: 'Switch Light / Dark / Auto',
      themeAuto: 'Auto',
      themeLight: 'Light',
      themeDark: 'Dark',
      loadingSvg: 'Loading strokes...',
      svgFallbackNote: 'Stroke vector data could not be loaded offline.',
      play: 'Play',
      pause: 'Pause',
      resume: 'Resume',
      replay: 'Replay',
      prevStroke: 'Previous stroke',
      nextStroke: 'Next stroke',
      loop: 'Loop',
      multicolor: 'Color',
      numbers: 'Numbers',
      ghost: 'Guide',
      strokeLabel: 'Stroke',
      strokeGalleryTitle: 'Stroke-by-Stroke Guide',
      traceHint: 'Trace each stroke in order. Accurate strokes snap into place.',
      traceBlindHint: 'Recall mode: write from memory or toggle Guide back on.',
      undo: 'Undo',
      hint: 'Hint',
      clear: 'Clear',
      retry: 'Retry',
      nextKanji: 'Next',
      completeTitle: 'Completed',
      accuracyLabel: 'Accuracy',
      attemptsLabel: 'Attempts',
      errTooShort: 'Stroke is too short. Draw a bit further.',
      errStartFar: 'Starting point is too far from the stroke start.',
      errDirection: 'Wrong direction. Pull the stroke the opposite way.',
      errOffPath: 'Stroke drifted off the guide. Try Hint or draw closer.',
      prevChar: 'Previous',
      nextChar: 'Next',
      noSvgForPractice: 'Vector stroke data unavailable for scoring this character.',
    };
  }

  return {
    brand: brandName,
    searchPh: 'Tra Kanji, từ vựng, kana...',
    searchBtn: 'Tra',
    tabLookup: 'Tra cứu',
    tabPractice: 'Luyện nét',
    tabSave: 'Lưu từ',
    modeAnim: 'Hoạt ảnh nét',
    modeTrace: 'Tập viết',
    tooltipLookup: 'Tra cứu',
    tooltipSave: 'Lưu từ',
    tooltipWeb: 'Web',
    tooltipLookupTitle: 'Mở Side Drawer tra cứu',
    tooltipSaveTitle: 'Lưu từ vựng & Cloze',
    tooltipWebTitle: `Mở trên Web App ${brandName}`,
    snipPrompt: 'Kéo chuột chọn vùng chữ Nhật cần quét',
    snipScanAll: 'Quét chữ trang',
    snipCancel: 'Hủy (Esc)',
    ocrScanning: 'Đang nhận diện chữ trong ảnh...',
    ocrFallbackNote: 'Chưa kết nối được OCR ảnh; đã lấy chữ có sẵn tại vùng chọn.',
    ocrEmptyNote: 'Không nhận diện được chữ tiếng Nhật trong vùng ảnh này.',
    ocrResultPrefix: 'Ảnh đã quét',
    vocabSection: 'Từ vựng',
    kanjiSection: 'Chữ Kanji trong từ',
    showOriginalEn: 'Xem gốc EN',
    hideOriginalEn: 'Ẩn gốc EN',
    originalEnLabel: 'Nghĩa gốc tiếng Anh',
    emptyLookupTitle: 'Nhập hoặc bôi đen chữ Nhật',
    emptyLookupDesc: 'Hỗ trợ từ ghép (発見, 伝統文化), chữ Kanji đơn và chụp vùng ảnh bằng Ctrl+Shift+K.',
    noKanjiTitle: 'Không tìm thấy chữ Kanji',
    noKanjiDesc: 'Thử bôi đen đoạn tiếng Nhật khác hoặc dùng khoanh vùng ảnh.',
    lookupLoading: 'Đang tìm nghĩa từ vựng...',
    lookupOffline: 'Đang hiển thị dữ liệu offline.',
    strokeUnit: 'nét',
    radicalLabel: 'Bộ',
    onLabel: 'On',
    kunLabel: 'Kun',
    meaningLabel: 'Nghĩa',
    levelLabel: 'Cấp',
    compoundsTitle: 'Từ ghép thường gặp',
    hvLabel: 'Hán-Việt',
    speak: 'Phát âm',
    practiceBtn: 'Luyện nét',
    saveThisWord: 'Lưu từ',
    saveWordLabel: 'Từ vựng (Kanji / Kana)',
    saveReadingLabel: 'Âm đọc (Kana)',
    saveMeaningLabel: 'Nghĩa',
    saveExampleLabel: 'Câu ví dụ (tùy chọn)',
    saveClozeLabel: 'Tự động bọc Cloze Anki {{c1::từ}} khi ví dụ có chứa từ này',
    saveSubmit: 'Lưu & Mở Kho Web',
    saveWordRequired: 'Vui lòng nhập từ vựng trước khi lưu.',
    saveDefaultFolder: 'Từ vựng từ Extension',
    saveWordPh: 'Ví dụ: 発見, 図書館...',
    saveReadingPh: 'Ví dụ: はっけん, としょかん...',
    saveMeaningPh: 'Ví dụ: phát hiện, khám phá...',
    saveExamplePh: 'Ví dụ: 新しい方法を発見した。',
    openWeb: 'Mở Web App',
    close: 'Đóng',
    expand: 'Mở rộng',
    collapse: 'Thu gọn',
    themeTitle: 'Đổi giao diện Sáng / Tối / Tự động',
    themeAuto: 'Tự động',
    themeLight: 'Sáng',
    themeDark: 'Tối',
    loadingSvg: 'Đang tải nét vẽ...',
    svgFallbackNote: 'Chưa tải được dữ liệu nét vẽ khi offline.',
    play: 'Phát',
    pause: 'Dừng',
    resume: 'Tiếp tục',
    replay: 'Vẽ lại',
    prevStroke: 'Nét trước',
    nextStroke: 'Nét sau',
    loop: 'Lặp',
    multicolor: 'Đa màu',
    numbers: 'Số nét',
    ghost: 'Nét mờ',
    strokeLabel: 'Nét',
    strokeGalleryTitle: 'Thứ tự từng nét',
    traceHint: 'Viết từng nét theo đúng thứ tự. Nét đúng tự bắt vào chữ mẫu.',
    traceBlindHint: 'Chế độ tự nhớ: viết theo trí nhớ hoặc bật lại nét mờ.',
    undo: 'Hoàn tác',
    hint: 'Gợi ý',
    clear: 'Xóa',
    retry: 'Viết lại',
    nextKanji: 'Chữ tiếp',
    completeTitle: 'Hoàn thành chữ',
    accuracyLabel: 'Độ chuẩn',
    attemptsLabel: 'Số lần thử',
    errTooShort: 'Nét quá ngắn, kéo dài hơn một chút.',
    errStartFar: 'Điểm bắt đầu lệch khá xa nét mẫu.',
    errDirection: 'Ngược hướng vẽ, thử kéo theo hướng ngược lại.',
    errOffPath: 'Nét lệch khỏi đường mẫu, bấm Gợi ý hoặc thử lại.',
    prevChar: 'Chữ trước',
    nextChar: 'Chữ sau',
    noSvgForPractice: 'Chưa có dữ liệu vector KanjiVG để chấm điểm chữ này.',
  };
}

function createRoundedIconBlob(size: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      reject(new Error('Canvas context unavailable'));
      return;
    }

    const r = Math.round(size * 0.24);
    ctx.fillStyle = '#0d9488';
    ctx.beginPath();
    ctx.moveTo(r, 0);
    ctx.lineTo(size - r, 0);
    ctx.quadraticCurveTo(size, 0, size, r);
    ctx.lineTo(size, size - r);
    ctx.quadraticCurveTo(size, size, size - r, size);
    ctx.lineTo(r, size);
    ctx.quadraticCurveTo(0, size, 0, size - r);
    ctx.lineTo(0, r);
    ctx.quadraticCurveTo(0, 0, r, 0);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.font = `700 ${Math.floor(size * 0.56)}px "Hiragino Sans", "Noto Sans JP", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('漢', size / 2, size / 2 + size * 0.04);

    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('Icon export failed'));
    }, 'image/png');
  });
}

export const ExtensionExporter: React.FC = () => {
  const { t } = useTranslation(['srs']);
  const { isEn, showHanViet, brandName } = useLocale();
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [exportDone, setExportDone] = useState<boolean>(false);

  const zipFolderName = isEn
    ? `KanjiFlow-ChromeExtension-v${EXTENSION_VERSION}`
    : `LuyenKanji-ChromeExtension-v${EXTENSION_VERSION}`;

  const resolveApiOrigin = (): string => {
    if (typeof window !== 'undefined' && /^https?:\/\//i.test(window.location.origin)) {
      return window.location.origin.replace(/\/+$/, '');
    }
    return 'https://luyenkanji.vercel.app';
  };

  const handleDownloadZip = async () => {
    setIsExporting(true);
    setExportDone(false);

    try {
      const zip = new JSZip();
      const apiBaseUrl = resolveApiOrigin();
      const webBaseUrl = isEn ? `${apiBaseUrl}/en` : apiBaseUrl;

      // 1. Localized manifest built from single source manifest.json
      const manifest = JSON.parse(manifestRaw);
      manifest.name = isEn
        ? `${brandName} - Kanji & Japanese Dictionary`
        : `${brandName} - Tra Cứu & Luyện Viết Chữ Hán`;
      manifest.short_name = brandName;
      manifest.version = EXTENSION_VERSION;
      manifest.description = isEn
        ? 'Side Drawer Japanese dictionary, animated KanjiVG stroke order & scored Tianzige writing pad, CSP-safe image OCR, and Anki Cloze saving.'
        : 'Side Drawer tra từ Nhật–Việt, hoạt ảnh nét & tập viết chấm điểm lưới 米, OCR ảnh thật an toàn CSP và lưu nhanh Cloze Anki.';
      if (manifest.commands?.['capture-screen-kanji']) {
        manifest.commands['capture-screen-kanji'].description = isEn
          ? 'Snip screen area to scan Japanese text (OCR)'
          : 'Khoanh vùng chụp ảnh màn hình để quét chữ Nhật (OCR)';
      }
      zip.file('manifest.json', JSON.stringify(manifest, null, 2));

      // 2. Complete bundled dictionary + localized runtime config
      const enMeaningsMap = isEn ? await preloadEnglishMeanings() : null;
      const bundledDict = Object.fromEntries(
        Object.entries(KANJI_DICTIONARY).map(([k, v]) => [
          k,
          {
            hanviet: showHanViet ? (v.hanViet || SINO_VIETNAMESE_MAP[k] || '') : '',
            onyomi: v.on || [],
            kunyomi: v.kun || [],
            jlpt: v.jlpt || 'N3',
            strokeCount: v.strokeCount || 0,
            meaning: isEn
              ? (enMeaningsMap?.[k]?.length
                  ? enMeaningsMap[k].join(', ')
                  : Array.isArray(v.meanings) ? v.meanings.join(', ') : (v.meanings || k))
              : (Array.isArray(v.meanings) ? v.meanings.join(', ') : (v.meanings || k)),
            radical: v.radical || '-',
            examples: v.examples || [],
          },
        ])
      );

      const runtimeConfig = {
        brandName,
        version: EXTENSION_VERSION,
        locale: isEn ? 'en' : 'vi',
        showHanViet,
        webBaseUrl,
        apiBaseUrl,
        strings: buildExtensionStrings(isEn, brandName),
        dict: bundledDict,
        sinoViet: showHanViet ? SINO_VIETNAMESE_MAP : {},
      };
      zip.file(
        'config.js',
        `/* Generated by ${brandName} v${EXTENSION_VERSION} */\nwindow.__LK_CONFIG__ = ${JSON.stringify(runtimeConfig)};\n`
      );

      // 3. Copy single-source extension files verbatim (zero duplication/drift)
      zip.file('styles.css', stylesRaw);
      zip.file('background.js', backgroundRaw);
      zip.file('stroke-engine.js', strokeEngineRaw);
      zip.file('content.js', contentRaw);
      zip.file('popup.html', popupHtmlRaw);
      zip.file('popup.js', popupJsRaw);

      // 4. Generate crisp rounded-square teal PNG icons
      const iconsFolder = zip.folder('icons');
      if (iconsFolder) {
        const [i16, i48, i128] = await Promise.all([
          createRoundedIconBlob(16),
          createRoundedIconBlob(48),
          createRoundedIconBlob(128),
        ]);
        iconsFolder.file('icon16.png', i16);
        iconsFolder.file('icon48.png', i48);
        iconsFolder.file('icon128.png', i128);
      }

      const content = await zip.generateAsync({ type: 'blob' });
      saveAs(content, `${zipFolderName}.zip`);
      setExportDone(true);
    } catch (err) {
      console.error('Error packaging Extension ZIP:', err);
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="bg-white dark:bg-[#131c2e] rounded-2xl p-6 sm:p-8 border border-slate-200 dark:border-slate-700/80 shadow-xs my-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-teal-700 dark:text-teal-400">
            <Chrome className="w-4 h-4" />
            <span>{t('srs:extensionCard.badge')}</span>
          </div>
          <h3 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">
            {t('srs:extensionCard.title', { brandName })}
          </h3>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 max-w-2xl leading-relaxed">
            <Trans
              ns="srs"
              i18nKey="extensionCard.description"
              components={{
                bold1: <strong className="text-slate-900 dark:text-slate-100" />,
                bold2: <strong className="text-slate-900 dark:text-slate-100" />,
                code: (
                  <code className="px-1 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-mono text-[12px]">
                    {isEn ? '{{c1::word}}' : '{{c1::từ}}'}
                  </code>
                ),
              }}
            />
          </p>
        </div>

        <button
          type="button"
          onClick={handleDownloadZip}
          disabled={isExporting}
          className="bg-teal-600 hover:bg-teal-700 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 font-semibold px-5 py-3 rounded-xl transition-colors flex items-center justify-center gap-2 cursor-pointer shrink-0 disabled:opacity-50 text-sm"
        >
          {isExporting ? (
            <>
              <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
              <span>{t('srs:extensionCard.zippingBtn')}</span>
            </>
          ) : exportDone ? (
            <>
              <CheckCircle2 className="w-4 h-4" />
              <span>{t('srs:extensionCard.downloadedBtn')}</span>
            </>
          ) : (
            <>
              <Download className="w-4 h-4" />
              <span>{t('srs:extensionCard.downloadBtn')}</span>
            </>
          )}
        </button>
      </div>

      <div className="mt-6 pt-5 border-t border-slate-100 dark:border-slate-800 grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-slate-600 dark:text-slate-300">
        <div>
          <div className="font-semibold text-slate-900 dark:text-slate-100 mb-1">
            {t('srs:extensionCard.step1Title')}
          </div>
          <div>
            <Trans
              ns="srs"
              i18nKey="extensionCard.step1Desc"
              components={{
                code: (
                  <code className="px-1 py-0.5 rounded bg-slate-100 dark:bg-slate-800 font-mono text-slate-900 dark:text-slate-100">
                    {zipFolderName}
                  </code>
                ),
              }}
            />
          </div>
        </div>
        <div>
          <div className="font-semibold text-slate-900 dark:text-slate-100 mb-1">
            {t('srs:extensionCard.step2Title')}
          </div>
          <div>
            <Trans
              ns="srs"
              i18nKey="extensionCard.step2Desc"
              components={{
                code: (
                  <code className="px-1 py-0.5 rounded bg-slate-100 dark:bg-slate-800 font-mono text-slate-900 dark:text-slate-100">
                    chrome://extensions
                  </code>
                ),
                bold: <strong className="text-slate-900 dark:text-slate-100" />,
              }}
            />
          </div>
        </div>
        <div>
          <div className="font-semibold text-slate-900 dark:text-slate-100 mb-1">
            {t('srs:extensionCard.step3Title')}
          </div>
          <div>
            <Trans
              ns="srs"
              i18nKey="extensionCard.step3Desc"
              components={{ bold: <strong className="text-slate-900 dark:text-slate-100" /> }}
            />
          </div>
        </div>
      </div>
    </div>
  );
};