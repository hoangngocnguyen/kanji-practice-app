import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation, Trans } from 'react-i18next';
import {
  Check,
  CheckSquare,
  Copy,
  Download,
  FileSpreadsheet,
  FileText,
  Grid,
  Printer,
  Square,
  Table,
  X,
} from 'lucide-react';
import { FolderKanjiItem } from '../types/deck';
import { KANJI_DICTIONARY, SINO_VIETNAMESE_MAP } from '../data/kanjiDictionary';
import { cleanMeaningsList, cleanReadingsList } from '../utils/kanjiApi';
import { convertSvgToPngBlob, katakanaToHiragana } from '../utils/kanji';
import { useLocale } from '../context/LocaleContext';
import { KanjiSvgView } from './KanjiSvgView';
import { KanjiGridOverlay } from './KanjiGridOverlay';

interface DeckTableExporterModalProps {
  isOpen: boolean;
  onClose: () => void;
  folderName: string;
  folderPathLabel?: string;
  items: FolderKanjiItem[];
  isSelectionScoped?: boolean;
}

interface StrokeCharEntry {
  char: string;
  hex: string;
  svgUrl: string;
  hanViet: string;
}

interface ExportCompoundRow {
  id: string;
  word: string;
  reading: string;
  hanViet: string;
  meaning: string;
}

interface DeckExportGroup {
  id: string;
  kanji: string;
  hanViet: string;
  onReadings: string[];
  kunReadings: string[];
  meanings: string[];
  strokeCount?: number;
  compounds: ExportCompoundRow[];
  strokeChars: StrokeCharEntry[];
}

const PREVIEW_INITIAL_LIMIT = 30;

