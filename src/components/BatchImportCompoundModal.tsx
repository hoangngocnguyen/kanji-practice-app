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
import { useLocale } from '../context/LocaleContext';
import { CardStudyMode, FolderKanjiItem } from '../types/deck';
import {
  SAMPLE_COMPOUND_WORDS_JSON,
  SAMPLE_COMPOUND_WORDS_TEXT,
  buildCompoundWordsAiPrompt,
  parseCompoundWordsJson,
  parseCompoundWordsText,
} from '../utils/batchLessonParser';
import { CardStudyModeSelector } from './CardStudyModeSelector';

interface BatchImportCompoundModalProps {
  item: FolderKanjiItem | null;
  onClose: () => void;
}

type ImportTab = 'text' | 'json';

export const BatchImportCompoundModal: React.FC<BatchImportCompoundModalProps> = ({
  item,
  onClose,
}) => {
  const { t } = useTranslation(['srs', 'common']);
  const { showHanViet } = useLocale();
  const { batchAddCompoundWords } = useDecks();

  const [activeTab, setActiveTab] = useState<ImportTab>('text');
  const [textInput, setTextInput] = useState('');
  const [jsonInput, setJsonInput] = useState('');
  const [defaultCardMode, setDefaultCardMode] = useState<CardStudyMode>('one-way');
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const parsed = useMemo(() => {
    if (activeTab === 'text') {
      return parseCompoundWordsText(textInput);
    }
    return parseCompoundWordsJson(jsonInput);
  }, [activeTab, textInput, jsonInput]);

  const existingWords = useMemo(() => {
    if (!item) return new Set<string>();
    return new Set((item.compoundWords || []).map((cw) => cw.word.trim()));
  }, [item]);

  const previewStats = useMemo(() => {
    let newCount = 0;
    let duplicateCount = 0;
    let updateExamplesCount = 0;
    for (const w of parsed.words) {
      if (existingWords.has(w.word.trim())) {
        duplicateCount += 1;
        if (w.examples && w.examples.length > 0) {
          updateExamplesCount += 1;
        }
      } else {
        newCount += 1;
      }
    }
    return { newCount, duplicateCount, updateExamplesCount };
  }, [parsed.words, existingWords]);

  if (!item) return null;

  const handleClose = () => {
    setSuccessMsg(null);
    setSubmitError(null);
    onClose();
  };

  const handleDownloadSampleJson = () => {
    const jsonStr = JSON.stringify(SAMPLE_COMPOUND_WORDS_JSON, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `compounds-${item.kanji}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(buildCompoundWordsAiPrompt(item.kanji));
      setCopiedPrompt(true);
      setTimeout(() => setCopiedPrompt(false), 2000);
    } catch {
      setSubmitError(t('batchCompoundModal.copyError'));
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

  const handleSubmit = () => {
    if (previewStats.newCount === 0 && previewStats.updateExamplesCount === 0) return;
    const added = batchAddCompoundWords(item.id, parsed.words, defaultCardMode);
    if (added > 0 && previewStats.updateExamplesCount > 0) {
      setSuccessMsg(
        t('batchCompoundModal.addedWithExamples', { added, kanji: item.kanji })
      );
    } else if (added > 0) {
      setSuccessMsg(t('batchCompoundModal.addedOnly', { added, kanji: item.kanji }));
    } else {
      setSuccessMsg(t('batchCompoundModal.updatedExamplesOnly', { kanji: item.kanji }));
    }
    setTimeout(() => {
      setTextInput('');
      setJsonInput('');
      setSuccessMsg(null);
      onClose();
    }, 850);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/45 backdrop-blur-[1px]"
      onClick={handleClose}
    >
      <div
        className="bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200 dark:border-slate-700/80 shadow-xl w-full max-w-xl max-h-[90vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <ListPlus className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0" />
              <span className="truncate">
                <Trans
                  i18nKey="batchCompoundModal.title"
                  ns="srs"
                  values={{
                    kanji: item.kanji,
                    hv: showHanViet && item.hanViet ? ` (${item.hanViet})` : '',
                  }}
                  components={{ char: <span className="font-kanji text-teal-800 dark:text-teal-300" /> }}
                />
              </span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {t('batchCompoundModal.subtitle')}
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
              <span>{t('batchCompoundModal.tabText')}</span>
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
              <span>{t('batchCompoundModal.tabJson')}</span>
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="px-5 py-4 overflow-y-auto space-y-3.5 flex-1">
          <div className="pb-2.5 border-b border-slate-100 dark:border-slate-800">
            <CardStudyModeSelector
              value={defaultCardMode}
              onChange={setDefaultCardMode}
              label={t('batchCompoundModal.cardModeLabel')}
            />
          </div>

          {activeTab === 'text' ? (
            <div className="space-y-2.5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-slate-50 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700/80 rounded-xl px-3.5 py-2.5">
                <div className="text-xs text-slate-600 dark:text-slate-300 space-y-0.5">
                  <div>
                    {t('batchCompoundModal.syntaxLabel')}{' '}
                    <code className="font-mono font-semibold text-teal-800 dark:text-teal-300">
                      {t('batchCompoundModal.syntaxPattern')}
                    </code>
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    <Trans
                      i18nKey="batchCompoundModal.syntaxHelp"
                      ns="srs"
                      components={{ mono: <code className="font-mono" /> }}
                    />
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setTextInput(SAMPLE_COMPOUND_WORDS_TEXT)}
                  className="px-2.5 py-1.5 text-xs font-semibold text-teal-800 dark:text-teal-300 bg-white dark:bg-[#131c2e] hover:bg-teal-50 dark:hover:bg-teal-950/60 border border-teal-200 dark:border-teal-800/70 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 self-start sm:self-center"
                >
                  {t('batchCompoundModal.insertSample')}
                </button>
              </div>

              <textarea
                value={textInput}
                onChange={(e) => {
                  setTextInput(e.target.value);
                  setSubmitError(null);
                  setSuccessMsg(null);
                }}
                rows={6}
                placeholder={SAMPLE_COMPOUND_WORDS_TEXT}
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
                  <span>{t('batchCompoundModal.downloadSampleJson')}</span>
                </button>

                <button
                  type="button"
                  onClick={handleCopyPrompt}
                  className="px-3 py-1.5 text-xs font-semibold text-teal-800 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/50 border border-teal-200 dark:border-teal-800/70 rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer"
                >
                  {copiedPrompt ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                      <span>{t('batchCompoundModal.copiedPrompt')}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
                      <span>{t('batchCompoundModal.copyPrompt')}</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700/80 rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer ml-auto"
                >
                  <Upload className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
                  <span>{t('batchCompoundModal.chooseJsonFile')}</span>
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
                rows={6}
                placeholder={JSON.stringify(SAMPLE_COMPOUND_WORDS_JSON, null, 2)}
                className="w-full p-3 text-xs font-mono bg-slate-50 dark:bg-slate-900 focus:bg-white dark:focus:bg-slate-900 border border-slate-200 dark:border-slate-700/80 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-700 transition-all leading-relaxed"
              />
            </div>
          )}

          {parsed.errors.length > 0 && (
            <div className="p-3 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 rounded-xl text-xs text-amber-900 dark:text-amber-200 space-y-1">
              <div className="font-semibold flex items-center gap-1.5">
                <AlertCircle className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400 shrink-0" />
                <span>{t('batchCompoundModal.syntaxNoticeCount', { count: parsed.errors.length })}</span>
              </div>
              <ul className="list-disc pl-5 space-y-0.5 text-[11px]">
                {parsed.errors.slice(0, 4).map((err, i) => (
                  <li key={i}>{err}</li>
                ))}
              </ul>
            </div>
          )}

          {parsed.words.length > 0 && (
            <div className="border border-slate-200 dark:border-slate-700/80 rounded-xl overflow-hidden">
              <div className="px-3.5 py-2 bg-slate-50 dark:bg-slate-900 border-b border-slate-200/80 dark:border-slate-700/80 flex items-center justify-between flex-wrap gap-2 text-xs">
                <span className="font-semibold text-slate-700 dark:text-slate-200">{t('batchCompoundModal.previewTitle')}</span>
                <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300 tabular-nums">
                  <span>
                    <Trans
                      i18nKey="batchCompoundModal.previewNew"
                      ns="srs"
                      values={{ count: previewStats.newCount }}
                      components={{ bold: <strong className="text-teal-700 dark:text-teal-400" /> }}
                    />
                  </span>
                  {previewStats.duplicateCount > 0 && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="text-slate-500 dark:text-slate-400">
                        {t('batchCompoundModal.previewDuplicate', { count: previewStats.duplicateCount })}
                        {previewStats.updateExamplesCount > 0
                          ? t('batchCompoundModal.previewWithExamples', { count: previewStats.updateExamplesCount })
                          : t('batchCompoundModal.previewSkipped')}
                      </span>
                    </>
                  )}
                </div>
              </div>

              <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-40 overflow-y-auto bg-white dark:bg-[#131c2e]">
                {parsed.words.map((cw) => {
                  const isDup = existingWords.has(cw.word.trim());
                  const hasEx = (cw.examples?.length || 0) > 0;
                  const effectiveMode = cw.cardMode ?? defaultCardMode;
                  return (
                    <div
                      key={cw.word}
                      className={`px-3.5 py-2 flex items-center justify-between gap-3 text-xs ${
                        isDup && !hasEx ? 'opacity-55' : ''
                      }`}
                    >
                      <div className="flex items-center flex-wrap gap-2.5 min-w-0">
                        <span className="font-kanji font-bold text-sm text-teal-900 dark:text-teal-200">
                          {cw.word}
                        </span>
                        {cw.reading && (
                          <span className="font-mono text-slate-600 dark:text-slate-300">{cw.reading}</span>
                        )}
                        {showHanViet && cw.hanViet && (
                          <span className="font-semibold text-slate-800 dark:text-slate-100">{cw.hanViet}</span>
                        )}
                        <span className="text-slate-600 dark:text-slate-300">{cw.meaning}</span>
                        {effectiveMode === 'both' && !isDup && (
                          <span className="text-[11px] font-semibold text-teal-700 dark:text-teal-400">
                            {t('batchCompoundModal.twoWayTag')}
                          </span>
                        )}
                        {hasEx && (
                          <span className="text-[11px] font-medium text-teal-700 dark:text-teal-400">
                            {t('batchCompoundModal.exampleCountTag', { count: cw.examples!.length })}
                          </span>
                        )}
                      </div>
                      <span
                        className={`text-[11px] font-semibold shrink-0 ${
                          isDup
                            ? hasEx
                              ? 'text-amber-700 dark:text-amber-300'
                              : 'text-slate-400'
                            : 'text-teal-700 dark:text-teal-400'
                        }`}
                      >
                        {isDup ? (hasEx ? t('batchCompoundModal.statusUpdateEx') : t('batchCompoundModal.statusExists')) : t('batchCompoundModal.statusNew')}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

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
            className="px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-[#131c2e] hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700/80 rounded-xl transition-colors cursor-pointer"
          >
            {t('common:cancel')}
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={
              (previewStats.newCount === 0 && previewStats.updateExamplesCount === 0) ||
              !!successMsg
            }
            className="px-4 py-2 text-xs font-bold text-white bg-teal-700 hover:bg-teal-800 disabled:bg-slate-200 dark:disabled:bg-slate-800 disabled:text-slate-400 dark:disabled:text-slate-500 rounded-xl transition-colors cursor-pointer disabled:cursor-not-allowed flex items-center gap-1.5"
          >
            <ListPlus className="w-4 h-4" />
            <span>
              {previewStats.newCount > 0
                ? t('batchCompoundModal.submitNew', { count: previewStats.newCount })
                : previewStats.updateExamplesCount > 0
                ? t('batchCompoundModal.submitUpdateEx', { count: previewStats.updateExamplesCount })
                : t('batchCompoundModal.submitDefault')}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
