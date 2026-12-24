import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  Download,
  ListPlus,
  Lock,
  LogIn,
  RefreshCw,
  ScanText,
  Trash2,
  Volume2,
} from 'lucide-react';
import { Trans, useTranslation } from 'react-i18next';
import { useAuth } from '../../context/AuthContext';
import { useVocab } from '../../context/VocabContext';
import { CardStudyMode } from '../../types/deck';
import { compressImageForAiScan, CompressedScanImage } from '../../utils/imageCompress';
import { scanTextbookPageWithAi, TextbookScanVocabItem } from '../../utils/translation';
import { speakJapanese } from '../../utils/speech';
import { formatUserError } from '../../utils/errorFormatter';
import { CardStudyModeSelector } from '../CardStudyModeSelector';

interface TextbookScanPanelProps {
  isActive?: boolean;
  targetFolderId?: string;
  targetFolderName?: string;
  onImportSuccess?: (summary: string) => void;
}

export const TextbookScanPanel: React.FC<TextbookScanPanelProps> = ({
  isActive = true,
  targetFolderId,
  targetFolderName,
  onImportSuccess,
}) => {
  const { t } = useTranslation(['vocab', 'common']);
  const { user, openAuthModal } = useAuth();
  const { folders, getFolderPath, batchImportVocabToFolder } = useVocab();

  const [preparedImage, setPreparedImage] = useState<CompressedScanImage | null>(null);
  const [hint, setHint] = useState('');
  const [isPreparing, setIsPreparing] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [pageSummary, setPageSummary] = useState('');
  const [items, setItems] = useState<TextbookScanVocabItem[]>([]);
  const [selectedMap, setSelectedMap] = useState<Record<number, boolean>>({});
  const [selectedFolderId, setSelectedFolderId] = useState<string>(targetFolderId || '');
  const [cardMode, setCardMode] = useState<CardStudyMode>('one-way');
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const folderOptions = useMemo(() => {
    return folders.map((f) => ({
      id: f.id,
      label: getFolderPath(f.id)
        .map((p) => p.name)
        .join(' › '),
    }));
  }, [folders, getFolderPath]);

  useEffect(() => {
    if (targetFolderId) {
      setSelectedFolderId(targetFolderId);
      return;
    }
    if (!selectedFolderId && folderOptions.length > 0) {
      setSelectedFolderId(folderOptions[0].id);
    }
  }, [targetFolderId, folderOptions, selectedFolderId]);

  const handleLoadImageFile = useCallback(async (fileOrBlob: File | Blob) => {
    setError(null);
    setSuccessMsg(null);
    setIsPreparing(true);
    try {
      const compressed = await compressImageForAiScan(fileOrBlob);
      setPreparedImage(compressed);
    } catch (err: unknown) {
      setError(formatUserError(err, t('textbookScan.imageError')));
    } finally {
      setIsPreparing(false);
    }
  }, [t]);

  useEffect(() => {
    if (!isActive || !user) return;
    const handlePaste = (e: ClipboardEvent) => {
      const clipItems = e.clipboardData?.items;
      if (!clipItems) return;
      for (let i = 0; i < clipItems.length; i += 1) {
        if (clipItems[i].type.startsWith('image/')) {
          const blob = clipItems[i].getAsFile();
          if (blob) {
            void handleLoadImageFile(blob);
            break;
          }
        }
      }
    };
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [isActive, user, handleLoadImageFile]);

  const handleScan = async () => {
    if (!user) {
      openAuthModal('login');
      return;
    }
    if (!preparedImage) {
      setError(t('textbookScan.noImageError'));
      return;
    }

    setError(null);
    setSuccessMsg(null);
    setIsScanning(true);
    try {
      const res = await scanTextbookPageWithAi({
        imageBase64: preparedImage.base64,
        mimeType: preparedImage.mimeType,
        hint: hint.trim() || undefined,
      });

      setPageSummary(res.pageSummary || '');
      setItems(res.items);

      const initialSelected: Record<number, boolean> = {};
      res.items.forEach((_, idx) => {
        initialSelected[idx] = true;
      });
      setSelectedMap(initialSelected);

      if (res.items.length === 0) {
        setError(t('textbookScan.noWordsFound'));
      }
    } catch (err: unknown) {
      setError(formatUserError(err, t('textbookScan.scanError')));
    } finally {
      setIsScanning(false);
    }
  };

  const selectedItems = useMemo(
    () =>
      items.filter(
        (it, idx) => Boolean(selectedMap[idx]) && it.word.trim() && it.meaning.trim()
      ),
    [items, selectedMap]
  );

  const handleUpdateField = (
    idx: number,
    field: 'word' | 'reading' | 'meaning' | 'partOfSpeech',
    value: string
  ) => {
    setItems((prev) =>
      prev.map((it, i) => (i === idx ? { ...it, [field]: value } : it))
    );
  };

  const handleRemoveItem = (idx: number) => {
    setItems((prev) => prev.filter((_, i) => i !== idx));
    setSelectedMap((prev) => {
      const next: Record<number, boolean> = {};
      Object.entries(prev).forEach(([k, val]) => {
        const n = Number(k);
        if (n < idx) next[n] = val;
        else if (n > idx) next[n - 1] = val;
      });
      return next;
    });
  };

  const handleToggleAll = () => {
    const allSelected = items.length > 0 && items.every((_, idx) => Boolean(selectedMap[idx]));
    const next: Record<number, boolean> = {};
    items.forEach((_, idx) => {
      next[idx] = !allSelected;
    });
    setSelectedMap(next);
  };

  const handleImportSelected = () => {
    setError(null);
    setSuccessMsg(null);
    const destId = targetFolderId || selectedFolderId;
    if (!destId) {
      setError(t('textbookScan.destError'));
      return;
    }
    if (selectedItems.length === 0) {
      setError(t('textbookScan.minSelectError'));
      return;
    }

    const res = batchImportVocabToFolder(destId, selectedItems, cardMode);
    const destLabel =
      targetFolderName ||
      folderOptions.find((f) => f.id === destId)?.label ||
      t('textbookScan.selectedFolderFallback');

    const msg = t('textbookScan.importSuccess', {
      added: res.addedWords,
      merged: res.mergedWords,
      examples: res.addedExamples,
      dest: destLabel,
    });
    setSuccessMsg(msg);
    onImportSuccess?.(msg);
  };

  const handleDownloadJson = () => {
    if (selectedItems.length === 0) return;
    const json = JSON.stringify({ items: selectedItems }, null, 2);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'ai-textbook-cards.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(() => URL.revokeObjectURL(url), 1500);
  };

  if (!user) {
    return (
      <div className="p-6 sm:p-8 rounded-2xl border border-indigo-200 dark:border-indigo-800/70 bg-indigo-50/50 dark:bg-indigo-950/45 text-center space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-indigo-100 dark:bg-indigo-900/50 text-indigo-700 dark:text-indigo-300 flex items-center justify-center mx-auto">
          <Lock className="w-6 h-6" />
        </div>
        <div className="space-y-1.5 max-w-md mx-auto">
          <h4 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">
            {t('textbookScan.memberTitle')}
          </h4>
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            {t('textbookScan.memberDesc')}
          </p>
        </div>
        <button
          type="button"
          onClick={() => openAuthModal('login')}
          className="px-5 py-2.5 rounded-xl bg-indigo-700 hover:bg-indigo-800 text-white text-xs font-bold cursor-pointer inline-flex items-center gap-1.5 shadow-2xs"
        >
          <LogIn className="w-3.5 h-3.5" />
          <span>{t('textbookScan.unlockBtn')}</span>
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Upload Dropzone */}
      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          const f = e.dataTransfer.files?.[0];
          if (f && f.type.startsWith('image/')) {
            void handleLoadImageFile(f);
          }
        }}
        onClick={() => fileInputRef.current?.click()}
        className={`relative border-2 border-dashed rounded-2xl p-4 sm:p-5 text-center cursor-pointer transition-colors ${
          preparedImage
            ? 'border-indigo-300 dark:border-indigo-700 bg-indigo-50/20 dark:bg-indigo-950/45 hover:bg-indigo-50/40 dark:hover:bg-indigo-950/65'
            : 'border-slate-300 dark:border-slate-600 hover:border-indigo-500 hover:bg-slate-50 dark:hover:bg-slate-800/70'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void handleLoadImageFile(f);
            e.target.value = '';
          }}
        />

        {isPreparing ? (
          <div className="py-4 flex items-center justify-center gap-2 text-xs font-semibold text-indigo-700 dark:text-indigo-300">
            <RefreshCw className="w-4 h-4 animate-spin" />
            <span>{t('textbookScan.compressing')}</span>
          </div>
        ) : preparedImage ? (
          <div className="flex flex-col sm:flex-row items-center gap-4 text-left">
            <div className="w-28 h-28 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#131c2e] shrink-0 flex items-center justify-center">
              <img
                src={preparedImage.previewDataUrl}
                alt={t('textbookScan.previewAlt')}
                className="max-w-full max-h-full object-contain"
              />
            </div>
            <div className="min-w-0 flex-1 space-y-1">
              <div className="text-xs font-bold text-slate-900 dark:text-slate-100">
                {t('textbookScan.imageReady', { width: preparedImage.width, height: preparedImage.height })}
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t('textbookScan.imageReadyHint')}
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-2 py-2">
            <div className="w-11 h-11 mx-auto rounded-2xl bg-indigo-50 dark:bg-indigo-950/45 border border-indigo-200 dark:border-indigo-800/70 text-indigo-700 dark:text-indigo-300 flex items-center justify-center">
              <Camera className="w-5 h-5" />
            </div>
            <div className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100">
              <Trans
                i18nKey="textbookScan.dropPrompt"
                ns="vocab"
                components={{
                  kbd: (
                    <kbd className="px-1.5 py-0.5 bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 rounded text-[11px] font-mono" />
                  ),
                }}
              />
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {t('textbookScan.dropSub')}
            </p>
          </div>
        )}
      </div>

      {/* Hint + Scan Trigger */}
      <div className="flex flex-col sm:flex-row gap-2">
        <input
          type="text"
          value={hint}
          onChange={(e) => setHint(e.target.value)}
          maxLength={120}
          placeholder={t('textbookScan.hintPlaceholder')}
          className="flex-1 h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50 dark:bg-slate-900 focus:bg-white dark:focus:bg-slate-900 text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:border-indigo-600"
        />
        <button
          type="button"
          onClick={handleScan}
          disabled={!preparedImage || isScanning || isPreparing}
          className="h-10 px-4 rounded-xl bg-indigo-700 hover:bg-indigo-800 disabled:bg-slate-200 dark:disabled:bg-slate-800 disabled:text-slate-400 dark:disabled:text-slate-500 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
        >
          {isScanning ? (
            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <ScanText className="w-3.5 h-3.5" />
          )}
          <span>{isScanning ? t('textbookScan.scanningBtn') : t('textbookScan.scanBtn')}</span>
        </button>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/45 border border-rose-200 dark:border-rose-800/70 text-xs text-rose-800 dark:text-rose-300 flex items-start gap-2">
          <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {successMsg && (
        <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800/70 text-xs text-emerald-800 dark:text-emerald-300 flex items-start gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Editable Preview Stage */}
      {items.length > 0 && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/60 dark:bg-slate-900 p-3.5 sm:p-4 space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="space-y-0.5">
              <div className="text-xs font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                <Trans
                  i18nKey="textbookScan.extractedSummary"
                  ns="vocab"
                  values={{ total: items.length, selected: selectedItems.length }}
                  components={{ accent: <span className="text-teal-700 dark:text-teal-400" /> }}
                />
              </div>
              {pageSummary && (
                <p className="text-[11px] text-slate-500 dark:text-slate-400">{pageSummary}</p>
              )}
            </div>

            <button
              type="button"
              onClick={handleToggleAll}
              className="text-xs font-semibold text-teal-700 dark:text-teal-400 hover:text-teal-900 dark:hover:text-teal-200 cursor-pointer"
            >
              {items.every((_, idx) => Boolean(selectedMap[idx]))
                ? t('textbookScan.deselectAll')
                : t('textbookScan.selectAll')}
            </button>
          </div>

          {/* Study Mode + Target Folder (when not locked by modal parent) */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200/80 dark:border-slate-700/80">
            <CardStudyModeSelector
              value={cardMode}
              onChange={setCardMode}
              label={t('textbookScan.cardModeLabel')}
            />

            {!targetFolderId && folderOptions.length > 0 && (
              <div className="flex items-center gap-2">
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 whitespace-nowrap">
                  {t('textbookScan.saveToLabel')}
                </label>
                <select
                  value={selectedFolderId}
                  onChange={(e) => setSelectedFolderId(e.target.value)}
                  className="h-9 px-2.5 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#131c2e] text-xs font-semibold text-slate-800 dark:text-slate-100 max-w-[210px]"
                >
                  {folderOptions.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {/* Editable Items List */}
          <div className="max-h-72 overflow-y-auto space-y-2 pr-0.5">
            {items.map((item, idx) => {
              const checked = Boolean(selectedMap[idx]);
              return (
                <div
                  key={idx}
                  className={`p-3 rounded-xl border transition-colors space-y-2 ${
                    checked
                      ? 'bg-white dark:bg-[#131c2e] border-slate-200 dark:border-slate-700/80'
                      : 'bg-slate-100/70 dark:bg-slate-800 border-slate-200/60 dark:border-slate-700/80 opacity-65'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(e) =>
                        setSelectedMap((prev) => ({ ...prev, [idx]: e.target.checked }))
                      }
                      className="rounded border-slate-300 dark:border-slate-600 text-teal-700 dark:text-teal-400 shrink-0"
                    />
                    <input
                      type="text"
                      value={item.word}
                      onChange={(e) => handleUpdateField(idx, 'word', e.target.value)}
                      placeholder={t('textbookScan.wordPlaceholder')}
                      className="w-28 sm:w-32 px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700/80 text-xs font-kanji font-bold text-slate-900 dark:text-slate-100 bg-slate-50 dark:bg-slate-900 focus:bg-white dark:focus:bg-slate-900 focus:outline-none focus:border-teal-600"
                    />
                    <input
                      type="text"
                      value={item.reading}
                      onChange={(e) => handleUpdateField(idx, 'reading', e.target.value)}
                      placeholder={t('textbookScan.readingPlaceholder')}
                      className="w-28 sm:w-32 px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700/80 text-xs font-kanji text-teal-800 dark:text-teal-300 bg-slate-50 dark:bg-slate-900 focus:bg-white dark:focus:bg-slate-900 focus:outline-none focus:border-teal-600"
                    />
                    <input
                      type="text"
                      value={item.meaning}
                      onChange={(e) => handleUpdateField(idx, 'meaning', e.target.value)}
                      placeholder={t('textbookScan.meaningPlaceholder')}
                      className="flex-1 min-w-0 px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700/80 text-xs text-slate-800 dark:text-slate-100 bg-slate-50 dark:bg-slate-900 focus:bg-white dark:focus:bg-slate-900 focus:outline-none focus:border-teal-600"
                    />
                    <button
                      type="button"
                      onClick={() => speakJapanese(item.reading || item.word)}
                      className="p-1 text-slate-400 hover:text-teal-700 dark:hover:text-teal-300 rounded cursor-pointer shrink-0"
                      title={t('common:listen')}
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemoveItem(idx)}
                      className="p-1 text-slate-400 hover:text-rose-600 rounded cursor-pointer shrink-0"
                      title={t('textbookScan.removeRowTitle')}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {item.examples[0] && (
                    <div className="pl-6 text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                      <span className="font-kanji text-slate-700 dark:text-slate-200">{item.examples[0].jp}</span>
                      {' · '}
                      <span>{item.examples[0].vi}</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Import / Export Actions */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200/80 dark:border-slate-700/80">
            <button
              type="button"
              onClick={handleDownloadJson}
              disabled={selectedItems.length === 0}
              className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#131c2e] hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-45 text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
              <span>{t('textbookScan.downloadJson')}</span>
            </button>

            <button
              type="button"
              onClick={handleImportSelected}
              disabled={selectedItems.length === 0 || !(targetFolderId || selectedFolderId)}
              className="px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:bg-slate-200 dark:disabled:bg-slate-800 disabled:text-slate-400 dark:disabled:text-slate-500 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <ListPlus className="w-3.5 h-3.5" />
              <span>{t('textbookScan.importBtn', { count: selectedItems.length })}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
