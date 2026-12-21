import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  X,
  Upload,
  Camera,
  Check,
  Copy,
  Search,
  FileText,
  RefreshCw,
  AlertCircle,
} from 'lucide-react';
import { Trans, useTranslation } from 'react-i18next';
import { createWorker } from 'tesseract.js';
import { SINO_VIETNAMESE_MAP } from '../data/kanjiDictionary';
import { useLocale } from '../context/LocaleContext';

interface KanjiScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onApplyToInput: (kanjiText: string) => void;
  onApplyToSearch: (kanjiText: string) => void;
  onInspectKanji?: (char: string) => void;
}

interface DetectedKanji {
  char: string;
  hanViet: string;
}

export const KanjiScannerModal: React.FC<KanjiScannerModalProps> = ({
  isOpen,
  onClose,
  onApplyToInput,
  onApplyToSearch,
  onInspectKanji,
}) => {
  const { t } = useTranslation(['tools', 'common']);
  const { showHanViet } = useLocale();
  const scannerMode = 'kanji-ocr' as const;
  const [imageSrc, setImageSrc] = useState<string | null>(null);
  const [isScanning, setIsScanning] = useState<boolean>(false);
  const [scanProgress, setScanProgress] = useState<number>(0);
  const [statusMessage, setStatusMessage] = useState<string>('');
  const [, setExtractedRawText] = useState<string>('');
  const [detectedKanjiList, setDetectedKanjiList] = useState<DetectedKanji[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [copiedAll, setCopiedAll] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Extract CJK characters from text
  const parseKanjiFromText = useCallback(
    (raw: string) => {
      const kanjiRegex = /[\u4e00-\u9faf]/g;
      const matches = raw.match(kanjiRegex) || [];
      const seen = new Set<string>();
      const unique: DetectedKanji[] = [];

      for (const char of matches) {
        if (!seen.has(char)) {
          seen.add(char);
          unique.push({
            char,
            hanViet: showHanViet ? SINO_VIETNAMESE_MAP[char] || t('tools:scanner.kanjiFallback') : '',
          });
        }
      }
      return unique;
    },
    [showHanViet, t]
  );

  // Preprocess image on canvas to boost Tesseract recognition accuracy (grayscale + high contrast)
  const preprocessImageSource = (source: string | File): Promise<string | File> => {
    return new Promise((resolve) => {
      if (typeof source !== 'string' && !(source instanceof File)) {
        return resolve(source);
      }
      const img = new Image();
      img.crossOrigin = 'anonymous';

      const handleLoad = () => {
        try {
          const width = img.naturalWidth || img.width;
          const height = img.naturalHeight || img.height;
          if (!width || !height) return resolve(source);

          const scale = width < 800 ? Math.max(2, Math.round(1200 / width)) : 1;
          const canvas = document.createElement('canvas');
          canvas.width = width * scale;
          canvas.height = height * scale;
          const ctx = canvas.getContext('2d');
          if (!ctx) return resolve(source);

          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

          const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const data = imgData.data;
          for (let i = 0; i < data.length; i += 4) {
            const avg = data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114;
            const v = avg < 140 ? Math.max(0, avg - 30) : Math.min(255, avg + 30);
            data[i] = v;
            data[i + 1] = v;
            data[i + 2] = v;
          }
          ctx.putImageData(imgData, 0, 0);

          resolve(canvas.toDataURL('image/png'));
        } catch {
          resolve(source);
        }
      };

      if (typeof source === 'string') {
        img.src = source;
        if (img.complete) handleLoad();
        else img.onload = handleLoad;
      } else {
        const reader = new FileReader();
        reader.onload = (e) => {
          img.src = e.target?.result as string;
          img.onload = handleLoad;
        };
        reader.readAsDataURL(source);
      }
    });
  };

  // Run OCR on an image
  const processImage = useCallback(
    async (source: string | File) => {
      setIsScanning(true);
      setErrorMessage(null);
      setScanProgress(0);
      setStatusMessage(t('tools:scanner.statusInit'));

      try {
        const processedSource = await preprocessImageSource(source);
        let worker: any = null;
        try {
          worker = await createWorker(['jpn', 'eng'], 1, {
            logger: (m) => {
              if (m.status === 'recognizing text') {
                const progress = Math.round(m.progress * 100);
                setScanProgress(progress);
                setStatusMessage(t('tools:scanner.statusRecognizing', { progress }));
              } else if (m.status === 'loading tesseract core') {
                setStatusMessage(t('tools:scanner.statusLoadingCore'));
              } else if (m.status === 'loading language traineddata') {
                setStatusMessage(t('tools:scanner.statusLoadingLang'));
              }
            },
          });

          const ret = await worker.recognize(processedSource);
          const raw = ret.data.text || '';
          setExtractedRawText(raw);

          const kanjiItems = parseKanjiFromText(raw);
          setDetectedKanjiList(kanjiItems);

          await worker.terminate();

          if (kanjiItems.length === 0) {
            setErrorMessage(t('tools:scanner.noKanjiFound'));
          }
        } catch (ocrError: any) {
          console.warn('Tesseract worker fallback:', ocrError);
          try {
            worker = await createWorker('jpn', 1, {
              logger: (m) => {
                if (m.status === 'recognizing text') {
                  const progress = Math.round(m.progress * 100);
                  setScanProgress(progress);
                  setStatusMessage(t('tools:scanner.statusRetrying', { progress }));
                }
              },
            });
            const ret = await worker.recognize(processedSource);
            const raw = ret.data.text || '';
            setExtractedRawText(raw);
            const kanjiItems = parseKanjiFromText(raw);
            setDetectedKanjiList(kanjiItems);
            await worker.terminate();
            if (kanjiItems.length === 0) {
              setErrorMessage(t('tools:scanner.noKanjiRetry'));
            }
          } catch {
            throw ocrError;
          }
        }
      } catch {
        setErrorMessage(t('tools:scanner.ocrNetworkError'));
      } finally {
        setIsScanning(false);
      }
    },
    [parseKanjiFromText, t]
  );

  // Handle file select
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setErrorMessage(t('tools:scanner.invalidImageError'));
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const src = event.target?.result as string;
      setImageSrc(src);
      processImage(file);
    };
    reader.readAsDataURL(file);
  };

  // Handle Drag & Drop
  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const src = event.target?.result as string;
        setImageSrc(src);
        processImage(file);
      };
      reader.readAsDataURL(file);
    }
  };

  // Clipboard paste listener (Ctrl+V) for Kanji OCR mode
  useEffect(() => {
    if (!isOpen || scannerMode !== 'kanji-ocr') return;

    const handlePaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;

      for (let i = 0; i < items.length; i++) {
        if (items[i].type.startsWith('image/')) {
          const blob = items[i].getAsFile();
          if (blob) {
            const reader = new FileReader();
            reader.onload = (event) => {
              const src = event.target?.result as string;
              setImageSrc(src);
              processImage(blob);
            };
            reader.readAsDataURL(blob);
            break;
          }
        }
      }
    };

    window.addEventListener('paste', handlePaste);
    return () => {
      window.removeEventListener('paste', handlePaste);
    };
  }, [isOpen, scannerMode, processImage]);

  if (!isOpen) return null;

  const kanjiString = detectedKanjiList.map((k) => k.char).join('');

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-900/60 backdrop-blur-xs transition-opacity animate-in fade-in duration-200"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white dark:bg-[#131c2e] w-full max-w-2xl rounded-xl sm:rounded-2xl border border-slate-200 dark:border-slate-700/80 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-5 sm:px-6 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="p-2 bg-teal-600 text-white rounded-xl shadow-xs">
                <Camera className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base sm:text-lg font-bold text-slate-800 dark:text-slate-100">
                  {t('tools:scanner.title')}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  <Trans
                    ns="tools"
                    i18nKey="scanner.subtitle"
                    components={{
                      kbd: (
                        <kbd className="px-1.5 py-0.5 bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 rounded text-[10px] font-mono" />
                      ),
                    }}
                  />
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
              title={t('tools:scanner.closeTitle')}
              aria-label={t('common:close')}
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
          {/* Upload Dropzone */}
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`relative border-2 border-dashed rounded-2xl p-5 sm:p-6 text-center cursor-pointer transition-all ${
              imageSrc
                ? 'border-teal-400 bg-teal-50/30 dark:bg-teal-950/60 hover:bg-teal-50/50 dark:hover:bg-teal-950/60'
                : 'border-slate-300 dark:border-slate-600 hover:border-teal-500 hover:bg-slate-50 dark:hover:bg-slate-800/70'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleFileChange}
            />

            {imageSrc ? (
              <div className="flex flex-col items-center gap-3">
                <div className="relative max-h-48 max-w-full rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700/80 shadow-xs bg-white dark:bg-[#131c2e]">
                  <img src={imageSrc} alt={t('tools:scanner.uploadedAlt')} className="max-h-48 object-contain" />
                </div>
                <div className="flex items-center gap-2 text-xs text-teal-700 dark:text-teal-400 font-semibold">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{t('tools:scanner.changeImageHint')}</span>
                </div>
              </div>
            ) : (
              <div className="space-y-2.5 py-2">
                <div className="w-12 h-12 mx-auto rounded-2xl bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800/70 text-teal-700 dark:text-teal-400 flex items-center justify-center">
                  <Upload className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-800 dark:text-slate-100">
                    <Trans
                      ns="tools"
                      i18nKey="scanner.dropHeadline"
                      components={{ teal: <span className="text-teal-700 dark:text-teal-400 underline" /> }}
                    />
                  </p>
                  <p className="text-xs text-slate-400 mt-0.5">
                    <Trans
                      ns="tools"
                      i18nKey="scanner.dropFormats"
                      components={{ bold: <strong /> }}
                    />
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Progress / Status Bar */}
          {isScanning && (
            <div className="bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800/70 rounded-2xl p-4 space-y-2 text-center animate-pulse">
              <div className="flex items-center justify-center gap-2 text-xs font-bold text-teal-800 dark:text-teal-300">
                <RefreshCw className="w-4 h-4 animate-spin text-teal-600" />
                <span>{statusMessage}</span>
              </div>
              <div className="w-full bg-teal-100 dark:bg-teal-900/50 rounded-full h-2 overflow-hidden">
                <div
                  className="bg-teal-600 h-full rounded-full transition-all duration-300"
                  style={{ width: `${scanProgress}%` }}
                />
              </div>
            </div>
          )}

          {/* Error Message */}
          {errorMessage && (
            <div className="bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 text-amber-800 dark:text-amber-300 text-xs p-3.5 rounded-2xl flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-amber-600 mt-0.5" />
              <div className="flex-1">{errorMessage}</div>
            </div>
          )}

          {/* Extracted Results */}
          {detectedKanjiList.length > 0 && (
            <div className="space-y-3.5 bg-slate-50/80 dark:bg-slate-900 rounded-2xl p-4 border border-slate-200 dark:border-slate-700/80">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                  <Check className="w-4 h-4 text-emerald-600" />
                  <span>
                    <Trans
                      ns="tools"
                      i18nKey="scanner.foundCount"
                      values={{ count: detectedKanjiList.length }}
                      components={{ teal: <strong className="text-teal-700 dark:text-teal-400" /> }}
                    />
                  </span>
                </span>
                <span className="text-[11px] text-slate-400">{t('tools:scanner.clickToInspectHint')}</span>
              </div>

              {/* Detected Kanji Chips */}
              <div className="flex flex-wrap gap-2 max-h-40 overflow-y-auto p-1">
                {detectedKanjiList.map((item, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      if (onInspectKanji) {
                        onInspectKanji(item.char);
                        onClose();
                      }
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white dark:bg-[#131c2e] hover:bg-teal-50 dark:hover:bg-teal-950/60 border border-slate-200 dark:border-slate-700/80 hover:border-teal-400 rounded-xl transition-all cursor-pointer shadow-2xs group"
                    title={
                      showHanViet && item.hanViet
                        ? t('tools:scanner.chipTitleHv', { char: item.char, hanViet: item.hanViet })
                        : t('tools:scanner.chipTitle', { char: item.char })
                    }
                  >
                    <span className="font-kanji font-bold text-base text-slate-900 dark:text-slate-100 group-hover:text-teal-700">
                      {item.char}
                    </span>
                    {showHanViet && item.hanViet && (
                      <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 group-hover:bg-teal-100 group-hover:text-teal-800 px-1.5 py-0.5 rounded">
                        {item.hanViet}
                      </span>
                    )}
                  </button>
                ))}
              </div>

              {/* Action Buttons */}
              <div className="pt-2 border-t border-slate-200/80 dark:border-slate-700/80 flex flex-col sm:flex-row items-center gap-2">
                {/* Apply to Main Input */}
                <button
                  type="button"
                  onClick={() => {
                    onApplyToInput(kanjiString);
                    onClose();
                  }}
                  className="w-full sm:flex-1 py-2.5 px-4 bg-teal-700 hover:bg-teal-800 text-white font-bold text-xs rounded-xl shadow-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <FileText className="w-4 h-4" />
                  <span>{t('tools:scanner.applyToInputBtn', { count: detectedKanjiList.length })}</span>
                </button>

                {/* Apply to Search Box */}
                <button
                  type="button"
                  onClick={() => {
                    onApplyToSearch(kanjiString);
                    onClose();
                  }}
                  className="w-full sm:flex-1 py-2.5 px-4 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold text-xs rounded-xl border border-slate-200 dark:border-slate-700/80 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Search className="w-4 h-4 text-teal-600" />
                  <span>{t('tools:scanner.applyToSearchBtn')}</span>
                </button>

                {/* Copy String */}
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(kanjiString);
                    setCopiedAll(true);
                    setTimeout(() => setCopiedAll(false), 1500);
                  }}
                  className="w-full sm:w-auto p-2.5 text-xs text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white bg-white dark:bg-[#131c2e] hover:bg-slate-50 dark:hover:bg-slate-800/70 rounded-xl border border-slate-200 dark:border-slate-700/80 transition-colors flex items-center justify-center gap-1 cursor-pointer"
                  title={t('tools:scanner.copyStringTitle')}
                >
                  {copiedAll ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                  <span className="sm:hidden">
                    {copiedAll ? t('tools:scanner.copiedShort') : t('tools:scanner.copyStringShort')}
                  </span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

