import React, { useState, useCallback } from 'react';
import {
  ArrowRightLeft,
  Undo2,
  Redo2,
  Copy,
  Check,
  Trash2,
  ArrowRight,
  BookOpen,
  Volume2
} from 'lucide-react';
import { romajiToKana, kanaToRomaji, hasRomaji } from '../utils/romajiConverter';
import { speakJapanese } from '../utils/speech';
import { useKanji } from '../context/KanjiContext';
import { useNavigate } from 'react-router-dom';
import { Trans, useTranslation } from 'react-i18next';
import { useLocale } from '../context/LocaleContext';

interface ConversionHistoryEntry {
  input: string;
  output: string;
  action: string;
}

export const RomajiConverterView: React.FC = () => {
  const { setInputText } = useKanji();
  const navigate = useNavigate();
  const { t } = useTranslation('tools');
  const { toLocalePath } = useLocale();

  const [inputText, setLocalInputText] = useState<string>('konnichiwa, watashi wa gakusei desu. arigatou gozaimasu!');
  const [outputText, setOutputText] = useState<string>(() => romajiToKana('konnichiwa, watashi wa gakusei desu. arigatou gozaimasu!', 'hiragana'));
  const [copied, setCopied] = useState<boolean>(false);
  const [applied, setApplied] = useState<boolean>(false);

  // Undo / Redo stacks
  const [history, setHistory] = useState<ConversionHistoryEntry[]>([
    {
      input: 'konnichiwa, watashi wa gakusei desu. arigatou gozaimasu!',
      output: romajiToKana('konnichiwa, watashi wa gakusei desu. arigatou gozaimasu!', 'hiragana'),
      action: t('romajiConverter.initAction'),
    },
  ]);
  const [historyIndex, setHistoryIndex] = useState<number>(0);

  const pushState = (newInput: string, newOutput: string, actionName: string) => {
    const trimmed = history.slice(0, historyIndex + 1);
    const newEntry = { input: newInput, output: newOutput, action: actionName };
    setHistory([...trimmed, newEntry]);
    setHistoryIndex(trimmed.length);
  };

  const handleConvertToHiragana = () => {
    if (!inputText.trim()) return;
    const res = romajiToKana(inputText, 'hiragana');
    setOutputText(res);
    pushState(inputText, res, t('romajiConverter.toHiraAction'));
  };

  const handleConvertToKatakana = () => {
    if (!inputText.trim()) return;
    const res = romajiToKana(inputText, 'katakana');
    setOutputText(res);
    pushState(inputText, res, t('romajiConverter.toKataAction'));
  };

  const handleConvertToRomaji = () => {
    if (!outputText.trim()) return;
    const res = kanaToRomaji(outputText);
    setLocalInputText(res);
    pushState(res, outputText, t('romajiConverter.toRomajiAction'));
  };

  const handleSwap = () => {
    const tempInput = inputText;
    const tempOutput = outputText;
    setLocalInputText(tempOutput);
    setOutputText(tempInput);
    pushState(tempOutput, tempInput, t('romajiConverter.swapAction'));
  };

  const handleUndo = useCallback(() => {
    if (historyIndex > 0) {
      const prev = history[historyIndex - 1];
      setLocalInputText(prev.input);
      setOutputText(prev.output);
      setHistoryIndex(historyIndex - 1);
    }
  }, [history, historyIndex]);

  const handleRedo = useCallback(() => {
    if (historyIndex < history.length - 1) {
      const next = history[historyIndex + 1];
      setLocalInputText(next.input);
      setOutputText(next.output);
      setHistoryIndex(historyIndex + 1);
    }
  }, [history, historyIndex]);

  const handleClear = () => {
    setLocalInputText('');
    setOutputText('');
    pushState('', '', t('romajiConverter.clearAction'));
  };

  const handleCopyOutput = async () => {
    if (!outputText.trim()) return;
    try {
      await navigator.clipboard.writeText(outputText);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {}
  };

  const handleApplyToMain = () => {
    if (!outputText.trim()) return;
    setInputText(outputText);
    setApplied(true);
    setTimeout(() => {
      setApplied(false);
      navigate(toLocalePath('/input'));
    }, 600);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Page Header */}
      <div className="bg-white dark:bg-[#131c2e] rounded-xl sm:rounded-2xl border border-slate-200/90 dark:border-slate-700/80 shadow-xs p-5 sm:p-6 space-y-2">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
              <ArrowRightLeft className="w-5 h-5 text-teal-600" />
              <span>{t('romajiConverter.title')}</span>
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              {t('romajiConverter.subtitle')}
            </p>
          </div>

          {/* Undo / Redo controls */}
          <div className="flex items-center gap-1.5 self-start sm:self-auto bg-slate-100 dark:bg-slate-800 p-1 rounded-xl border border-slate-200 dark:border-slate-700/80">
            <button
              type="button"
              onClick={handleUndo}
              disabled={historyIndex <= 0}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white hover:bg-white dark:hover:bg-[#131c2e] disabled:hover:bg-transparent"
              title={t('romajiConverter.undoTitle')}
            >
              <Undo2 className="w-4 h-4 text-teal-700 dark:text-teal-400" />
              <span>{t('romajiConverter.undoBtn')}</span>
            </button>
            <button
              type="button"
              onClick={handleRedo}
              disabled={historyIndex >= history.length - 1}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white hover:bg-white dark:hover:bg-[#131c2e] disabled:hover:bg-transparent"
              title={t('romajiConverter.redoTitle')}
            >
              <Redo2 className="w-4 h-4 text-teal-700 dark:text-teal-400" />
              <span>{t('romajiConverter.redoBtn')}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Converter Dual Pane */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
        {/* Left Pane: Input */}
        <div className="bg-white dark:bg-[#131c2e] rounded-xl sm:rounded-2xl border border-slate-200/90 dark:border-slate-700/80 shadow-xs p-4 sm:p-5 flex flex-col justify-between space-y-3">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2 text-xs">
            <div className="flex items-center gap-2 font-bold text-slate-700 dark:text-slate-200">
              <span className="w-2 h-2 rounded-full bg-teal-600" />
              <span>{t('romajiConverter.inputLabel')}</span>
            </div>
            <button
              type="button"
              onClick={handleClear}
              disabled={!inputText}
              className="text-slate-400 hover:text-rose-600 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed p-1 rounded-lg"
              title={t('romajiConverter.clearTitle')}
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>

          <textarea
            value={inputText}
            onChange={(e) => {
              setLocalInputText(e.target.value);
            }}
            placeholder={t('romajiConverter.inputPlaceholder')}
            rows={7}
            className="w-full p-3.5 bg-slate-50/70 dark:bg-slate-900 focus:bg-white dark:focus:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700/80 focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-700 text-sm font-mono text-slate-800 dark:text-slate-100 resize-y leading-relaxed"
          />

          <div className="flex items-center justify-between text-xs text-slate-400 pt-1">
            <span>{t('romajiConverter.charCount', { count: inputText.length })}</span>
            {hasRomaji(inputText) && (
              <span className="text-teal-700 dark:text-teal-400 font-semibold bg-teal-50 dark:bg-teal-950/60 px-2 py-0.5 rounded-full border border-teal-200 dark:border-teal-800/70">
                {t('romajiConverter.romajiDetected')}
              </span>
            )}
          </div>
        </div>

        {/* Right Pane: Output */}
        <div className="bg-white dark:bg-[#131c2e] rounded-xl sm:rounded-2xl border border-slate-200/90 dark:border-slate-700/80 shadow-xs p-4 sm:p-5 flex flex-col justify-between space-y-3">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2 text-xs">
            <div className="flex items-center gap-2 font-bold text-slate-700 dark:text-slate-200">
              <span className="w-2 h-2 rounded-full bg-emerald-600" />
              <span>{t('romajiConverter.outputLabel')}</span>
            </div>

            <div className="flex items-center gap-1.5">
              {outputText.trim() && (
                <button
                  type="button"
                  onClick={() => speakJapanese(outputText)}
                  className="p-1.5 text-slate-500 dark:text-slate-400 hover:text-teal-700 dark:hover:text-teal-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg cursor-pointer"
                  title={t('romajiConverter.speakTitle')}
                >
                  <Volume2 className="w-4 h-4" />
                </button>
              )}

              <button
                type="button"
                onClick={handleCopyOutput}
                disabled={!outputText.trim()}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-teal-800 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/50 border border-teal-200 dark:border-teal-800/70 rounded-lg cursor-pointer shadow-2xs disabled:opacity-40"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? t('romajiConverter.copied') : t('romajiConverter.copy')}</span>
              </button>
            </div>
          </div>

          <textarea
            value={outputText}
            onChange={(e) => setOutputText(e.target.value)}
            placeholder={t('romajiConverter.outputPlaceholder')}
            rows={7}
            className="w-full p-3.5 bg-emerald-50/20 dark:bg-emerald-950/50 focus:bg-white dark:focus:bg-slate-900 rounded-2xl border border-emerald-200/80 dark:border-emerald-800/70 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 text-sm font-kanji text-slate-900 dark:text-slate-100 resize-y leading-relaxed"
          />

          <div className="flex items-center justify-between text-xs text-slate-400 pt-1">
            <span>{t('romajiConverter.charCount', { count: outputText.length })}</span>
            {outputText.trim() && (
              <button
                type="button"
                onClick={handleApplyToMain}
                className="inline-flex items-center gap-1 text-xs font-bold text-emerald-800 dark:text-emerald-300 hover:text-emerald-900 bg-emerald-50 dark:bg-emerald-950/50 hover:bg-emerald-100 px-2.5 py-1 rounded-xl border border-emerald-200 dark:border-emerald-800/70 cursor-pointer shadow-2xs"
                title={t('romajiConverter.applyTitle')}
              >
                <span>{applied ? t('romajiConverter.appliedBtn') : t('romajiConverter.applyBtn')}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Main Conversion Action Strip */}
      <div className="bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200/90 dark:border-slate-700/80 shadow-2xs p-4 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={handleConvertToHiragana}
          disabled={!inputText.trim()}
          className="px-5 py-2.5 bg-teal-700 hover:bg-teal-800 text-white font-bold text-xs sm:text-[13px] rounded-xl border border-teal-800 shadow-xs transition-all cursor-pointer active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-2"
        >
          <span>{t('romajiConverter.toHiraganaBtn')}</span>
        </button>

        <button
          type="button"
          onClick={handleConvertToKatakana}
          disabled={!inputText.trim()}
          className="px-5 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs sm:text-[13px] rounded-xl border border-emerald-800 shadow-xs transition-all cursor-pointer active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-2"
        >
          <span>{t('romajiConverter.toKatakanaBtn')}</span>
        </button>

        <button
          type="button"
          onClick={handleSwap}
          disabled={!inputText.trim() && !outputText.trim()}
          className="px-4 py-2.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs sm:text-[13px] rounded-xl border border-slate-200 dark:border-slate-700/80 transition-all cursor-pointer active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1.5"
          title={t('romajiConverter.swapTitle')}
        >
          <ArrowRightLeft className="w-4 h-4 text-slate-600 dark:text-slate-300" />
          <span>{t('romajiConverter.swapBtn')}</span>
        </button>

        <button
          type="button"
          onClick={handleConvertToRomaji}
          disabled={!outputText.trim()}
          className="px-4 py-2.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs sm:text-[13px] rounded-xl border border-slate-200 dark:border-slate-700/80 transition-all cursor-pointer active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1.5"
          title={t('romajiConverter.kanaToRomajiTitle')}
        >
          <span>{t('romajiConverter.kanaToRomajiBtn')}</span>
        </button>
      </div>

      {/* Guide Note Box */}
      <div className="bg-slate-50/80 dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-700/80 p-4 text-xs text-slate-600 dark:text-slate-300 space-y-1.5">
        <div className="flex items-center gap-2 font-bold text-slate-800 dark:text-slate-100">
          <BookOpen className="w-4 h-4 text-teal-700 dark:text-teal-400" />
          <span>{t('romajiConverter.guideTitle')}</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1 text-slate-600 dark:text-slate-300">
          <div>
            <Trans
              ns="tools"
              i18nKey="romajiConverter.ruleSokuon"
              components={{
                code: (
                  <code className="bg-white dark:bg-[#131c2e] px-1 py-0.5 rounded border border-slate-200 dark:border-slate-700/80 text-teal-900 dark:text-teal-200 font-mono" />
                ),
              }}
            />
          </div>
          <div>
            <Trans
              ns="tools"
              i18nKey="romajiConverter.ruleYoon"
              components={{
                code: (
                  <code className="bg-white dark:bg-[#131c2e] px-1 py-0.5 rounded border border-slate-200 dark:border-slate-700/80 text-teal-900 dark:text-teal-200 font-mono" />
                ),
              }}
            />
          </div>
          <div>
            <Trans
              ns="tools"
              i18nKey="romajiConverter.ruleN"
              components={{
                code: (
                  <code className="bg-white dark:bg-[#131c2e] px-1 py-0.5 rounded border border-slate-200 dark:border-slate-700/80 text-teal-900 dark:text-teal-200 font-mono" />
                ),
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