function escapeHtml(raw: string): string {
  return String(raw ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeCsvCell(raw: string): string {
  const s = String(raw ?? '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  if (/[",\n]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

function sanitizeFilename(name: string): string {
  const base = (name || 'bang-kanji')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  return base || 'bang-kanji';
}

function extractHanChars(text: string): string[] {
  if (!text) return [];
  return text.match(/\p{Script=Han}/gu) || [];
}

function buildCharInfo(
  char: string,
  deckHanVietMap: Map<string, string>
): StrokeCharEntry {
  const codePoint = char.codePointAt(0) ?? char.charCodeAt(0);
  const hex = codePoint.toString(16).toLowerCase().padStart(5, '0');
  const hanViet =
    deckHanVietMap.get(char) ||
    SINO_VIETNAMESE_MAP[char] ||
    KANJI_DICTIONARY[char]?.hanViet ||
    '';
  return {
    char,
    hex,
    svgUrl: `https://cdn.jsdelivr.net/gh/kanjivg/kanjivg/kanji/${hex}.svg`,
    hanViet,
  };
}

export const DeckTableExporterModal: React.FC<DeckTableExporterModalProps> = ({
  isOpen,
  onClose,
  folderName,
  folderPathLabel,
  items,
  isSelectionScoped = false,
}) => {
  const { t } = useTranslation(['srs', 'common']);
  const { isEn, showHanViet } = useLocale();
  // Column & content selection toggles
  const [includeStt, setIncludeStt] = useState<boolean>(false);
  const [includeKanji, setIncludeKanji] = useState<boolean>(true);
  const [includeHanViet, setIncludeHanViet] = useState<boolean>(true);
  const [includeOnKun, setIncludeOnKun] = useState<boolean>(true);
  const [includeCompounds, setIncludeCompounds] = useState<boolean>(true);
  const [includeCompoundMeanings, setIncludeCompoundMeanings] = useState<boolean>(true);
  const [includeStrokeRow, setIncludeStrokeRow] = useState<boolean>(true);
  const [includeStrokeGrid, setIncludeStrokeGrid] = useState<boolean>(false);

  const [showAllPreview, setShowAllPreview] = useState<boolean>(false);
  const [busyAction, setBusyAction] = useState<'copy' | 'excel' | 'html' | 'print' | null>(null);
  const [imageProgress, setImageProgress] = useState<{ done: number; total: number } | null>(null);
  const [copied, setCopied] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<{
    text: string;
    type: 'success' | 'error' | 'info';
  } | null>(null);

  // Cache rendered PNG Data URLs across Copy / Excel / Print / HTML in the same modal lifecycle
  const pngCacheRef = useRef<Map<string, string>>(new Map());
  const printIframeRef = useRef<HTMLIFrameElement | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setFeedback(null);
      setCopied(false);
      setBusyAction(null);
      setImageProgress(null);
      setShowAllPreview(false);
    }
  }, [isOpen]);

  useEffect(() => {
    return () => {
      if (printIframeRef.current && document.body.contains(printIframeRef.current)) {
        document.body.removeChild(printIframeRef.current);
        printIframeRef.current = null;
      }
    };
  }, []);

  const exportGroups = useMemo<DeckExportGroup[]>(() => {
    const deckHanVietMap = new Map<string, string>();
    for (const it of items) {
      if (it.kanji && it.hanViet) {
        deckHanVietMap.set(it.kanji, it.hanViet.trim().toUpperCase());
      }
    }

    return items.map((item) => {
      const onReadings = cleanReadingsList(item.onReadings || []);
      const kunReadings = cleanReadingsList(item.kunReadings || []);
      const meanings = cleanMeaningsList(item.meanings || []);
      const compounds: ExportCompoundRow[] = (item.compoundWords || []).map((cw) => ({
        id: cw.id,
        word: cw.word,
        reading: cw.reading || '',
        hanViet: cw.hanViet || '',
        meaning: cw.meaning || '',
      }));

      // Extract unique Kanji appearing in root Kanji + all compound words of this group
      const seenChars = new Set<string>();
      const strokeChars: StrokeCharEntry[] = [];
      const pushChar = (ch: string) => {
        if (!ch || seenChars.has(ch)) return;
        seenChars.add(ch);
        strokeChars.push(buildCharInfo(ch, deckHanVietMap));
      };

      extractHanChars(item.kanji).forEach(pushChar);
      if (strokeChars.length === 0 && item.kanji) {
        pushChar(item.kanji);
      }
      for (const cw of compounds) {
        extractHanChars(cw.word).forEach(pushChar);
      }

      return {
        id: item.id,
        kanji: item.kanji,
        hanViet: (item.hanViet || '').trim().toUpperCase(),
        onReadings,
        kunReadings,
        meanings,
        strokeCount: item.strokeCount,
        compounds,
        strokeChars,
      };
    });
  }, [items]);

  const uniqueStrokeEntries = useMemo<StrokeCharEntry[]>(() => {
    const map = new Map<string, StrokeCharEntry>();
    for (const group of exportGroups) {
      for (const sc of group.strokeChars) {
        if (!map.has(sc.char)) {
          map.set(sc.char, sc);
        }
      }
    }
    return Array.from(map.values());
  }, [exportGroups]);

  const totalCompoundCount = useMemo(
    () => exportGroups.reduce((sum, g) => sum + g.compounds.length, 0),
    [exportGroups]
  );

  if (!isOpen) return null;

  const effectiveIncludeHanViet = showHanViet && includeHanViet;

  const hasMainColumns =
    includeStt ||
    includeKanji ||
    effectiveIncludeHanViet ||
    includeOnKun ||
    includeCompounds ||
    includeCompoundMeanings;
  const hasAnySelection = hasMainColumns || includeStrokeRow;
  const showCompoundColumns = includeCompounds || includeCompoundMeanings;
  const mainColCount =
    (includeStt ? 1 : 0) +
    (includeKanji ? 1 : 0) +
    (effectiveIncludeHanViet ? 1 : 0) +
    (includeOnKun ? 1 : 0) +
    (includeCompounds ? 1 : 0) +
    (includeCompoundMeanings ? 1 : 0);
  const tableColSpan = Math.max(1, mainColCount);

  const previewGroups = showAllPreview
    ? exportGroups
    : exportGroups.slice(0, PREVIEW_INITIAL_LIMIT);

  const blobToDataUrl = (blob: Blob): Promise<string> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });

  const resolveUniqueStrokeImages = async (): Promise<Map<string, string>> => {
    const resultMap = new Map<string, string>();
    if (!includeStrokeRow || uniqueStrokeEntries.length === 0) {
      return resultMap;
    }

    const gridFlag = includeStrokeGrid ? 'grid' : 'plain';
    const missingEntries: StrokeCharEntry[] = [];

    for (const entry of uniqueStrokeEntries) {
      const cacheKey = `${entry.char}:${gridFlag}`;
      const cached = pngCacheRef.current.get(cacheKey);
      if (cached) {
        resultMap.set(entry.char, cached);
      } else {
        missingEntries.push(entry);
      }
    }

    if (missingEntries.length === 0) {
      return resultMap;
    }

    let completed = 0;
    const total = missingEntries.length;
    setImageProgress({ done: 0, total });

    const concurrency = 4;
    for (let start = 0; start < total; start += concurrency) {
      const batch = missingEntries.slice(start, start + concurrency);
      await Promise.all(
        batch.map(async (entry) => {
          const cacheKey = `${entry.char}:${gridFlag}`;
          let resolved = entry.svgUrl;
          try {
            const pngBlob = await convertSvgToPngBlob(entry.svgUrl, includeStrokeGrid);
            resolved = await blobToDataUrl(pngBlob);
            pngCacheRef.current.set(cacheKey, resolved);
          } catch {
            resolved = entry.svgUrl;
          }
          resultMap.set(entry.char, resolved);
          completed += 1;
          setImageProgress({ done: completed, total });
        })
      );
    }

    return resultMap;
  };

  const buildTableHtmlAndText = async (): Promise<{ html: string; text: string }> => {
    const imgMap = await resolveUniqueStrokeImages();

    const headerCells: string[] = [];
    if (hasMainColumns) {
      if (includeStt) {
        headerCells.push(
          `<th style="padding: 9px 8px; border: 1px solid #94a3b8; background-color: #f1f5f9; color: #0f172a; font-weight: bold; text-align: center; width: 42px;">${escapeHtml(
            t('srs:tableExporter.colStt')
          )}</th>`
        );
      }
      if (includeKanji) {
        headerCells.push(
          `<th style="padding: 9px 10px; border: 1px solid #94a3b8; background-color: #f1f5f9; color: #0f172a; font-weight: bold; text-align: center; width: 88px;">${escapeHtml(
            t('srs:tableExporter.colKanji')
          )}</th>`
        );
      }
      if (effectiveIncludeHanViet) {
        headerCells.push(
          `<th style="padding: 9px 10px; border: 1px solid #94a3b8; background-color: #f1f5f9; color: #0f172a; font-weight: bold; text-align: center; width: 120px;">${escapeHtml(
            t('srs:tableExporter.colHanViet')
          )}</th>`
        );
      }
      if (includeOnKun) {
        headerCells.push(
          `<th style="padding: 9px 10px; border: 1px solid #94a3b8; background-color: #f1f5f9; color: #0f172a; font-weight: bold; text-align: left; width: 210px;">${escapeHtml(
            t('srs:tableExporter.headerOnKunMeaning')
          )}</th>`
        );
      }
      if (includeCompounds) {
        headerCells.push(
          `<th style="padding: 9px 10px; border: 1px solid #94a3b8; background-color: #f1f5f9; color: #0f172a; font-weight: bold; text-align: left; width: 190px;">${escapeHtml(
            t('srs:tableExporter.colCompounds')
          )}</th>`
        );
      }
      if (includeCompoundMeanings) {
        headerCells.push(
          `<th style="padding: 9px 10px; border: 1px solid #94a3b8; background-color: #f1f5f9; color: #0f172a; font-weight: bold; text-align: left;">${escapeHtml(
            t('srs:tableExporter.colCompoundMeanings')
          )}</th>`
        );
      }
    } else {
      headerCells.push(
        `<th style="padding: 9px 10px; border: 1px solid #94a3b8; background-color: #f1f5f9; color: #0f172a; font-weight: bold; text-align: left;">${escapeHtml(
          t('srs:tableExporter.headerStrokeOnly')
        )}</th>`
      );
    }

    const tbodyBlocks: string[] = [];
    const textLines: string[] = [];

    exportGroups.forEach((group, groupIdx) => {
      const rowSpan = showCompoundColumns ? Math.max(1, group.compounds.length) : 1;
      const onText = group.onReadings
        .map((r) => {
          const hira = katakanaToHiragana(r);
          return hira && hira !== r ? `${r} (${hira})` : r;
        })
        .join(', ');
      const kunText = group.kunReadings.join(', ');
      const meaningText = group.meanings.join(', ');

      const compoundText = group.compounds
        .map(
          (cw) =>
            `  - ${cw.word}${cw.reading ? ` (${cw.reading})` : ''}: ${cw.meaning}`
        )
        .join('\n');
      const hvSegment = showHanViet ? ` (${group.hanViet || '—'})` : '';
      textLines.push(
        `[${groupIdx + 1}] ${group.kanji}${hvSegment}${
          onText ? ` | On: ${onText}` : ''
        }${kunText ? ` | Kun: ${kunText}` : ''}${
          meaningText ? ` | ${t('srs:tableExporter.textLineMeaning')}: ${meaningText}` : ''
        }\n${compoundText ? `${compoundText}\n` : ''}${
          includeStrokeRow
            ? `  ${t('srs:tableExporter.textLineStrokes')}: ${group.strokeChars
                .map((sc) => (showHanViet && sc.hanViet ? `${sc.char} (${sc.hanViet})` : sc.char))
                .join(', ')}\n`
            : ''
        }`
      );

      const groupRowsHtml: string[] = [];

      if (hasMainColumns) {
        const buildLeftCells = () => {
          const cells: string[] = [];
          if (includeStt) {
            cells.push(
              `<td rowspan="${rowSpan}" style="padding: 10px 8px; border: 1px solid #cbd5e1; text-align: center; vertical-align: middle; font-weight: bold; color: #475569; background-color: #ffffff;">${
                groupIdx + 1
              }</td>`
            );
          }
          if (includeKanji) {
            cells.push(
              `<td rowspan="${rowSpan}" style="padding: 10px 8px; border: 1px solid #cbd5e1; text-align: center; vertical-align: middle; background-color: #ffffff;">
                <div style="font-size: 28px; font-weight: 900; line-height: 1.1; color: #0f172a; font-family: 'Hiragino Sans', 'Meiryo', sans-serif;">${escapeHtml(
                  group.kanji
                )}</div>
                ${
                  group.strokeCount
                    ? `<div style="font-size: 10px; color: #64748b; margin-top: 4px;">${escapeHtml(
                        t('srs:tableExporter.strokeUnit', { count: group.strokeCount })
                      )}</div>`
                    : ''
                }
              </td>`
            );
          }
          if (effectiveIncludeHanViet) {
            cells.push(
              `<td rowspan="${rowSpan}" style="padding: 10px 8px; border: 1px solid #cbd5e1; text-align: center; vertical-align: middle; font-weight: bold; font-size: 12px; color: #0f766e; background-color: #ffffff;">${escapeHtml(
                group.hanViet || '—'
              )}</td>`
            );
          }
          if (includeOnKun) {
            cells.push(
              `<td rowspan="${rowSpan}" style="padding: 10px; border: 1px solid #cbd5e1; text-align: left; vertical-align: top; font-size: 12px; line-height: 1.45; color: #1e293b; background-color: #ffffff;">
                ${
                  onText
                    ? `<div><strong style="color: #0f172a;">On:</strong> ${escapeHtml(onText)}</div>`
                    : ''
                }
                ${
                  kunText
                    ? `<div style="margin-top: 2px;"><strong style="color: #0f172a;">Kun:</strong> ${escapeHtml(
                        kunText
                      )}</div>`
                    : ''
                }
                ${
                  meaningText
                    ? `<div style="margin-top: 4px; color: #475569;"><strong style="color: #0f172a;">${escapeHtml(
                        t('srs:tableExporter.meaningPrefix')
                      )}</strong> ${escapeHtml(meaningText)}</div>`
                    : ''
                }
                ${!onText && !kunText && !meaningText ? '<span style="color: #94a3b8;">—</span>' : ''}
              </td>`
            );
          }
          return cells.join('');
        };

        const buildCompoundCells = (cw?: ExportCompoundRow) => {
          if (!showCompoundColumns) return '';
          if (!cw) {
            const emptyCells: string[] = [];
            if (includeCompounds) {
              emptyCells.push(
                `<td style="padding: 8px 10px; border: 1px solid #cbd5e1; color: #94a3b8; font-style: italic; font-size: 12px; background-color: #ffffff;">${escapeHtml(
                  t('srs:tableExporter.noCompounds')
                )}</td>`
              );
            }
            if (includeCompoundMeanings) {
              emptyCells.push(
                '<td style="padding: 8px 10px; border: 1px solid #cbd5e1; color: #94a3b8; font-size: 12px; background-color: #ffffff;">—</td>'
              );
            }
            return emptyCells.join('');
          }

          const cells: string[] = [];
          if (includeCompounds) {
            cells.push(
              `<td style="padding: 7px 10px; border: 1px solid #cbd5e1; vertical-align: middle; font-size: 13px; color: #0f172a; background-color: #ffffff;">
                <span style="font-weight: 700; font-family: 'Hiragino Sans', 'Meiryo', sans-serif;">${escapeHtml(
                  cw.word
                )}</span>
                ${
                  cw.reading
                    ? ` <span style="font-size: 11px; color: #0f766e;">(${escapeHtml(
                        cw.reading
                      )})</span>`
                    : ''
                }
                ${
                  showHanViet && cw.hanViet
                    ? `<div style="font-size: 10px; color: #64748b; text-transform: uppercase; margin-top: 1px;">${escapeHtml(
                        cw.hanViet
                      )}</div>`
                    : ''
                }
              </td>`
            );
          }
          if (includeCompoundMeanings) {
            cells.push(
              `<td style="padding: 7px 10px; border: 1px solid #cbd5e1; vertical-align: middle; font-size: 12px; color: #334155; background-color: #ffffff;">${escapeHtml(
                cw.meaning || '—'
              )}</td>`
            );
          }
          return cells.join('');
        };

        if (!showCompoundColumns) {
          groupRowsHtml.push(`<tr>${buildLeftCells()}</tr>`);
        } else if (group.compounds.length === 0) {
          groupRowsHtml.push(`<tr>${buildLeftCells()}${buildCompoundCells(undefined)}</tr>`);
        } else {
          group.compounds.forEach((cw, idx) => {
            if (idx === 0) {
              groupRowsHtml.push(`<tr>${buildLeftCells()}${buildCompoundCells(cw)}</tr>`);
            } else {
              groupRowsHtml.push(`<tr>${buildCompoundCells(cw)}</tr>`);
            }
          });
        }
      }

      if (includeStrokeRow) {
        const strokeTiles = group.strokeChars
          .map((sc) => {
            const imgSrc = imgMap.get(sc.char) || sc.svgUrl;
            return `<span style="display: inline-block; vertical-align: top; text-align: center; margin: 3px 8px 3px 0; padding: 4px 6px; border: 1px solid #e2e8f0; border-radius: 6px; background-color: #ffffff;">
              <img src="${imgSrc}" width="64" height="64" alt="${escapeHtml(
                sc.char
              )}" style="width: 64px; height: 64px; display: block; margin: 0 auto;" />
              <span style="display: block; font-size: 11px; font-weight: bold; color: #0f172a; margin-top: 3px;">${escapeHtml(
                sc.char
              )}${
                showHanViet && sc.hanViet
                  ? ` <span style="font-weight: 600; color: #475569; font-size: 10px;">· ${escapeHtml(
                      sc.hanViet
                    )}</span>`
                  : ''
              }</span>
            </span>`;
          })
          .join('');

        groupRowsHtml.push(`
          <tr style="background-color: #f8fafc;">
            <td colspan="${tableColSpan}" style="padding: 8px 10px; border: 1px solid #cbd5e1; border-bottom: 2px solid #94a3b8; vertical-align: middle; background-color: #f8fafc;">
              <div style="font-size: 11px; font-weight: bold; color: #475569; margin-bottom: 4px;">
                ${
                  !hasMainColumns
                    ? `${escapeHtml(
                        t('srs:tableExporter.strokeGroupPrefix', { kanji: group.kanji })
                      )}${
                        showHanViet && group.hanViet ? ` (${escapeHtml(group.hanViet)})` : ''
                      } · `
                    : ''
                }${escapeHtml(
                  t('srs:tableExporter.strokeGroupImagesLabel', { count: group.strokeChars.length })
                )}:
              </div>
              <div>${strokeTiles}</div>
            </td>
          </tr>
        `);
      }

      tbodyBlocks.push(
        `<tbody style="page-break-inside: avoid; break-inside: avoid;">${groupRowsHtml.join(
          ''
        )}</tbody>`
      );
    });

    const html = `
      <table border="1" cellpadding="0" cellspacing="0" style="border-collapse: collapse; border: 1px solid #94a3b8; width: 100%; font-family: Arial, 'Helvetica Neue', sans-serif; font-size: 13px; color: #0f172a;">
        <thead>
          <tr style="background-color: #f1f5f9;">
            ${headerCells.join('')}
          </tr>
        </thead>
        ${tbodyBlocks.join('')}
      </table>
    `;

    return { html, text: textLines.join('\n') };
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

  const handleCopyTable = async () => {
    if (!hasAnySelection || exportGroups.length === 0) {
      setFeedback({ text: t('srs:tableExporter.msg.needOneSelection'), type: 'error' });
      return;
    }
    setBusyAction('copy');
    setFeedback({ text: t('srs:tableExporter.msg.buildingCopy'), type: 'info' });
    try {
      const { html, text } = await buildTableHtmlAndText();
      let copySucceeded = false;

      if (navigator.clipboard && typeof ClipboardItem !== 'undefined') {
        try {
          const item = new ClipboardItem({
            'text/html': new Blob([html], { type: 'text/html' }),
            'text/plain': new Blob([text], { type: 'text/plain' }),
          });
          await navigator.clipboard.write([item]);
          copySucceeded = true;
        } catch {
          copySucceeded = false;
        }
      }

      if (!copySucceeded) {
        copySucceeded = copyHtmlViaSelectionFallback(html);
      }

      if (copySucceeded) {
        setCopied(true);
        setFeedback({
          text: t('srs:tableExporter.msg.copySuccess'),
          type: 'success',
        });
        window.setTimeout(() => setCopied(false), 3000);
      } else {
        setFeedback({
          text: t('srs:tableExporter.msg.copyBlocked'),
          type: 'error',
        });
      }
    } catch {
      setFeedback({ text: t('srs:tableExporter.msg.copyError'), type: 'error' });
    } finally {
      setBusyAction(null);
      setImageProgress(null);
    }
  };

  const handleDownloadCsv = () => {
    if (!hasAnySelection || exportGroups.length === 0) {
      setFeedback({ text: t('srs:tableExporter.msg.needOneSelection'), type: 'error' });
      return;
    }

    const headers: string[] = [];
    if (includeStt) headers.push(t('srs:tableExporter.csvHeaders.stt'));
    if (includeKanji) headers.push(t('srs:tableExporter.csvHeaders.kanji'));
    if (effectiveIncludeHanViet) headers.push(t('srs:tableExporter.csvHeaders.hanViet'));
    if (includeOnKun) {
      headers.push(t('srs:tableExporter.csvHeaders.on'));
      headers.push(t('srs:tableExporter.csvHeaders.kun'));
      headers.push(t('srs:tableExporter.csvHeaders.meaning'));
    }
    if (includeCompounds) {
      headers.push(t('srs:tableExporter.csvHeaders.compound'));
      headers.push(t('srs:tableExporter.csvHeaders.reading'));
      if (showHanViet) {
        headers.push(t('srs:tableExporter.csvHeaders.compoundHv'));
      }
    }
    if (includeCompoundMeanings) headers.push(t('srs:tableExporter.csvHeaders.compoundMeaning'));
    if (includeStrokeRow) headers.push(t('srs:tableExporter.csvHeaders.strokeChars'));

    const rows: string[][] = [headers];

    exportGroups.forEach((group, idx) => {
      const onStr = group.onReadings.join(', ');
      const kunStr = group.kunReadings.join(', ');
      const meaningStr = group.meanings.join('; ');
      const strokeSummary = group.strokeChars
        .map((sc) => (showHanViet && sc.hanViet ? `${sc.char} (${sc.hanViet})` : sc.char))
        .join(', ');

      const compoundsToEmit: Array<ExportCompoundRow | null> =
        showCompoundColumns && group.compounds.length > 0 ? group.compounds : [null];

      compoundsToEmit.forEach((cw) => {
        const row: string[] = [];
        if (includeStt) row.push(String(idx + 1));
        if (includeKanji) row.push(group.kanji);
        if (effectiveIncludeHanViet) row.push(group.hanViet);
        if (includeOnKun) {
          row.push(onStr);
          row.push(kunStr);
          row.push(meaningStr);
        }
        if (includeCompounds) {
          row.push(cw?.word || '');
          row.push(cw?.reading || '');
          if (showHanViet) {
            row.push(cw?.hanViet || '');
          }
        }
        if (includeCompoundMeanings) {
          row.push(cw?.meaning || '');
        }
        if (includeStrokeRow) {
          row.push(strokeSummary);
        }
        rows.push(row);
      });
    });

    const csvBody = rows.map((r) => r.map(escapeCsvCell).join(',')).join('\r\n');
    const bom = '\uFEFF';
    const blob = new Blob([bom + csvBody], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${sanitizeFilename(folderName)}-overview.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(url), 1500);

    setFeedback({
      text: t('srs:tableExporter.msg.csvSuccess'),
      type: 'success',
    });
  };

  const handleDownloadExcelXls = async () => {
    if (!hasAnySelection || exportGroups.length === 0) {
      setFeedback({ text: t('srs:tableExporter.msg.needOneSelection'), type: 'error' });
      return;
    }
    setBusyAction('excel');
    setFeedback({ text: t('srs:tableExporter.msg.buildingExcel'), type: 'info' });
    try {
      const { html } = await buildTableHtmlAndText();
      const excelDoc = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
        <head>
          <meta charset="utf-8" />
          <!--[if gte mso 9]><xml><x:ExcelWorkbook><x:ExcelWorksheets><x:ExcelWorksheet><x:Name>${escapeHtml(
            t('srs:tableExporter.excelSheetName')
          )}</x:Name><x:WorksheetOptions><x:DisplayGridlines/></x:WorksheetOptions></x:ExcelWorksheet></x:ExcelWorksheets></x:ExcelWorkbook></xml><![endif]-->
          <style>
            body { font-family: Arial, sans-serif; }
            table, th, td { border: 1px solid #cbd5e1; border-collapse: collapse; }
          </style>
        </head>
        <body>
          <h3 style="margin-bottom: 6px;">${escapeHtml(folderPathLabel || folderName)}</h3>
          ${html}
        </body>
      </html>`;

      const blob = new Blob(['\uFEFF' + excelDoc], {
        type: 'application/vnd.ms-excel;charset=utf-8',
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${sanitizeFilename(folderName)}-kanji-table.xls`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.setTimeout(() => URL.revokeObjectURL(url), 1500);

      setFeedback({
        text: t('srs:tableExporter.msg.excelSuccess'),
        type: 'success',
      });
    } catch {
      setFeedback({ text: t('srs:tableExporter.msg.excelError'), type: 'error' });
    } finally {
      setBusyAction(null);
      setImageProgress(null);
    }
  };

  const handleDownloadHtml = async () => {
    if (!hasAnySelection || exportGroups.length === 0) {
      setFeedback({ text: t('srs:tableExporter.msg.needOneSelection'), type: 'error' });
      return;
    }
    setBusyAction('html');
    setFeedback({ text: t('srs:tableExporter.msg.buildingHtml'), type: 'info' });
    try {
      const { html } = await buildTableHtmlAndText();
      const fullDoc = `<!DOCTYPE html>
        <html lang="${isEn ? 'en' : 'vi'}">
        <head>
          <meta charset="utf-8" />
          <title>${escapeHtml(folderName)} - ${escapeHtml(
        t('srs:tableExporter.exportDocTitle')
      )}</title>
          <style>
            body { font-family: Arial, 'Helvetica Neue', sans-serif; padding: 24px; color: #0f172a; }
            h1 { font-size: 18px; margin: 0 0 6px; }
            p { font-size: 12px; color: #475569; margin: 0 0 16px; }
          </style>
        </head>
        <body>
          <h1>${escapeHtml(folderPathLabel || folderName)}</h1>
          <p>${exportGroups.length} ${escapeHtml(
        t('srs:tableExporter.kanjiUnit')
      )} · ${totalCompoundCount} ${escapeHtml(
        t('srs:tableExporter.compoundUnit')
      )} · ${uniqueStrokeEntries.length} ${escapeHtml(
        t('srs:tableExporter.strokeImageUnit')
      )}</p>
          ${html}
        </body>
        </html>`;

      const blob = new Blob([fullDoc], { type: 'text/html;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${sanitizeFilename(folderName)}-kanji-table.html`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.setTimeout(() => URL.revokeObjectURL(url), 1500);

      setFeedback({ text: t('srs:tableExporter.msg.htmlSuccess'), type: 'success' });
    } catch {
      setFeedback({ text: t('srs:tableExporter.msg.htmlError'), type: 'error' });
    } finally {
      setBusyAction(null);
      setImageProgress(null);
    }
  };

  const handlePrintTable = async () => {
    if (!hasAnySelection || exportGroups.length === 0) {
      setFeedback({ text: t('srs:tableExporter.msg.needOnePrint'), type: 'error' });
      return;
    }
    setBusyAction('print');
    setFeedback({ text: t('srs:tableExporter.msg.buildingPrint'), type: 'info' });
    try {
      const { html } = await buildTableHtmlAndText();

      if (printIframeRef.current && document.body.contains(printIframeRef.current)) {
        document.body.removeChild(printIframeRef.current);
      }

      const iframe = document.createElement('iframe');
      iframe.style.position = 'fixed';
      iframe.style.right = '0';
      iframe.style.bottom = '0';
      iframe.style.width = '0';
      iframe.style.height = '0';
      iframe.style.border = '0';
      iframe.setAttribute('aria-hidden', 'true');
      document.body.appendChild(iframe);
      printIframeRef.current = iframe;

      const doc = iframe.contentDocument || iframe.contentWindow?.document;
      if (!doc || !iframe.contentWindow) {
        setFeedback({ text: t('srs:tableExporter.msg.printInitError'), type: 'error' });
        return;
      }

      doc.open();
      doc.write(`<!DOCTYPE html>
        <html lang="${isEn ? 'en' : 'vi'}">
        <head>
          <meta charset="utf-8" />
          <title>${escapeHtml(folderName)} - ${escapeHtml(
        t('srs:tableExporter.printDocTitle')
      )}</title>
          <style>
            @page { size: A4 portrait; margin: 12mm; }
            body { font-family: Arial, 'Helvetica Neue', sans-serif; margin: 0; color: #0f172a; }
            h1 { font-size: 16px; margin: 0 0 4px; }
            p { font-size: 11px; color: #475569; margin: 0 0 12px; }
            thead { display: table-header-group; }
            tbody { page-break-inside: avoid; break-inside: avoid; }
            tr { page-break-inside: avoid; break-inside: avoid; }
          </style>
        </head>
        <body>
          <h1>${escapeHtml(folderPathLabel || folderName)}</h1>
          <p>${exportGroups.length} ${escapeHtml(
        t('srs:tableExporter.kanjiUnit')
      )} · ${totalCompoundCount} ${escapeHtml(t('srs:tableExporter.compoundUnit'))}</p>
          ${html}
        </body>
        </html>`);
      doc.close();

      // Wait briefly for embedded images to decode before triggering print
      const imgs = Array.from(doc.images);
      if (imgs.length > 0) {
        await Promise.race([
          Promise.all(
            imgs.map((img) =>
              img.complete
                ? Promise.resolve()
                : new Promise<void>((resolve) => {
                    img.onload = () => resolve();
                    img.onerror = () => resolve();
                  })
            )
          ),
          new Promise<void>((resolve) => window.setTimeout(resolve, 1800)),
        ]);
      } else {
        await new Promise<void>((resolve) => window.setTimeout(resolve, 120));
      }

      try {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
        setFeedback(null);
      } catch {
        setFeedback({
          text: t('srs:tableExporter.msg.printDialogBlocked'),
          type: 'error',
        });
      }
    } catch {
      setFeedback({ text: t('srs:tableExporter.msg.printError'), type: 'error' });
    } finally {
      setBusyAction(null);
      setImageProgress(null);
    }
  };

  const toggleAllColumns = () => {
    const allEnabled =
      includeStt &&
      includeKanji &&
      (!showHanViet || includeHanViet) &&
      includeOnKun &&
      includeCompounds &&
      includeCompoundMeanings &&
      includeStrokeRow;
    if (allEnabled) {
      setIncludeStt(false);
      setIncludeKanji(true);
      setIncludeHanViet(true);
      setIncludeOnKun(true);
      setIncludeCompounds(true);
      setIncludeCompoundMeanings(true);
      setIncludeStrokeRow(true);
    } else {
      setIncludeStt(true);
      setIncludeKanji(true);
      setIncludeHanViet(true);
      setIncludeOnKun(true);
      setIncludeCompounds(true);
      setIncludeCompoundMeanings(true);
      setIncludeStrokeRow(true);
    }
  };

  const columnOptions: Array<{
    key: string;
    label: string;
    checked: boolean;
    onToggle: () => void;
  }> = [
    { key: 'stt', label: t('srs:tableExporter.colStt'), checked: includeStt, onToggle: () => setIncludeStt((v) => !v) },
    {
      key: 'kanji',
      label: t('srs:tableExporter.colKanji'),
      checked: includeKanji,
      onToggle: () => setIncludeKanji((v) => !v),
    },
    ...(showHanViet
      ? [
          {
            key: 'hanviet',
            label: t('srs:tableExporter.colHanViet'),
            checked: includeHanViet,
            onToggle: () => setIncludeHanViet((v) => !v),
          },
        ]
      : []),
    {
      key: 'onkun',
      label: t('srs:tableExporter.colOnKun'),
      checked: includeOnKun,
      onToggle: () => setIncludeOnKun((v) => !v),
    },
    {
      key: 'compounds',
      label: t('srs:tableExporter.colCompounds'),
      checked: includeCompounds,
      onToggle: () => setIncludeCompounds((v) => !v),
    },
    {
      key: 'compoundMeanings',
      label: t('srs:tableExporter.colCompoundMeanings'),
      checked: includeCompoundMeanings,
      onToggle: () => setIncludeCompoundMeanings((v) => !v),
    },
    {
      key: 'strokeRow',
      label: t('srs:tableExporter.colStrokeRow'),
      checked: includeStrokeRow,
      onToggle: () => setIncludeStrokeRow((v) => !v),
    },
  ];

  const isBusy = busyAction !== null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 backdrop-blur-xs p-2.5 sm:p-4 overflow-hidden overscroll-contain"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-[#131c2e] rounded-2xl shadow-2xl w-full max-w-6xl max-h-[94dvh] flex flex-col overflow-hidden border border-slate-200 dark:border-slate-700/80"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="shrink-0 px-4 sm:px-6 py-3.5 sm:py-4 border-b border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#131c2e] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800/70 flex items-center justify-center shrink-0">
              <Table className="w-4 h-4 text-teal-700 dark:text-teal-400" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100 truncate">
                {t('srs:tableExporter.title')}
              </h2>
              <div className="flex items-center flex-wrap gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                <span className="font-semibold text-slate-700 dark:text-slate-200 truncate max-w-[260px] sm:max-w-[380px]">
                  {folderPathLabel || folderName}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  <strong className="text-slate-800 dark:text-slate-100">{exportGroups.length}</strong>{' '}
                  {t('srs:tableExporter.kanjiUnit')}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  <strong className="text-slate-800 dark:text-slate-100">{totalCompoundCount}</strong>{' '}
                  {t('srs:tableExporter.compoundUnit')}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  <strong className="text-teal-700 dark:text-teal-400">{uniqueStrokeEntries.length}</strong>{' '}
                  {t('srs:tableExporter.strokeImageUnit')}
                </span>
                {isSelectionScoped && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-teal-700 dark:text-teal-400 font-semibold">
                      {t('srs:tableExporter.selectionScoped')}
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t('common:close')}
            className="w-9 h-9 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Column Selection Bar */}
        <div className="shrink-0 px-4 sm:px-6 py-3 bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-700/80 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
              {t('srs:tableExporter.chooseColumnsPrompt')}
            </span>
            <div className="flex items-center gap-3">
              {includeStrokeRow && (
                <button
                  type="button"
                  onClick={() => setIncludeStrokeGrid((v) => !v)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:text-teal-800 dark:hover:text-teal-300 cursor-pointer select-none whitespace-nowrap"
                >
                  {includeStrokeGrid ? (
                    <CheckSquare className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0" />
                  ) : (
                    <Square className="w-4 h-4 text-slate-400 shrink-0" />
                  )}
                  <Grid className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400 shrink-0" />
                  <span>{t('srs:tableExporter.withStrokeGrid')}</span>
                </button>
              )}
              <button
                type="button"
                onClick={toggleAllColumns}
                className="text-xs font-semibold text-teal-700 dark:text-teal-400 hover:text-teal-900 dark:hover:text-teal-200 hover:underline cursor-pointer whitespace-nowrap"
              >
                {t('srs:tableExporter.toggleAllDefault')}
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
            {columnOptions.map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={opt.onToggle}
                className="inline-flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white cursor-pointer select-none whitespace-nowrap min-h-[28px]"
              >
                {opt.checked ? (
                  <CheckSquare className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0" />
                ) : (
                  <Square className="w-4 h-4 text-slate-400 shrink-0" />
                )}
                <span>{opt.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Action Buttons Toolbar */}
        <div className="shrink-0 px-4 sm:px-6 py-3 bg-white dark:bg-[#131c2e] border-b border-slate-200 dark:border-slate-700/80 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleDownloadCsv}
                disabled={isBusy || !hasAnySelection || exportGroups.length === 0}
                className="px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-[#131c2e] hover:bg-slate-50 dark:hover:bg-slate-800/70 border border-slate-300 dark:border-slate-600 rounded-xl transition-colors inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 whitespace-nowrap min-h-[40px]"
                title={t('srs:tableExporter.btnCsvTitle')}
              >
                <Download className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400 shrink-0" />
                <span>{t('srs:tableExporter.btnCsv')}</span>
              </button>

              <button
                type="button"
                onClick={handleDownloadExcelXls}
                disabled={isBusy || !hasAnySelection || exportGroups.length === 0}
                className="px-3.5 py-2 text-xs font-semibold text-teal-800 dark:text-teal-300 bg-teal-50/80 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/50 border border-teal-200 dark:border-teal-800/70 rounded-xl transition-colors inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 whitespace-nowrap min-h-[40px]"
                title={t('srs:tableExporter.btnExcelTitle')}
              >
                {busyAction === 'excel' ? (
                  <div className="w-3.5 h-3.5 border-2 border-teal-300 dark:border-teal-700/80 border-t-teal-700 rounded-full animate-spin shrink-0" />
                ) : (
                  <FileSpreadsheet className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400 shrink-0" />
                )}
                <span>{t('srs:tableExporter.btnExcel')}</span>
              </button>

              <button
                type="button"
                onClick={handleDownloadHtml}
                disabled={isBusy || !hasAnySelection || exportGroups.length === 0}
                className="px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-[#131c2e] hover:bg-slate-50 dark:hover:bg-slate-800/70 border border-slate-300 dark:border-slate-600 rounded-xl transition-colors inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 whitespace-nowrap min-h-[40px]"
                title={t('srs:tableExporter.btnHtmlTitle')}
              >
                <FileText className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400 shrink-0" />
                <span>{t('srs:tableExporter.btnHtml')}</span>
              </button>

              <button
                type="button"
                onClick={handlePrintTable}
                disabled={isBusy || !hasAnySelection || exportGroups.length === 0}
                className="px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-[#131c2e] hover:bg-slate-50 dark:hover:bg-slate-800/70 border border-slate-300 dark:border-slate-600 rounded-xl transition-colors inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 whitespace-nowrap min-h-[40px]"
                title={t('srs:tableExporter.btnPrintTitle')}
              >
                <Printer className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400 shrink-0" />
                <span>{t('srs:tableExporter.btnPrint')}</span>
              </button>
            </div>

            <button
              type="button"
              onClick={handleCopyTable}
              disabled={isBusy || !hasAnySelection || exportGroups.length === 0}
              className="w-full sm:w-auto px-4 py-2 bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold rounded-xl transition-colors inline-flex items-center justify-center gap-2 shadow-xs disabled:opacity-50 cursor-pointer whitespace-nowrap min-h-[40px]"
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4 text-white shrink-0" />
                  <span>{t('srs:tableExporter.btnCopied')}</span>
                </>
              ) : busyAction === 'copy' ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin shrink-0" />
                  <span className="tabular-nums">
                    {imageProgress
                      ? t('srs:tableExporter.btnGeneratingImages', {
                          done: imageProgress.done,
                          total: imageProgress.total,
                        })
                      : t('srs:tableExporter.btnCopying')}
                  </span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4 shrink-0" />
                  <span>{t('srs:tableExporter.btnCopyTable')}</span>
                </>
              )}
            </button>
          </div>

          {!hasAnySelection && (
            <div className="px-3 py-2 rounded-xl text-xs font-medium bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 text-amber-800 dark:text-amber-300">
              {t('srs:tableExporter.warnNoSelection')}
            </div>
          )}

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

        {/* Scrollable Live Preview Table */}
        <div className="flex-1 min-h-0 overflow-auto overscroll-contain p-3.5 sm:p-5 bg-slate-100/70 dark:bg-slate-800 space-y-3">
          {exportGroups.length === 0 ? (
            <div className="bg-white dark:bg-[#131c2e] rounded-xl border border-slate-200 dark:border-slate-700/80 p-10 text-center text-xs text-slate-500 dark:text-slate-400">
              {t('srs:tableExporter.emptyScope')}
            </div>
          ) : !hasAnySelection ? (
            <div className="bg-white dark:bg-[#131c2e] rounded-xl border border-slate-200 dark:border-slate-700/80 p-10 text-center text-xs text-slate-500 dark:text-slate-400">
              {t('srs:tableExporter.emptyColumnsPreview')}
            </div>
          ) : (
            <>
              <div className="bg-white dark:bg-[#131c2e] rounded-xl border border-slate-200 dark:border-slate-700/80 overflow-x-auto">
                <table className="w-full min-w-[640px] border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200 font-bold border-b border-slate-200 dark:border-slate-700/80">
                      {hasMainColumns ? (
                        <>
                          {includeStt && (
                            <th className="p-2.5 border-r border-slate-200 dark:border-slate-700/80 text-center w-12">
                              {t('srs:tableExporter.colStt')}
                            </th>
                          )}
                          {includeKanji && (
                            <th className="p-2.5 border-r border-slate-200 dark:border-slate-700/80 text-center w-24">
                              {t('srs:tableExporter.colKanji')}
                            </th>
                          )}
                          {effectiveIncludeHanViet && (
                            <th className="p-2.5 border-r border-slate-200 dark:border-slate-700/80 text-center w-28">
                              {t('srs:tableExporter.colHanViet')}
                            </th>
                          )}
                          {includeOnKun && (
                            <th className="p-2.5 border-r border-slate-200 dark:border-slate-700/80 text-left w-56">
                              {t('srs:tableExporter.headerOnKunMeaning')}
                            </th>
                          )}
                          {includeCompounds && (
                            <th className="p-2.5 border-r border-slate-200 dark:border-slate-700/80 text-left w-52">
                              {t('srs:tableExporter.colCompounds')}
                            </th>
                          )}
                          {includeCompoundMeanings && (
                            <th className="p-2.5 text-left">
                              {t('srs:tableExporter.colCompoundMeanings')}
                            </th>
                          )}
                        </>
                      ) : (
                        <th className="p-2.5 text-left">
                          {t('srs:tableExporter.headerStrokeOnly')}
                        </th>
                      )}
                    </tr>
                  </thead>

                  {previewGroups.map((group, groupIdx) => {
                    const rowSpan = showCompoundColumns
                      ? Math.max(1, group.compounds.length)
                      : 1;
                    const compoundsToRender: Array<ExportCompoundRow | null> =
                      showCompoundColumns
                        ? group.compounds.length > 0
                          ? group.compounds
                          : [null]
                        : [null];

                    return (
                      <tbody
                        key={group.id}
                        className="border-b-2 border-slate-300 dark:border-slate-600 last:border-b-0"
                      >
                        {hasMainColumns &&
                          compoundsToRender.map((cw, rowIdx) => (
                            <tr
                              key={cw ? `${group.id}-${cw.id}` : `${group.id}-empty`}
                              className="border-b border-slate-200/90 dark:border-slate-700/80 hover:bg-slate-50/50 dark:hover:bg-slate-800/70 transition-colors"
                            >
                              {rowIdx === 0 && (
                                <>
                                  {includeStt && (
                                    <td
                                      rowSpan={rowSpan}
                                      className="p-2.5 border-r border-slate-200 dark:border-slate-700/80 text-center align-middle font-bold text-slate-500 dark:text-slate-400 tabular-nums bg-white dark:bg-[#131c2e]"
                                    >
                                      {groupIdx + 1}
                                    </td>
                                  )}
                                  {includeKanji && (
                                    <td
                                      rowSpan={rowSpan}
                                      className="p-2.5 border-r border-slate-200 dark:border-slate-700/80 text-center align-middle bg-white dark:bg-[#131c2e]"
                                    >
                                      <div className="font-kanji text-3xl font-black text-slate-900 dark:text-slate-100 leading-none">
                                        {group.kanji}
                                      </div>
                                      {group.strokeCount && (
                                        <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
                                          {t('srs:tableExporter.strokeUnit', {
                                            count: group.strokeCount,
                                          })}
                                        </div>
                                      )}
                                    </td>
                                  )}
                                  {effectiveIncludeHanViet && (
                                    <td
                                      rowSpan={rowSpan}
                                      className="p-2.5 border-r border-slate-200 dark:border-slate-700/80 text-center align-middle font-bold text-teal-800 dark:text-teal-300 uppercase bg-white dark:bg-[#131c2e]"
                                    >
                                      {group.hanViet || '—'}
                                    </td>
                                  )}
                                  {includeOnKun && (
                                    <td
                                      rowSpan={rowSpan}
                                      className="p-2.5 border-r border-slate-200 dark:border-slate-700/80 align-top text-slate-700 dark:text-slate-200 space-y-1 bg-white dark:bg-[#131c2e]"
                                    >
                                      {group.onReadings.length > 0 && (
                                        <div>
                                          <strong className="text-slate-900 dark:text-slate-100">On: </strong>
                                          <span className="font-kanji">
                                            {group.onReadings.map((r, i) => {
                                              const hira = katakanaToHiragana(r);
                                              return (
                                                <span key={i}>
                                                  {i > 0 ? ', ' : ''}
                                                  {r}
                                                  {hira && hira !== r && (
                                                    <span className="text-slate-400 text-[11px]">
                                                      {' '}
                                                      ({hira})
                                                    </span>
                                                  )}
                                                </span>
                                              );
                                            })}
                                          </span>
                                        </div>
                                      )}
                                      {group.kunReadings.length > 0 && (
                                        <div>
                                          <strong className="text-slate-900 dark:text-slate-100">Kun: </strong>
                                          <span className="font-kanji">
                                            {group.kunReadings.join(', ')}
                                          </span>
                                        </div>
                                      )}
                                      {group.meanings.length > 0 && (
                                        <div className="text-slate-600 dark:text-slate-300 pt-0.5">
                                          <strong className="text-slate-900 dark:text-slate-100">
                                            {t('srs:tableExporter.meaningPrefix')}{' '}
                                          </strong>
                                          {group.meanings.join(', ')}
                                        </div>
                                      )}
                                      {group.onReadings.length === 0 &&
                                        group.kunReadings.length === 0 &&
                                        group.meanings.length === 0 && (
                                          <span className="text-slate-400">—</span>
                                        )}
                                    </td>
                                  )}
                                </>
                              )}

                              {showCompoundColumns && (
                                <>
                                  {includeCompounds && (
                                    <td className="p-2.5 border-r border-slate-200 dark:border-slate-700/80 align-middle bg-white dark:bg-[#131c2e]">
                                      {cw ? (
                                        <div>
                                          <div className="flex items-baseline flex-wrap gap-1.5">
                                            <span className="font-kanji text-sm font-bold text-slate-900 dark:text-slate-100">
                                              {cw.word}
                                            </span>
                                            {cw.reading && (
                                              <span className="font-kanji text-[11px] font-medium text-teal-700 dark:text-teal-400">
                                                ({cw.reading})
                                              </span>
                                            )}
                                          </div>
                                          {showHanViet && cw.hanViet && (
                                            <div className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 uppercase mt-0.5">
                                              {cw.hanViet}
                                            </div>
                                          )}
                                        </div>
                                      ) : (
                                        <span className="text-slate-400 italic">
                                          {t('srs:tableExporter.noCompounds')}
                                        </span>
                                      )}
                                    </td>
                                  )}
                                  {includeCompoundMeanings && (
                                    <td className="p-2.5 align-middle text-slate-700 dark:text-slate-200 bg-white dark:bg-[#131c2e]">
                                      {cw ? cw.meaning || '—' : '—'}
                                    </td>
                                  )}
                                </>
                              )}
                            </tr>
                          ))}

                        {includeStrokeRow && (
                          <tr className="bg-slate-50/90 dark:bg-slate-900">
                            <td colSpan={tableColSpan} className="p-2.5 sm:p-3">
                              <div className="flex items-center justify-between gap-2 mb-2 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                                <span>
                                  {!hasMainColumns && (
                                    <strong className="text-slate-800 dark:text-slate-100 mr-1.5">
                                      {t('srs:tableExporter.strokeGroupPrefix', {
                                        kanji: group.kanji,
                                      })}
                                      {showHanViet && group.hanViet ? ` (${group.hanViet})` : ''} ·
                                    </strong>
                                  )}
                                  {t('srs:tableExporter.strokeGroupImagesLabel', {
                                    count: group.strokeChars.length,
                                  })}
                                </span>
                              </div>
                              <div className="flex flex-wrap gap-2">
                                {group.strokeChars.map((sc) => (
                                  <div
                                    key={`${group.id}-${sc.char}`}
                                    className="w-[74px] rounded-lg border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#131c2e] p-1.5 flex flex-col items-center gap-1"
                                  >
                                    <div className="relative w-14 h-14 flex items-center justify-center">
                                      {includeStrokeGrid && <KanjiGridOverlay />}
                                      <KanjiSvgView
                                        svgUrl={sc.svgUrl}
                                        kanji={sc.char}
                                        className="w-full h-full object-contain relative z-10"
                                      />
                                    </div>
                                    <div className="text-[11px] font-bold text-slate-900 dark:text-slate-100 leading-tight text-center truncate w-full">
                                      {sc.char}
                                      {showHanViet && sc.hanViet && (
                                        <span className="text-[9px] font-semibold text-slate-500 dark:text-slate-400 ml-0.5">
                                          · {sc.hanViet}
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </td>
                          </tr>
                        )}
                      </tbody>
                    );
                  })}
                </table>
              </div>

              {exportGroups.length > PREVIEW_INITIAL_LIMIT && !showAllPreview && (
                <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-white dark:bg-[#131c2e] rounded-xl border border-slate-200 dark:border-slate-700/80 text-xs text-slate-600 dark:text-slate-300">
                  <span className="tabular-nums">
                    <Trans
                      ns="srs"
                      i18nKey="tableExporter.previewCount"
                      values={{
                        limit: PREVIEW_INITIAL_LIMIT,
                        total: exportGroups.length,
                      }}
                      components={{ bold: <strong /> }}
                    />
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowAllPreview(true)}
                    className="px-3 py-1.5 text-xs font-bold text-teal-800 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/50 border border-teal-200 dark:border-teal-800/70 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {t('srs:tableExporter.showAllBtn', { count: exportGroups.length })}
                  </button>
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="shrink-0 px-4 sm:px-6 py-3 bg-slate-50 dark:bg-slate-900 border-t border-slate-200 dark:border-slate-700/80 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span>
            <Trans
              ns="srs"
              i18nKey="tableExporter.footerTip"
              components={{ bold: <strong className="text-slate-700 dark:text-slate-200" /> }}
            />
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 text-slate-800 dark:text-slate-100 font-semibold rounded-xl transition-colors cursor-pointer whitespace-nowrap"
          >
            {t('common:close')}
          </button>
        </div>
      </div>
    </div>
  );
};
