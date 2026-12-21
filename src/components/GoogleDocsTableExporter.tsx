import React, { useEffect, useState } from 'react';
import { Copy, Check, Download, X, Table, CheckSquare, Square } from 'lucide-react';
import { Trans, useTranslation } from 'react-i18next';
import { useLocale } from '../context/LocaleContext';
import { KanjiItem } from '../types/kanji';
import { convertSvgToPngBlob, getPrimaryHiragana, katakanaToHiragana } from '../utils/kanji';
import { KanjiSvgView } from './KanjiSvgView';

interface GoogleDocsTableExporterProps {
  kanjiList: KanjiItem[];
  isOpen: boolean;
  onClose: () => void;
  showToast?: (text: string, type?: 'success' | 'error' | 'info') => void;
}

export const GoogleDocsTableExporter: React.FC<GoogleDocsTableExporterProps> = ({
  kanjiList,
  isOpen,
  onClose,
  showToast,
}) => {
  const { t } = useTranslation(['srs', 'common']);
  const { showHanViet } = useLocale();
  const [isCopying, setIsCopying] = useState<boolean>(false);
  const [isDownloading, setIsDownloading] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<{
    text: string;
    type: 'success' | 'error' | 'info';
  } | null>(null);

  // Column selection states
  const [includeStt, setIncludeStt] = useState<boolean>(false);
  const [includeKanji, setIncludeKanji] = useState<boolean>(true);
  const [includeReadings, setIncludeReadings] = useState<boolean>(false);
  const [includeImage, setIncludeImage] = useState<boolean>(true);

  useEffect(() => {
    if (!isOpen) {
      setFeedback(null);
      setCopied(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const kanjiColLabel = showHanViet
    ? t('srs:docsExporter.colKanjiHv')
    : t('srs:docsExporter.colKanjiOnly');

  const notify = (text: string, type: 'success' | 'error' | 'info' = 'info') => {
    setFeedback({ text, type });
    showToast?.(text, type);
  };

  const blobToDataUrl = (blob: Blob): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  };

  const copyHtmlViaSelectionFallback = (html: string): boolean => {
    try {
      const container = document.createElement('div');
      container.setAttribute('contenteditable', 'true');
      container.style.position = 'fixed';
      container.style.left = '-99999px';
      container.style.top = '0';
      container.style.opacity = '0';
      container.innerHTML = html;
      document.body.appendChild(container);

      const selection = window.getSelection();
      const range = document.createRange();
      range.selectNodeContents(container);
      selection?.removeAllRanges();
      selection?.addRange(range);

      const ok = document.execCommand('copy');
      selection?.removeAllRanges();
      document.body.removeChild(container);
      return ok;
    } catch {
      return false;
    }
  };

  const generateTableHtmlAndImages = async (): Promise<{ html: string; text: string }> => {
    const resolvedImages: string[] = new Array(kanjiList.length).fill('');
    if (includeImage) {
      const concurrency = 4;
      for (let start = 0; start < kanjiList.length; start += concurrency) {
        const chunk = kanjiList.slice(start, start + concurrency);
        await Promise.all(
          chunk.map(async (item, offset) => {
            const idx = start + offset;
            try {
              const pngBlob = await convertSvgToPngBlob(item.svgUrl, false);
              resolvedImages[idx] = await blobToDataUrl(pngBlob);
            } catch (e) {
              console.warn(`Cannot convert SVG to PNG for ${item.kanji}:`, e);
              try {
                resolvedImages[idx] = new URL(item.svgUrl, window.location.origin).href;
              } catch {
                resolvedImages[idx] = item.svgUrl;
              }
            }
          })
        );
      }
    }

    let htmlRows = '';
    let plainTextLines = '';

    for (let i = 0; i < kanjiList.length; i++) {
      const item = kanjiList[i];
      const hiragana = getPrimaryHiragana(item.detail);
      const onReadings = item.detail?.on || [];
      const kunReadings = item.detail?.kun || [];
      const meanings = item.detail?.meanings || [];
      const hanViet = showHanViet ? item.detail?.hanViet || '' : '';
      const jlpt = item.detail?.jlpt;
      const strokeCount = item.detail?.strokeCount;
      const imgSrc = resolvedImages[i] || item.svgUrl;

      const onStr = onReadings.join(', ');
      const kunStr = kunReadings.join(', ');
      const meaningStr = meanings.join('; ');

      plainTextLines += hanViet
        ? `[${i + 1}] ${item.kanji} (${hanViet}) - ${meaningStr}\n`
        : `[${i + 1}] ${item.kanji} - ${meaningStr}\n`;

      let rowCells = '';

      if (includeStt) {
        rowCells += `
          <td style="padding: 12px; text-align: center; font-weight: bold; color: #475569; width: 40px; vertical-align: middle; border-right: 1px solid #cbd5e1;">
            ${i + 1}
          </td>
        `;
      }

      if (includeKanji) {
        rowCells += `
          <td style="padding: 12px; text-align: center; vertical-align: middle; width: 120px; border-right: 1px solid #cbd5e1;">
            <div style="font-size: 32px; font-weight: 900; line-height: 1; color: #0f172a; font-family: 'Hiragino Sans', 'Meiryo', sans-serif;">
              ${item.kanji}
            </div>
            ${hiragana ? `<div style="font-size: 11px; color: #64748b; margin-top: 2px;">${hiragana}</div>` : ''}
            ${hanViet ? `<div style="font-size: 12px; font-weight: bold; color: #0f172a; margin-top: 4px; text-transform: uppercase;">${hanViet}</div>` : ''}
            <div style="margin-top: 4px; font-size: 10px; color: #64748b;">
              ${jlpt ? `<span style="border: 1px solid #cbd5e1; padding: 1px 4px; border-radius: 3px; margin-right: 3px;">${jlpt}</span>` : ''}
              ${strokeCount ? `<span>${t('common:strokeCount', { count: strokeCount })}</span>` : ''}
            </div>
          </td>
        `;
      }

      if (includeReadings) {
        rowCells += `
          <td style="padding: 12px; vertical-align: middle; font-size: 12px; color: #1e293b; width: 220px; border-right: 1px solid #cbd5e1;">
            ${onStr ? `<div><strong>On:</strong> ${onStr}</div>` : ''}
            ${kunStr ? `<div style="margin-top: 2px;"><strong>Kun:</strong> ${kunStr}</div>` : ''}
            ${meaningStr ? `<div style="margin-top: 4px; color: #0f172a; font-weight: 500;"><strong>${t('srs:docsExporter.meaningPrefix')}</strong> ${meaningStr}</div>` : ''}
          </td>
        `;
      }

      if (includeImage) {
        rowCells += `
          <td style="padding: 12px; text-align: center; vertical-align: middle; background-color: #ffffff;">
            <div style="display: inline-block; padding: 4px; border: 1px solid #e2e8f0; border-radius: 6px; background: #ffffff;">
              <img src="${imgSrc}" width="96" height="96" alt="${item.kanji}" style="width: 96px; height: 96px; object-fit: contain; display: block;" />
            </div>
          </td>
        `;
      }

      htmlRows += `
        <tr style="border-bottom: 1px solid #cbd5e1; page-break-inside: avoid;">
          ${rowCells}
        </tr>
      `;
    }

    let headerCells = '';
    if (includeStt) headerCells += `<th style="padding: 10px; border-right: 1px solid #94a3b8; width: 40px;">${t('srs:docsExporter.colNo')}</th>`;
    if (includeKanji) headerCells += `<th style="padding: 10px; border-right: 1px solid #94a3b8; width: 120px;">${kanjiColLabel}</th>`;
    if (includeReadings) headerCells += `<th style="padding: 10px; border-right: 1px solid #94a3b8; width: 220px;">${t('srs:docsExporter.colReadingsMeaning')}</th>`;
    if (includeImage) headerCells += `<th style="padding: 10px;">${t('srs:docsExporter.colStrokeImage')}</th>`;

    const html = `
      <table border="1" cellpadding="0" cellspacing="0" style="border-collapse: collapse; border: 1px solid #94a3b8; width: 100%; font-family: Arial, sans-serif; font-size: 13px; color: #0f172a;">
        <thead>
          <tr style="background-color: #f1f5f9; color: #1e293b; font-weight: bold; text-align: center;">
            ${headerCells}
          </tr>
        </thead>
        <tbody>
          ${htmlRows}
        </tbody>
      </table>
    `;

    return { html, text: plainTextLines };
  };

  const handleCopyTableToClipboard = async () => {
    if (kanjiList.length === 0) {
      notify(t('srs:docsExporter.emptyListError'), 'error');
      return;
    }
    if (!includeStt && !includeKanji && !includeReadings && !includeImage) {
      notify(t('srs:docsExporter.noColCopyError'), 'error');
      return;
    }

    setIsCopying(true);
    setFeedback(null);
    try {
      notify(t('srs:docsExporter.buildingCopy'), 'info');
      const { html, text } = await generateTableHtmlAndImages();

      let copySucceeded = false;
      if (navigator.clipboard && typeof ClipboardItem !== 'undefined') {
        try {
          const clipboardItem = new ClipboardItem({
            'text/html': new Blob([html], { type: 'text/html' }),
            'text/plain': new Blob([text], { type: 'text/plain' }),
          });
          await navigator.clipboard.write([clipboardItem]);
          copySucceeded = true;
        } catch (clipErr) {
          console.warn('ClipboardItem write failed, trying selection copy fallback:', clipErr);
        }
      }

      if (!copySucceeded) {
        copySucceeded = copyHtmlViaSelectionFallback(html);
      }

      if (copySucceeded) {
        setCopied(true);
        notify(t('srs:docsExporter.copySuccess'), 'success');
        setTimeout(() => setCopied(false), 3000);
      } else {
        notify(t('srs:docsExporter.copyBlocked'), 'error');
      }
    } catch (e) {
      console.error('Copy table error:', e);
      notify(t('srs:docsExporter.copyError'), 'error');
    } finally {
      setIsCopying(false);
    }
  };

  const handleDownloadHtmlFile = async () => {
    if (kanjiList.length === 0) {
      notify(t('srs:docsExporter.emptyListError'), 'error');
      return;
    }
    if (!includeStt && !includeKanji && !includeReadings && !includeImage) {
      notify(t('srs:docsExporter.noColError'), 'error');
      return;
    }
    setIsDownloading(true);
    setFeedback(null);
    try {
      notify(t('srs:docsExporter.buildingHtml'), 'info');
      const { html } = await generateTableHtmlAndImages();

      const fullDoc = `<!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>${t('srs:docsExporter.htmlTitle')}</title>
        <style>
          body { font-family: Arial, sans-serif; padding: 20px; color: #1e293b; }
          h1 { font-size: 20px; margin-bottom: 8px; }
          p { color: #64748b; font-size: 13px; margin-bottom: 20px; }
        </style>
      </head>
      <body>
        <h1>${t('srs:docsExporter.htmlHeading')}</h1>
        <p>${t('srs:docsExporter.htmlSubheading')}</p>
        ${html}
      </body>
      </html>`;

      const blob = new Blob([fullDoc], { type: 'text/html;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `kanji_table_export_${Date.now()}.html`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.setTimeout(() => URL.revokeObjectURL(url), 1500);

      notify(t('srs:docsExporter.htmlSuccess'), 'success');
    } catch (e) {
      console.error('Download HTML file error:', e);
      notify(t('srs:docsExporter.htmlError'), 'error');
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-fadeIn">
      <div className="bg-white dark:bg-[#131c2e] rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden border border-slate-200 dark:border-slate-700/80">
        {/* Modal Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-emerald-600 to-teal-700 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-white/10 rounded-lg backdrop-blur-xs">
              <Table className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-lg font-bold">{t('srs:docsExporter.modalTitle')}</h2>
              <p className="text-xs text-emerald-100">
                {t('srs:docsExporter.modalSubtitle')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('common:close')}
            className="p-2 text-white/80 hover:text-white hover:bg-white/10 rounded-xl transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Column Selection Toggles */}
        <div className="px-6 py-3.5 bg-slate-100/80 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700/80 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
            <span>{t('srs:docsExporter.chooseCols')}</span>
          </div>
          <div className="flex flex-wrap items-center gap-2 sm:gap-4">
            <button
              type="button"
              onClick={() => setIncludeStt(!includeStt)}
              className="inline-flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white cursor-pointer select-none"
            >
              {includeStt ? <CheckSquare className="w-4 h-4 text-teal-700 dark:text-teal-400" /> : <Square className="w-4 h-4 text-slate-400" />}
              <span>{t('srs:docsExporter.colNo')}</span>
            </button>
            <button
              type="button"
              onClick={() => setIncludeKanji(!includeKanji)}
              className="inline-flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white cursor-pointer select-none"
            >
              {includeKanji ? <CheckSquare className="w-4 h-4 text-teal-700 dark:text-teal-400" /> : <Square className="w-4 h-4 text-slate-400" />}
              <span>{kanjiColLabel}</span>
            </button>
            <button
              type="button"
              onClick={() => setIncludeReadings(!includeReadings)}
              className="inline-flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white cursor-pointer select-none"
            >
              {includeReadings ? <CheckSquare className="w-4 h-4 text-teal-700 dark:text-teal-400" /> : <Square className="w-4 h-4 text-slate-400" />}
              <span>{t('srs:docsExporter.colReadingsMeaning')}</span>
            </button>
            <button
              type="button"
              onClick={() => setIncludeImage(!includeImage)}
              className="inline-flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white cursor-pointer select-none"
            >
              {includeImage ? <CheckSquare className="w-4 h-4 text-teal-700 dark:text-teal-400" /> : <Square className="w-4 h-4 text-slate-400" />}
              <span>{t('srs:docsExporter.colStrokeImage')}</span>
            </button>
          </div>
        </div>

        {/* Toolbar & Action summary */}
        <div className="px-6 py-3 bg-white dark:bg-[#131c2e] border-b border-slate-200 dark:border-slate-700/80 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-slate-600 dark:text-slate-300">
              <Trans
                ns="srs"
                i18nKey="docsExporter.totalKanji"
                values={{ count: kanjiList.length }}
                components={{ bold: <strong className="text-slate-900 dark:text-slate-100 font-bold" /> }}
              />
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleDownloadHtmlFile}
                disabled={isDownloading || isCopying || kanjiList.length === 0}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white dark:bg-[#131c2e] border border-slate-300 dark:border-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold rounded-xl transition-all shadow-xs disabled:opacity-50 cursor-pointer"
              >
                {isDownloading ? (
                  <>
                    <div className="w-3.5 h-3.5 border-2 border-slate-300 dark:border-slate-600 border-t-slate-600 rounded-full animate-spin" />
                    <span>{t('srs:docsExporter.creatingFile')}</span>
                  </>
                ) : (
                  <>
                    <Download className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                    <span>{t('srs:docsExporter.downloadHtmlBtn')}</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={handleCopyTableToClipboard}
                disabled={isCopying || isDownloading || kanjiList.length === 0}
                className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl transition-all shadow-md hover:shadow-lg disabled:opacity-50 cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="w-4 h-4 text-white" />
                    <span>{t('srs:docsExporter.copiedSuccessBtn')}</span>
                  </>
                ) : isCopying ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    <span>{t('srs:docsExporter.processingBtn')}</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" />
                    <span>{t('srs:docsExporter.copyClipboardBtn')}</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {feedback && (
            <div
              className={`px-3 py-2 rounded-xl text-xs font-medium border ${
                feedback.type === 'success'
                  ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800/70 text-emerald-800 dark:text-emerald-300'
                  : feedback.type === 'error'
                  ? 'bg-rose-50 dark:bg-rose-950/45 border-rose-200 dark:border-rose-800/70 text-rose-800 dark:text-rose-300'
                  : 'bg-sky-50 dark:bg-sky-950/45 border-sky-200 dark:border-sky-800/70 text-sky-800 dark:text-sky-300'
              }`}
            >
              {feedback.text}
            </div>
          )}
        </div>

        {/* Scrollable Preview Table */}
        <div className="flex-1 overflow-y-auto p-6 bg-slate-100/60 dark:bg-slate-800">
          <div className="bg-white dark:bg-[#131c2e] rounded-xl shadow-xs border border-slate-200 dark:border-slate-700/80 overflow-hidden">
            <table className="w-full border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200 font-bold border-b border-slate-200 dark:border-slate-700/80 text-center">
                  {includeStt && <th className="p-3 border-r border-slate-200 dark:border-slate-700/80 w-12">{t('srs:docsExporter.colNo')}</th>}
                  {includeKanji && <th className="p-3 border-r border-slate-200 dark:border-slate-700/80 w-28">{kanjiColLabel}</th>}
                  {includeReadings && <th className="p-3 border-r border-slate-200 dark:border-slate-700/80 text-left">{t('srs:docsExporter.colReadingsMeaning')}</th>}
                  {includeImage && <th className="p-3 w-36">{t('srs:docsExporter.colStrokeImage')}</th>}
                </tr>
              </thead>
              <tbody>
                {kanjiList.map((item, index) => {
                  const hiragana = getPrimaryHiragana(item.detail);
                  const onReadings = item.detail?.on || [];
                  const kunReadings = item.detail?.kun || [];
                  const meanings = item.detail?.meanings || [];
                  const hanViet = showHanViet ? item.detail?.hanViet || '' : '';
                  const jlpt = item.detail?.jlpt;

                  return (
                    <tr key={item.hex || index} className="border-b border-slate-200 dark:border-slate-700/80 hover:bg-slate-50/80 dark:hover:bg-slate-800/70 transition-colors">
                      {includeStt && (
                        <td className="p-3 border-r border-slate-200 dark:border-slate-700/80 text-center font-bold text-slate-500 dark:text-slate-400 align-middle">
                          {index + 1}
                        </td>
                      )}
                      {includeKanji && (
                        <td className="p-3 border-r border-slate-200 dark:border-slate-700/80 text-center align-middle">
                          <div className="font-kanji text-3xl font-black text-slate-900 dark:text-slate-100 leading-none">
                            {item.kanji}
                          </div>
                          {hiragana && <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">{hiragana}</div>}
                          {hanViet && (
                            <div className="text-[11px] font-extrabold text-slate-800 dark:text-slate-100 mt-1 uppercase">
                              {hanViet}
                            </div>
                          )}
                          {jlpt && (
                            <span className="inline-block mt-1 px-1.5 py-0.5 text-[9px] font-bold border border-slate-300 dark:border-slate-600 rounded text-slate-600 dark:text-slate-300">
                              {jlpt}
                            </span>
                          )}
                        </td>
                      )}
                      {includeReadings && (
                        <td className="p-3 border-r border-slate-200 dark:border-slate-700/80 align-middle text-slate-700 dark:text-slate-200">
                          <div className="space-y-1">
                            {onReadings.length > 0 && (
                              <div>
                                <strong className="text-slate-900 dark:text-slate-100">On: </strong>
                                {onReadings.map((r, i) => (
                                  <span key={i} className="mr-1">
                                    {r} <span className="text-slate-500 dark:text-slate-400 text-[10px]">({katakanaToHiragana(r)})</span>
                                  </span>
                                ))}
                              </div>
                            )}
                            {kunReadings.length > 0 && (
                              <div>
                                <strong className="text-slate-900 dark:text-slate-100">Kun: </strong>
                                <span className="font-kanji">{kunReadings.join(', ')}</span>
                              </div>
                            )}
                            {meanings.length > 0 && (
                              <div className="font-medium text-slate-900 dark:text-slate-100 mt-1">
                                <strong>{t('srs:docsExporter.meaningPrefix')} </strong> {meanings.join('; ')}
                              </div>
                            )}
                          </div>
                        </td>
                      )}
                      {includeImage && (
                        <td className="p-3 text-center align-middle bg-white dark:bg-[#131c2e]">
                          <div className="w-20 h-20 mx-auto border border-slate-200 dark:border-slate-700/80 rounded-lg p-1 flex items-center justify-center bg-white dark:bg-[#131c2e] shadow-xs">
                            <KanjiSvgView
                              svgUrl={item.svgUrl}
                              kanji={item.kanji}
                              className="w-full h-full object-contain"
                            />
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-3 bg-slate-50 dark:bg-slate-900 border-t border-slate-200 dark:border-slate-700/80 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
          <span>
            <Trans
              ns="srs"
              i18nKey="docsExporter.tipPaste"
              components={{
                kbd: (
                  <kbd className="px-1.5 py-0.5 bg-white dark:bg-[#131c2e] border border-slate-300 dark:border-slate-600 rounded text-[11px] font-mono text-slate-700 dark:text-slate-200">
                    Ctrl + V
                  </kbd>
                ),
              }}
            />
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 text-slate-800 dark:text-slate-100 font-semibold rounded-xl transition-colors cursor-pointer"
          >
            {t('common:close')}
          </button>
        </div>
      </div>
    </div>
  );
};

