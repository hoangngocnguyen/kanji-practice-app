import React, { useMemo, useRef, useState } from 'react';
import {
  X,
  FileText,
  FileJson,
  Download,
  Copy,
  Check,
  Upload,
  AlertCircle,
  CheckCircle2,
  ListPlus,
} from 'lucide-react';
import { Trans, useTranslation } from 'react-i18next';
import { useDecks } from '../context/DeckContext';
import {
  AI_JSON_PROMPT_TEMPLATE,
  SAMPLE_MINIMAL_JSON,
  SAMPLE_QUICK_TEXT,
  parseMinimalJsonLesson,
  parseQuickTextLesson,
} from '../utils/batchLessonParser';
import type { CardStudyMode } from '../types/deck';
import { CardStudyModeSelector } from './CardStudyModeSelector';

interface BatchImportLessonModalProps {
  isOpen: boolean;
  folderId: string;
  folderName: string;
  onClose: () => void;
}

type ImportTab = 'text' | 'json';

export const BatchImportLessonModal: React.FC<BatchImportLessonModalProps> = ({
  isOpen,
  folderId,
  folderName,
  onClose,
}) => {
  const { t } = useTranslation(['srs', 'common']);
  const { items, batchImportItemsToFolder } = useDecks();

  const [activeTab, setActiveTab] = useState<ImportTab>('text');
  const [textInput, setTextInput] = useState('');
  const [jsonInput, setJsonInput] = useState('');
  const [defaultCardMode, setDefaultCardMode] = useState<CardStudyMode>('one-way');
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const parsed = useMemo(() => {
    if (activeTab === 'text') {
      return parseQuickTextLesson(textInput);
    }
    return parseMinimalJsonLesson(jsonInput);
  }, [activeTab, textInput, jsonInput]);

  const existingByKanji = useMemo(() => {
    const map = new Map<string, Set<string>>();
    for (const item of items) {
      if (item.folderId !== folderId) continue;
      map.set(
        item.kanji,
        new Set((item.compoundWords || []).map((cw) => cw.word.trim()))
      );
    }
    return map;
  }, [items, folderId]);

  const previewStats = useMemo(() => {
    let newKanji = 0;
    let mergeKanji = 0;
    let newCompoundWords = 0;
    let totalExamples = 0;

    for (const entry of parsed.items) {
      totalExamples += entry.examples?.length || 0;
      for (const cw of entry.compoundWords) {
        totalExamples += cw.examples?.length || 0;
      }

      const existingWords = existingByKanji.get(entry.kanji);
      if (!existingWords) {
        newKanji += 1;
        newCompoundWords += entry.compoundWords.length;
      } else {
        mergeKanji += 1;
        for (const cw of entry.compoundWords) {
          if (!existingWords.has(cw.word.trim())) {
            newCompoundWords += 1;
          }
        }
      }
    }

    return { newKanji, mergeKanji, newCompoundWords, totalExamples };
  }, [parsed.items, existingByKanji]);

  if (!isOpen) return null;

  const handleClose = () => {
    if (isSubmitting) return;
    setSuccessMsg(null);
    setSubmitError(null);
    onClose();
  };

  const handleDownloadSampleJson = () => {
    const jsonStr = JSON.stringify(SAMPLE_MINIMAL_JSON, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'kanji-lesson-sample.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(AI_JSON_PROMPT_TEMPLATE);
      setCopiedPrompt(true);
      setTimeout(() => setCopiedPrompt(false), 2000);
    } catch {
      setSubmitError(t('batchLessonModal.copyError'));
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setJsonInput(reader.result);
        setSubmitError(null);
        setSuccessMsg(null);
      }
    };
    reader.readAsText(file, 'utf-8');
    e.target.value = '';
  };

  const handleSubmit = async () => {
    if (parsed.items.length === 0 || isSubmitting) return;
    setIsSubmitting(true);
    setSubmitError(null);
    setSuccessMsg(null);

    try {
      const result = await batchImportItemsToFolder(folderId, parsed.items, defaultCardMode);
      const exNote =
        result.addedExamples && result.addedExamples > 0
          ? t('batchLessonModal.importSuccessExNote', { count: result.addedExamples })
          : '';
      setSuccessMsg(
        t('batchLessonModal.importSuccess', {
          addedKanji: result.addedKanji,
          mergedKanji: result.mergedKanji,
          addedCompounds: result.addedCompoundWords,
          exNote,
        })
      );
      setTimeout(() => {
        setTextInput('');
        setJsonInput('');
        setSuccessMsg(null);
        onClose();
      }, 950);
    } catch {
      setSubmitError(t('batchLessonModal.importError'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const previewSlice = parsed.items.slice(0, 12);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/45 backdrop-blur-[1px]"
      onClick={handleClose}
    >
      <div
        className="bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200 dark:border-slate-700/80 shadow-xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <ListPlus className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0" />
              <span className="truncate">{t('batchLessonModal.title')}</span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
              <Trans
                i18nKey="batchLessonModal.subtitle"
                ns="srs"
                values={{ name: folderName }}
                components={{ bold: <span className="font-semibold text-slate-700 dark:text-slate-200" /> }}
              />
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer shrink-0"
            aria-label={t('common:close')}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Segmented Tabs */}
        <div className="px-5 pt-3">
          <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
            <button
              type="button"
              onClick={() => {
                setActiveTab('text');
                setSubmitError(null);
              }}
              className={`py-2 px-3 text-xs font-semibold rounded-lg transition-colors flex items-center justify-center gap-1.5 cursor-pointer ${
                activeTab === 'text'
                  ? 'bg-white dark:bg-[#131c2e] text-slate-900 dark:text-slate-100 shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <FileText className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
              <span>{t('batchLessonModal.tabText')}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('json');
                setSubmitError(null);
              }}
              className={`py-2 px-3 text-xs font-semibold rounded-lg transition-colors flex items-center justify-center gap-1.5 cursor-pointer ${
                activeTab === 'json'
                  ? 'bg-white dark:bg-[#131c2e] text-slate-900 dark:text-slate-100 shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <FileJson className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
              <span>{t('batchLessonModal.tabJson')}</span>
            </button>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="px-5 py-4 overflow-y-auto space-y-3.5 flex-1">
          <div className="pb-2.5 border-b border-slate-100 dark:border-slate-800">
            <CardStudyModeSelector
              value={defaultCardMode}
              onChange={setDefaultCardMode}
              label={t('batchLessonModal.cardModeLabel')}
            />
          </div>

          {activeTab === 'text' ? (
            <div className="space-y-2.5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-slate-50 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700/80 rounded-xl px-3.5 py-2.5">
                <div className="text-xs text-slate-600 dark:text-slate-300 space-y-0.5">
                  <div>
                    {t('batchLessonModal.syntaxLabel')}{' '}
                    <code className="font-mono font-semibold text-teal-800 dark:text-teal-300">
                      {t('batchLessonModal.syntaxPattern')}
                    </code>
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    <Trans
                      i18nKey="batchLessonModal.syntaxHelp"
                      ns="srs"
                      components={{ mono: <code className="font-mono" /> }}
                    />
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setTextInput(SAMPLE_QUICK_TEXT)}
                  className="px-2.5 py-1.5 text-xs font-semibold text-teal-800 dark:text-teal-300 bg-white dark:bg-[#131c2e] hover:bg-teal-50 dark:hover:bg-teal-950/60 border border-teal-200 dark:border-teal-800/70 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 self-start sm:self-center"
                >
                  {t('batchLessonModal.insertSample')}
                </button>
              </div>

              <textarea
                value={textInput}
                onChange={(e) => {
                  setTextInput(e.target.value);
                  setSubmitError(null);
                  setSuccessMsg(null);
                }}
                rows={7}
                placeholder={SAMPLE_QUICK_TEXT}
                className="w-full p-3 text-xs font-mono bg-slate-50 dark:bg-slate-900 focus:bg-white dark:focus:bg-slate-900 border border-slate-200 dark:border-slate-700/80 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-700 transition-all leading-relaxed"
              />
            </div>
          ) : (
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleDownloadSampleJson}
                  className="px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700/80 rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
                  <span>{t('batchLessonModal.downloadSampleJson')}</span>
                </button>

                <button
                  type="button"
                  onClick={handleCopyPrompt}
                  className="px-3 py-1.5 text-xs font-semibold text-teal-800 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/50 border border-teal-200 dark:border-teal-800/70 rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer"
                >
                  {copiedPrompt ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                      <span>{t('batchLessonModal.copiedPrompt')}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
                      <span>{t('batchLessonModal.copyPrompt')}</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700/80 rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer ml-auto"
                >
                  <Upload className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
                  <span>{t('batchLessonModal.chooseJsonFile')}</span>
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json,application/json"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </div>

              <textarea
                value={jsonInput}
                onChange={(e) => {
                  setJsonInput(e.target.value);
                  setSubmitError(null);
                  setSuccessMsg(null);
                }}
                rows={7}
                placeholder={JSON.stringify(SAMPLE_MINIMAL_JSON, null, 2)}
                className="w-full p-3 text-xs font-mono bg-slate-50 dark:bg-slate-900 focus:bg-white dark:focus:bg-slate-900 border border-slate-200 dark:border-slate-700/80 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-700 transition-all leading-relaxed"
              />
            </div>
          )}

          {/* Parse Errors */}
          {parsed.errors.length > 0 && (
            <div className="p-3 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 rounded-xl text-xs text-amber-900 dark:text-amber-200 space-y-1">
              <div className="font-semibold flex items-center gap-1.5">
                <AlertCircle className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400 shrink-0" />
                <span>{t('batchLessonModal.syntaxNoticeCount', { count: parsed.errors.length })}</span>
              </div>
              <ul className="list-disc pl-5 space-y-0.5 text-[11px]">
                {parsed.errors.slice(0, 4).map((err, i) => (
                  <li key={i}>{err}</li>
                ))}
                {parsed.errors.length > 4 && (
                  <li>{t('batchLessonModal.moreErrorLines', { count: parsed.errors.length - 4 })}</li>
                )}
              </ul>
            </div>
          )}

          {/* Live Preview */}
          {parsed.items.length > 0 && (
            <div className="border border-slate-200 dark:border-slate-700/80 rounded-xl overflow-hidden">
              <div className="px-3.5 py-2 bg-slate-50 dark:bg-slate-900 border-b border-slate-200/80 dark:border-slate-700/80 flex items-center justify-between flex-wrap gap-2 text-xs">
                <span className="font-semibold text-slate-700 dark:text-slate-200">{t('batchLessonModal.previewTitle')}</span>
                <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300 tabular-nums">
                  <span>
                    <Trans
                      i18nKey="batchLessonModal.previewNewKanji"
                      ns="srs"
                      values={{ count: previewStats.newKanji }}
                      components={{ bold: <strong className="text-teal-700 dark:text-teal-400" /> }}
                    />
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    <Trans
                      i18nKey="batchLessonModal.previewMergeKanji"
                      ns="srs"
                      values={{ count: previewStats.mergeKanji }}
                      components={{ bold: <strong className="text-slate-900 dark:text-slate-100" /> }}
                    />
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    <Trans
                      i18nKey="batchLessonModal.previewNewCompounds"
                      ns="srs"
                      values={{ count: previewStats.newCompoundWords }}
                      components={{ bold: <strong className="text-teal-700 dark:text-teal-400" /> }}
                    />
                  </span>
                  {previewStats.totalExamples > 0 && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>
                        <Trans
                          i18nKey="batchLessonModal.previewExamples"
                          ns="srs"
                          values={{ count: previewStats.totalExamples }}
                          components={{ bold: <strong className="text-teal-700 dark:text-teal-400" /> }}
                        />
                      </span>
                    </>
                  )}
                </div>
              </div>

              <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-44 overflow-y-auto bg-white dark:bg-[#131c2e]">
                {previewSlice.map((entry) => {
                  const isMerge = existingByKanji.has(entry.kanji);
                  const effectiveMode = entry.cardMode ?? defaultCardMode;
                  const entryExCount =
                    (entry.examples?.length || 0) +
                    entry.compoundWords.reduce(
                      (sum, cw) => sum + (cw.examples?.length || 0),
                      0
                    );
                  return (
                    <div
                      key={entry.kanji}
                      className="px-3.5 py-2 flex items-start gap-3 text-xs"
                    >
                      <span className="w-8 h-8 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 flex items-center justify-center font-kanji font-bold text-base text-slate-900 dark:text-slate-100 shrink-0">
                        {entry.kanji}
                      </span>
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="flex items-center gap-2">
                          <span
                            className={`text-[11px] font-semibold ${
                              isMerge ? 'text-amber-700' : 'text-teal-700 dark:text-teal-400'
                            }`}
                          >
                            {isMerge ? t('batchLessonModal.statusMerge') : t('batchLessonModal.statusNew')}
                          </span>
                          <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
                            ·
                          </span>
                          <span className="text-slate-500 dark:text-slate-400 tabular-nums">
                            {t('batchLessonModal.compoundCount', { count: entry.compoundWords.length })}
                          </span>
                          {effectiveMode === 'both' && (
                            <>
                              <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
                                ·
                              </span>
                              <span className="text-teal-700 dark:text-teal-400 font-semibold">{t('batchLessonModal.twoWay')}</span>
                            </>
                          )}
                          {entryExCount > 0 && (
                            <>
                              <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
                                ·
                              </span>
                              <span className="text-teal-700 dark:text-teal-400 font-medium tabular-nums">
                                {t('batchLessonModal.exampleCount', { count: entryExCount })}
                              </span>
                            </>
                          )}
                        </div>
                        {entry.compoundWords.length > 0 && (
                          <p className="text-[11px] text-slate-600 dark:text-slate-300 truncate">
                            {entry.compoundWords
                              .map((cw) => `${cw.word} (${cw.meaning})`)
                              .join(' · ')}
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
                {parsed.items.length > previewSlice.length && (
                  <div className="px-3.5 py-2 text-[11px] text-slate-500 dark:text-slate-400 text-center bg-slate-50/50 dark:bg-slate-900">
                    {t('batchLessonModal.moreKanjiPreview', { count: parsed.items.length - previewSlice.length })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Feedback */}
          {submitError && (
            <div className="p-3 bg-rose-50 dark:bg-rose-950/45 border border-rose-200 dark:border-rose-800/70 rounded-xl text-xs text-rose-800 dark:text-rose-300 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{submitError}</span>
            </div>
          )}

          {successMsg && (
            <div className="p-3 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800/70 rounded-xl text-xs text-emerald-800 dark:text-emerald-300 font-medium flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-700 dark:text-emerald-400" />
              <span>{successMsg}</span>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={handleClose}
            disabled={isSubmitting}
            className="px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-[#131c2e] hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700/80 rounded-xl transition-colors cursor-pointer disabled:opacity-50"
          >
            {t('common:cancel')}
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={parsed.items.length === 0 || isSubmitting || !!successMsg}
            className="px-4 py-2 text-xs font-bold text-white bg-teal-700 hover:bg-teal-800 disabled:bg-slate-200 dark:disabled:bg-slate-800 disabled:text-slate-400 dark:disabled:text-slate-500 rounded-xl transition-colors cursor-pointer disabled:cursor-not-allowed flex items-center gap-1.5"
          >
            <ListPlus className="w-4 h-4" />
            <span>
              {isSubmitting
                ? t('batchLessonModal.importing')
                : parsed.items.length > 0
                ? t('batchLessonModal.submitCount', { count: parsed.items.length })
                : t('batchLessonModal.submitDefault')}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
