import React, { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  // [DISABLED] Camera,
  Check,
  CheckCircle2,
  Copy,
  Download,
  FileJson,
  FileText,
  FolderKanban,
  ListPlus,
  Upload,
  X,
} from 'lucide-react';
import { Trans, useTranslation } from 'react-i18next';
import { useVocab } from '../../context/VocabContext';
import { useDecks } from '../../context/DeckContext';
import { useLocale } from '../../context/LocaleContext';
import {
  AI_VOCAB_JSON_PROMPT_TEMPLATE,
  SAMPLE_VOCAB_JSON,
  parseVocabJson,
  parseVocabQuickText,
} from '../../utils/vocabParser';
import type { CardStudyMode } from '../../types/deck';
import { CardStudyModeSelector } from '../CardStudyModeSelector';
// [DISABLED] import { TextbookScanPanel } from './TextbookScanPanel';

interface VocabBatchImportModalProps {
  isOpen: boolean;
  folderId: string;
  folderName: string;
  onClose: () => void;
}

type ImportTab = 'json' | 'text' | 'kanji'; // [DISABLED] | 'scan'

export const VocabBatchImportModal: React.FC<VocabBatchImportModalProps> = ({
  isOpen,
  folderId,
  folderName,
  onClose,
}) => {
  const { t } = useTranslation(['vocab', 'common']);
  const { isEn } = useLocale();
  const { cards, batchImportVocabToFolder, importCompoundWordsFromKanjiItems } = useVocab();
  const {
    folders: kanjiFolders,
    getFolderPath: getKanjiFolderPath,
    getItemsForFolderRecursive,
  } = useDecks();

  const [activeTab, setActiveTab] = useState<ImportTab>('json');
  const [jsonInput, setJsonInput] = useState('');
  const [textInput, setTextInput] = useState('');
  const [selectedKanjiFolderId, setSelectedKanjiFolderId] = useState<string>('');
  const [defaultCardMode, setDefaultCardMode] = useState<CardStudyMode>('one-way');
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const parsed = useMemo(() => {
    if (activeTab === 'json') return parseVocabJson(jsonInput);
    if (activeTab === 'text') return parseVocabQuickText(textInput);
    return { items: [], errors: [] };
  }, [activeTab, jsonInput, textInput]);

  const existingWordsMap = useMemo(() => {
    const map = new Map<string, Set<string>>();
    for (const c of cards) {
      if (c.folderId !== folderId) continue;
      map.set(
        c.word.trim(),
        new Set((c.examples || []).map((ex) => ex.jp.trim()))
      );
    }
    return map;
  }, [cards, folderId]);

  const previewStats = useMemo(() => {
    let newWords = 0;
    let mergeWords = 0;
    let totalExamples = 0;

    for (const item of parsed.items) {
      totalExamples += item.examples.length;
      if (existingWordsMap.has(item.word.trim())) {
        mergeWords += 1;
      } else {
        newWords += 1;
      }
    }

    return { newWords, mergeWords, totalExamples };
  }, [parsed.items, existingWordsMap]);

  const kanjiFolderOptions = useMemo(() => {
    return kanjiFolders
      .map((f) => {
        const pathLabel = getKanjiFolderPath(f.id)
          .map((p) => p.name)
          .join(' › ');
        const items = getItemsForFolderRecursive(f.id);
        const compoundCount = items.reduce(
          (sum, it) => sum + (it.compoundWords?.length || 0),
          0
        );
        return { folder: f, pathLabel, compoundCount };
      })
      .filter((x) => x.compoundCount > 0);
  }, [kanjiFolders, getKanjiFolderPath, getItemsForFolderRecursive]);

  const selectedKanjiCompoundCount = useMemo(() => {
    if (!selectedKanjiFolderId) return 0;
    return getItemsForFolderRecursive(selectedKanjiFolderId).reduce(
      (sum, it) => sum + (it.compoundWords?.length || 0),
      0
    );
  }, [selectedKanjiFolderId, getItemsForFolderRecursive]);

  if (!isOpen) return null;

  const handleClose = () => {
    setFeedback(null);
    onClose();
  };

  const handleCopyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(AI_VOCAB_JSON_PROMPT_TEMPLATE);
      setCopiedPrompt(true);
      window.setTimeout(() => setCopiedPrompt(false), 2000);
    } catch {
      setFeedback({ type: 'error', message: t('batchImport.copyPromptError') });
    }
  };

  const handleDownloadSampleJson = () => {
    const jsonStr = JSON.stringify(SAMPLE_VOCAB_JSON, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'vocab-lesson-sample.json';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(url), 1500);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setJsonInput(reader.result);
        setFeedback(null);
      }
    };
    reader.readAsText(file, 'utf-8');
    e.target.value = '';
  };

  const handleSubmit = () => {
    setFeedback(null);

    if (activeTab === 'kanji') {
      if (!selectedKanjiFolderId) {
        setFeedback({ type: 'error', message: t('batchImport.selectKanjiFolderError') });
        return;
      }
      const sourceItems = getItemsForFolderRecursive(selectedKanjiFolderId);
      const res = importCompoundWordsFromKanjiItems(folderId, sourceItems, defaultCardMode);
      setFeedback({
        type: 'success',
        message: t('batchImport.kanjiImportSuccess', {
          added: res.addedWords,
          merged: res.mergedWords,
          examples: res.addedExamples,
        }),
      });
      return;
    }

    if (parsed.items.length === 0) {
      setFeedback({
        type: 'error',
        message: parsed.errors[0] || t('batchImport.noValidDataError'),
      });
      return;
    }

    const res = batchImportVocabToFolder(folderId, parsed.items, defaultCardMode);
    if (activeTab === 'json') setJsonInput('');
    else setTextInput('');

    setFeedback({
      type: 'success',
      message: t('batchImport.importSuccess', {
        added: res.addedWords,
        merged: res.mergedWords,
        examples: res.addedExamples,
        folder: folderName,
      }),
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 backdrop-blur-xs p-2.5 sm:p-4 overflow-hidden overscroll-contain"
      onClick={handleClose}
    >
      <div
        className="bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200 dark:border-slate-700/80 shadow-2xl w-full max-w-3xl max-h-[92dvh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="shrink-0 px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800/70 flex items-center justify-center shrink-0">
              <ListPlus className="w-4 h-4 text-teal-700 dark:text-teal-400" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100 truncate">
                {t('batchImport.title')}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                <Trans
                  i18nKey="batchImport.destFolder"
                  ns="vocab"
                  values={{ name: folderName }}
                  components={{ bold: <strong className="text-slate-700 dark:text-slate-200" /> }}
                />
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label={t('common:close')}
            className="w-9 h-9 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mode Tabs */}
        <div className="shrink-0 px-5 pt-3 pb-2 bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-700/80">
          <div className="grid grid-cols-3 p-1 bg-slate-200/70 dark:bg-slate-700 rounded-xl gap-1">
            <button
              type="button"
              onClick={() => {
                setActiveTab('json');
                setFeedback(null);
              }}
              className={`py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap ${
                activeTab === 'json'
                  ? 'bg-white dark:bg-[#131c2e] text-teal-800 dark:text-teal-300 shadow-2xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <FileJson className="w-3.5 h-3.5 shrink-0" />
              <span>{t('batchImport.tabJson')}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('text');
                setFeedback(null);
              }}
              className={`py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap ${
                activeTab === 'text'
                  ? 'bg-white dark:bg-[#131c2e] text-teal-800 dark:text-teal-300 shadow-2xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <FileText className="w-3.5 h-3.5 shrink-0" />
              <span>{t('batchImport.tabText')}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('kanji');
                setFeedback(null);
              }}
              className={`py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap ${
                activeTab === 'kanji'
                  ? 'bg-white dark:bg-[#131c2e] text-teal-800 dark:text-teal-300 shadow-2xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <FolderKanban className="w-3.5 h-3.5 shrink-0" />
              <span>{t('batchImport.tabKanji')}</span>
            </button>
            {/* [DISABLED]
            <button
              type="button"
              onClick={() => {
                setActiveTab('scan');
                setFeedback(null);
              }}
              className={`py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap ${
                activeTab === 'scan'
                  ? 'bg-white dark:bg-[#131c2e] text-indigo-800 dark:text-indigo-300 shadow-2xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Camera className="w-3.5 h-3.5 shrink-0" />
              <span>Chụp trang sách AI</span>
            </button>
            */}
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-5 space-y-4">
          <div className="pb-2.5 border-b border-slate-100 dark:border-slate-800">
            <CardStudyModeSelector
              value={defaultCardMode}
              onChange={setDefaultCardMode}
              label={t('batchImport.cardModeLabel')}
            />
          </div>

          {activeTab === 'json' && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700/80 rounded-xl inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
                    <span>{t('batchImport.chooseJsonFile')}</span>
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".json,application/json"
                    onChange={handleFileChange}
                    className="hidden"
                  />

                  <button
                    type="button"
                    onClick={handleDownloadSampleJson}
                    className="px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700/80 rounded-xl inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
                    <span>{t('batchImport.downloadSample')}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setJsonInput(JSON.stringify(SAMPLE_VOCAB_JSON, null, 2))}
                    className="px-3 py-1.5 text-xs font-semibold text-teal-800 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/50 border border-teal-200 dark:border-teal-800/70 rounded-xl cursor-pointer"
                  >
                    {t('batchImport.fillSample')}
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleCopyPrompt}
                  className="px-3 py-1.5 text-xs font-semibold text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 border border-amber-200 dark:border-amber-800/70 rounded-xl inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {copiedPrompt ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      <span>{t('batchImport.copiedPrompt')}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-amber-600" />
                      <span>{t('batchImport.copyPrompt')}</span>
                    </>
                  )}
                </button>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                  <Trans
                    i18nKey="batchImport.jsonInstruction"
                    ns="vocab"
                    components={{
                      cloze: (
                        <code className="px-1 py-0.5 bg-slate-100 dark:bg-slate-800 rounded text-teal-800 dark:text-teal-300">
                          {isEn ? '{{c1::target word}}' : '{{c1::từ cần đoán}}'}
                        </code>
                      ),
                    }}
                  />
                </label>
                <textarea
                  rows={8}
                  value={jsonInput}
                  onChange={(e) => {
                    setJsonInput(e.target.value);
                    setFeedback(null);
                  }}
                  placeholder={
                    isEn
                      ? '{ "items": [ { "word": "図書館", "reading": "としょかん", "meaning": "Library", "examples": [...] } ] }'
                      : '{ "items": [ { "word": "図書館", "reading": "としょかん", "meaning": "Thư viện", "examples": [...] } ] }'
                  }
                  className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50 dark:bg-slate-900 focus:bg-white dark:focus:bg-slate-900 font-mono text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-700"
                />
              </div>
            </>
          )}

          {activeTab === 'text' && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  <Trans
                    i18nKey="batchImport.quickInstruction"
                    ns="vocab"
                    components={{
                      code: (
                        <code className="px-1.5 py-0.5 bg-slate-100 dark:bg-slate-800 rounded text-slate-800 dark:text-slate-100" />
                      ),
                    }}
                  />
                </p>
                <button
                  type="button"
                  onClick={() => setTextInput(t('batchImport.sampleQuickText'))}
                  className="px-3 py-1.5 text-xs font-semibold text-teal-800 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/50 border border-teal-200 dark:border-teal-800/70 rounded-xl cursor-pointer"
                >
                  {t('batchImport.fillQuickSample')}
                </button>
              </div>

              <textarea
                rows={8}
                value={textInput}
                onChange={(e) => {
                  setTextInput(e.target.value);
                  setFeedback(null);
                }}
                placeholder={t('batchImport.quickPlaceholder')}
                className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50 dark:bg-slate-900 focus:bg-white dark:focus:bg-slate-900 text-xs sm:text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-700"
              />
            </>
          )}

          {activeTab === 'kanji' && (
            <div className="space-y-3">
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                <Trans
                  i18nKey="batchImport.kanjiHelpDesc"
                  ns="vocab"
                  components={{ bold: <strong className="text-slate-800 dark:text-slate-100" /> }}
                />
              </p>

              {kanjiFolderOptions.length === 0 ? (
                <div className="p-6 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 text-center text-xs text-slate-500 dark:text-slate-400">
                  {t('batchImport.noKanjiFolders')}
                </div>
              ) : (
                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                    {t('batchImport.selectSourceKanji')}
                  </label>
                  <select
                    value={selectedKanjiFolderId}
                    onChange={(e) => setSelectedKanjiFolderId(e.target.value)}
                    className="w-full h-11 px-3 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50 dark:bg-slate-900 focus:bg-white dark:focus:bg-slate-900 text-xs sm:text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:border-teal-700"
                  >
                    <option value="">{t('batchImport.selectSourcePlaceholder')}</option>
                    {kanjiFolderOptions.map(({ folder, pathLabel, compoundCount }) => (
                      <option key={folder.id} value={folder.id}>
                        {t('batchImport.kanjiOptionLabel', { path: pathLabel, count: compoundCount })}
                      </option>
                    ))}
                  </select>

                  {selectedKanjiFolderId && (
                    <div className="px-3.5 py-2.5 rounded-xl bg-teal-50/70 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800/70 text-xs text-teal-900 dark:text-teal-200 tabular-nums">
                      <Trans
                        i18nKey="batchImport.kanjiCopySummary"
                        ns="vocab"
                        values={{ count: selectedKanjiCompoundCount, folder: folderName }}
                        components={{ bold: <strong /> }}
                      />
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* [DISABLED]
          {activeTab === 'scan' && (
            <TextbookScanPanel
              isActive={isOpen && activeTab === 'scan'}
              targetFolderId={folderId}
              targetFolderName={folderName}
            />
          )}
          */}

          {/* Live Validation & Preview */}
          {(activeTab === 'json' || activeTab === 'text') && parsed.errors.length > 0 && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/45 border border-rose-200 dark:border-rose-800/70 text-xs text-rose-800 dark:text-rose-300 space-y-1">
              <div className="font-bold flex items-center gap-1.5">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{t('batchImport.formatErrorsCount', { count: parsed.errors.length })}</span>
              </div>
              <ul className="list-disc pl-5 space-y-0.5">
                {parsed.errors.slice(0, 4).map((err, i) => (
                  <li key={i}>{err}</li>
                ))}
              </ul>
            </div>
          )}

          {(activeTab === 'json' || activeTab === 'text') && parsed.items.length > 0 && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-900 p-3.5 space-y-2.5">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-700 dark:text-slate-200 tabular-nums">
                <span>
                  {t('batchImport.validCount')}{' '}
                  <strong className="text-slate-900 dark:text-slate-100">{parsed.items.length}</strong>{' '}
                  {t('batchImport.wordsUnit')}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {t('batchImport.newWords')}{' '}
                  <strong className="text-teal-700 dark:text-teal-400">{previewStats.newWords}</strong>
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {t('batchImport.mergeExamples')}{' '}
                  <strong className="text-slate-900 dark:text-slate-100">{previewStats.mergeWords}</strong>
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {t('batchImport.examplesLabel')}{' '}
                  <strong className="text-slate-900 dark:text-slate-100">{previewStats.totalExamples}</strong>
                </span>
              </div>

              <div className="max-h-40 overflow-y-auto divide-y divide-slate-200/80 dark:divide-slate-700/80 bg-white dark:bg-[#131c2e] rounded-lg border border-slate-200 dark:border-slate-700/80">
                {parsed.items.slice(0, 20).map((it, idx) => {
                  const effectiveMode = it.cardMode ?? defaultCardMode;
                  return (
                    <div
                      key={`${it.word}-${idx}`}
                      className="px-3 py-2 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0 flex-1">
                        <span className="font-kanji font-bold text-slate-900 dark:text-slate-100 mr-2">{it.word}</span>
                        {it.reading && (
                          <span className="font-kanji text-teal-700 dark:text-teal-400 mr-2">({it.reading})</span>
                        )}
                        <span className="text-slate-600 dark:text-slate-300">{it.meaning}</span>
                      </div>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400 shrink-0 tabular-nums">
                        {effectiveMode === 'both' ? t('batchImport.twoWayShort') : ''}
                        {t('batchImport.exampleCountShort', { count: it.examples.length })}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {feedback && (
            <div
              className={`px-3.5 py-2.5 rounded-xl border text-xs font-medium flex items-center gap-2 ${
                feedback.type === 'success'
                  ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800/70 text-emerald-800 dark:text-emerald-300'
                  : 'bg-rose-50 dark:bg-rose-950/45 border-rose-200 dark:border-rose-800/70 text-rose-800 dark:text-rose-300'
              }`}
            >
              {feedback.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-600 dark:text-rose-400" />
              )}
              <span>{feedback.message}</span>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="shrink-0 px-5 py-3.5 bg-slate-50 dark:bg-slate-900 border-t border-slate-200 dark:border-slate-700/80 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={handleClose}
            className="px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-[#131c2e] hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700/80 rounded-xl cursor-pointer"
          >
            {t('common:close')}
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            className="px-4 py-2 text-xs font-bold text-white bg-teal-700 hover:bg-teal-800 rounded-xl inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Copy className="w-3.5 h-3.5 hidden" />
            <ListPlus className="w-3.5 h-3.5" />
            <span>
              {activeTab === 'kanji'
                ? t('batchImport.submitKanji')
                : parsed.items.length > 0
                ? t('batchImport.submitCount', { count: parsed.items.length })
                : t('batchImport.submitDefault')}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
