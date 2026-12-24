import React, { useState, useEffect, useMemo } from 'react';
import {
  Languages,
  Copy,
  Check,
  Volume2,
  RefreshCw,
  Trash2,
  AlertCircle,
  ScanSearch,
  BookmarkPlus,
  CheckCircle2,
  Lock,
  BookOpen,
} from 'lucide-react';
import { useKanji } from '../context/KanjiContext';
import { useAuth } from '../context/AuthContext';
import { useVocab } from '../context/VocabContext';
import {
  analyzeJapaneseGrammarWithAi,
  GrammarAnalysisResult,
  GrammarTokenItem,
  translateWithDetails,
  TranslationEngine,
} from '../utils/translation';
import { speakJapanese } from '../utils/speech';
import { formatUserError } from '../utils/errorFormatter';
import { InteractiveKanjiText } from './vocab/InteractiveKanjiText';

export const TranslationView: React.FC = () => {
  const { inputText, setInputText } = useKanji();
  const { user, openAuthModal } = useAuth();
  const { folders, cards, addCard, getFolderPath } = useVocab();

  const [engine, setEngine] = useState<TranslationEngine>('google');
  const [isTranslating, setIsTranslating] = useState<boolean>(false);
  const [translatedText, setTranslatedText] = useState<string>('');
  const [sourceName, setSourceName] = useState<string>('Google Dịch');
  const [copied, setCopied] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // AI Grammar Analysis state
  const [isAnalyzingGrammar, setIsAnalyzingGrammar] = useState<boolean>(false);
  const [grammarAnalysis, setGrammarAnalysis] = useState<GrammarAnalysisResult | null>(null);
  const [grammarAnalyzedSource, setGrammarAnalyzedSource] = useState<string>('');
  const [grammarError, setGrammarError] = useState<string | null>(null);
  const [guestPromptVisible, setGuestPromptVisible] = useState<boolean>(false);
  const [selectedFolderId, setSelectedFolderId] = useState<string>('');
  const [savedTokensMap, setSavedTokensMap] = useState<Record<string, 'created' | 'merged'>>({});

  const folderOptions = useMemo(() => {
    return folders.map((f) => ({
      id: f.id,
      label: getFolderPath(f.id)
        .map((p) => p.name)
        .join(' › '),
    }));
  }, [folders, getFolderPath]);

  useEffect(() => {
    if (!selectedFolderId && folderOptions.length > 0) {
      setSelectedFolderId(folderOptions[0].id);
    } else if (
      selectedFolderId &&
      folderOptions.length > 0 &&
      !folderOptions.some((f) => f.id === selectedFolderId)
    ) {
      setSelectedFolderId(folderOptions[0].id);
    }
  }, [folderOptions, selectedFolderId]);

  const existingWordsInFolder = useMemo(() => {
    const set = new Set<string>();
    if (!selectedFolderId) return set;
    for (const c of cards) {
      if (c.folderId === selectedFolderId) {
        set.add(c.word.trim());
      }
    }
    return set;
  }, [cards, selectedFolderId]);

  const handleTranslate = async (overrideEngine?: TranslationEngine) => {
    if (!inputText.trim()) return;
    const targetEngine = overrideEngine || engine;
    if (targetEngine === 'gemini' && !user) {
      setGuestPromptVisible(true);
      openAuthModal('login');
      return;
    }
    setIsTranslating(true);
    setError(null);
    setGuestPromptVisible(false);
    try {
      const res = await translateWithDetails(inputText, targetEngine);
      setTranslatedText(res.text);
      setSourceName(res.source);
    } catch (err: unknown) {
      setError(formatUserError(err, 'Không thể kết nối máy chủ dịch thuật lúc này.'));
    } finally {
      setIsTranslating(false);
    }
  };

  useEffect(() => {
    if (inputText.trim() && !translatedText && !isTranslating) {
      handleTranslate();
    }
  }, [inputText]);

  useEffect(() => {
    if (grammarAnalyzedSource && inputText.trim() !== grammarAnalyzedSource) {
      setSavedTokensMap({});
    }
  }, [inputText, grammarAnalyzedSource]);

  const handleAnalyzeGrammar = async () => {
    const trimmed = inputText.trim();
    if (!trimmed) return;
    if (!user) {
      setGuestPromptVisible(true);
      openAuthModal('login');
      return;
    }

    setGuestPromptVisible(false);
    setGrammarError(null);
    setIsAnalyzingGrammar(true);
    try {
      const analysis = await analyzeJapaneseGrammarWithAi(trimmed);
      setGrammarAnalysis(analysis);
      setGrammarAnalyzedSource(trimmed);
      setSavedTokensMap({});
    } catch (err: unknown) {
      setGrammarError(
        formatUserError(err, 'Không thể phân tích ngữ pháp lúc này. Vui lòng thử lại sau.')
      );
    } finally {
      setIsAnalyzingGrammar(false);
    }
  };

  const handleSaveTokenToVocab = (tok: GrammarTokenItem, idx: number) => {
    if (!selectedFolderId) return;
    const wordToSave = (tok.baseForm || tok.surface).trim();
    if (!wordToSave) return;

    const noteParts: string[] = [];
    if (tok.conjugation && tok.conjugation !== 'Từ gốc') {
      noteParts.push(`Thể trong câu: ${tok.surface} (${tok.conjugation})`);
    }

    const res = addCard(selectedFolderId, {
      word: wordToSave,
      reading: tok.reading.trim(),
      meaning: tok.meaning.trim(),
      partOfSpeech: tok.partOfSpeech.trim() || undefined,
      hanViet: tok.hanViet?.trim() || undefined,
      note: noteParts.join(' · ') || undefined,
      examples: inputText.trim()
        ? [
            {
              jp: inputText.trim(),
              vi:
                grammarAnalysis?.naturalTranslation ||
                translatedText ||
                tok.meaning.trim(),
            },
          ]
        : [],
    });

    if (res.card) {
      const key = `${idx}-${wordToSave}`;
      setSavedTokensMap((prev) => ({
        ...prev,
        [key]: res.created ? 'created' : 'merged',
      }));
    }
  };

  const handleCopy = async () => {
    if (!translatedText) return;
    try {
      await navigator.clipboard.writeText(translatedText);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {}
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Header Banner */}
      <div className="bg-white dark:bg-[#131c2e] rounded-xl sm:rounded-2xl border border-slate-200/90 dark:border-slate-700/80 shadow-xs p-5 sm:p-6 space-y-2">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
              <Languages className="w-5 h-5 text-teal-700 dark:text-teal-400 shrink-0" />
              <span>Dịch câu song ngữ &amp; Ngữ pháp AI</span>
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              Dịch nhanh Google Dịch, dịch ngữ cảnh Gemini AI và mổ xẻ ngữ pháp · chia thể từng từ.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
            {/* Translation Engine Picker */}
            <div className="inline-flex p-1 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700/80 rounded-xl text-xs font-semibold items-center">
              <button
                type="button"
                onClick={() => {
                  setEngine('google');
                  if (inputText.trim()) handleTranslate('google');
                }}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                  engine === 'google'
                    ? 'bg-teal-700 text-white shadow-2xs font-bold'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Google Dịch
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!user) {
                    setGuestPromptVisible(true);
                    openAuthModal('login');
                    return;
                  }
                  setEngine('gemini');
                  if (inputText.trim()) handleTranslate('gemini');
                }}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer whitespace-nowrap shrink-0 inline-flex items-center gap-1 ${
                  engine === 'gemini'
                    ? 'bg-indigo-700 text-white shadow-2xs font-bold'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {!user && <Lock className="w-3 h-3 opacity-70" />}
                <span>Gemini AI</span>
              </button>
            </div>
          </div>
        </div>

        {guestPromptVisible && !user && (
          <div className="mt-2 px-3.5 py-2.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/45 border border-indigo-200 dark:border-indigo-800/70 text-xs text-indigo-900 dark:text-indigo-200 flex flex-wrap items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 font-medium">
              <Lock className="w-3.5 h-3.5 text-indigo-700 dark:text-indigo-300 shrink-0" />
              <span>Các tính năng AI (Gemini Dịch ngữ cảnh &amp; Phân tích ngữ pháp) chỉ mở cho thành viên đã đăng nhập.</span>
            </span>
            <button
              type="button"
              onClick={() => openAuthModal('login')}
              className="px-3 py-1.5 rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white font-bold cursor-pointer whitespace-nowrap shrink-0"
            >
              Đăng nhập ngay
            </button>
          </div>
        )}
      </div>

      {/* Input / Output Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
        {/* Japanese Source */}
        <div className="bg-white dark:bg-[#131c2e] rounded-xl sm:rounded-2xl border border-slate-200/90 dark:border-slate-700/80 shadow-xs p-4 sm:p-5 flex flex-col justify-between space-y-3">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2 text-xs">
            <div className="flex items-center gap-2 font-bold text-slate-700 dark:text-slate-200">
              <span className="w-2 h-2 rounded-full bg-teal-600" />
              <span>Câu tiếng Nhật</span>
            </div>
            <div className="flex items-center gap-2">
              {inputText.trim() && (
                <button
                  type="button"
                  onClick={() => speakJapanese(inputText)}
                  className="p-1.5 text-slate-500 dark:text-slate-400 hover:text-teal-700 dark:hover:text-teal-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg cursor-pointer"
                  title="Phát âm tiếng Nhật"
                >
                  <Volume2 className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setInputText('');
                  setTranslatedText('');
                  setGrammarAnalysis(null);
                  setGrammarError(null);
                }}
                disabled={!inputText}
                className="text-slate-400 hover:text-rose-600 disabled:opacity-30 cursor-pointer p-1 rounded-lg"
                title="Xóa trắng"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>

          <textarea
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            maxLength={2000}
            placeholder="Nhập hoặc dán câu tiếng Nhật vào đây để dịch nghĩa hoặc phân tích ngữ pháp..."
            rows={6}
            className="w-full p-3.5 bg-slate-50/70 dark:bg-slate-900 focus:bg-white dark:focus:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700/80 focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-700 text-sm font-kanji text-slate-800 dark:text-slate-100 resize-y leading-relaxed"
          />

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400 pt-1">
            <span className="tabular-nums">
              {inputText.length}/{engine === 'gemini' ? 1500 : 2000} ký tự
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleAnalyzeGrammar}
                disabled={!inputText.trim() || isAnalyzingGrammar}
                className="px-3.5 py-2 bg-indigo-700 hover:bg-indigo-800 disabled:bg-slate-200 dark:disabled:bg-slate-800 disabled:text-slate-400 dark:disabled:text-slate-500 text-white font-bold rounded-xl transition-all cursor-pointer disabled:cursor-not-allowed inline-flex items-center gap-1.5 shadow-2xs whitespace-nowrap shrink-0"
                title={
                  user
                    ? 'Mổ xẻ ngữ pháp, thể chia động từ và lưu từ mới'
                    : 'Đăng nhập để phân tích ngữ pháp bằng AI'
                }
              >
                {isAnalyzingGrammar ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                ) : !user ? (
                  <Lock className="w-3.5 h-3.5" />
                ) : (
                  <ScanSearch className="w-3.5 h-3.5" />
                )}
                <span>
                  {isAnalyzingGrammar ? 'Đang phân tích...' : 'Phân tích ngữ pháp AI'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => handleTranslate()}
                disabled={!inputText.trim() || isTranslating}
                className="px-4 py-2 bg-teal-700 hover:bg-teal-800 disabled:bg-slate-200 dark:disabled:bg-slate-800 disabled:text-slate-400 dark:disabled:text-slate-500 text-white font-bold rounded-xl transition-all cursor-pointer disabled:cursor-not-allowed flex items-center gap-1.5 shadow-2xs active:scale-95 whitespace-nowrap shrink-0"
              >
                {isTranslating ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Languages className="w-3.5 h-3.5" />
                )}
                <span>{isTranslating ? 'Đang dịch...' : 'Dịch ngay'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Vietnamese Target */}
        <div className="bg-white dark:bg-[#131c2e] rounded-xl sm:rounded-2xl border border-slate-200/90 dark:border-slate-700/80 shadow-xs p-4 sm:p-5 flex flex-col justify-between space-y-3">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2 text-xs">
            <div className="flex items-center gap-2 font-bold text-slate-700 dark:text-slate-200">
              <span className="w-2 h-2 rounded-full bg-emerald-600" />
              <span>Bản dịch Tiếng Việt</span>
              {sourceName && (
                <>
                  <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">·</span>
                  <span className="font-semibold text-emerald-700 dark:text-emerald-400">{sourceName}</span>
                </>
              )}
            </div>

            {translatedText && (
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/50 hover:bg-emerald-100 border border-emerald-200 dark:border-emerald-800/70 rounded-lg cursor-pointer shadow-2xs whitespace-nowrap shrink-0"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Đã sao chép' : 'Sao chép'}</span>
              </button>
            )}
          </div>

          {isTranslating ? (
            <div className="flex items-center justify-center py-16 text-xs text-teal-800 dark:text-teal-300 font-medium gap-2">
              <RefreshCw className="w-5 h-5 animate-spin text-teal-600" />
              <span>Đang dịch câu song ngữ bằng {engine === 'google' ? 'Google Dịch' : 'Gemini AI'}...</span>
            </div>
          ) : translatedText ? (
            <div className="p-3.5 bg-emerald-50/20 dark:bg-emerald-950/50 rounded-2xl border border-emerald-100 text-sm sm:text-base font-semibold text-slate-800 dark:text-slate-100 leading-relaxed min-h-[140px] select-text">
              {translatedText}
            </div>
          ) : (
            <div className="flex items-center justify-center py-16 text-xs text-slate-400">
              Chưa có bản dịch. Hãy bấm &ldquo;Dịch ngay&rdquo; để dịch nội dung.
            </div>
          )}

          <div className="flex items-center justify-between text-xs text-slate-400 pt-1 tabular-nums">
            <span>{translatedText ? `${translatedText.length} ký tự` : ''}</span>
          </div>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-rose-50 dark:bg-rose-950/45 border border-rose-200 dark:border-rose-800/70 rounded-2xl text-xs text-rose-700 dark:text-rose-400 flex items-center gap-2.5">
          <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {grammarError && (
        <div className="p-4 bg-rose-50 dark:bg-rose-950/45 border border-rose-200 dark:border-rose-800/70 rounded-2xl text-xs text-rose-700 dark:text-rose-400 flex items-center gap-2.5">
          <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
          <span>{grammarError}</span>
        </div>
      )}

      {/* AI Grammar & Token Breakdown Skeleton */}
      {isAnalyzingGrammar && (
        <div className="bg-white dark:bg-[#131c2e] rounded-xl sm:rounded-2xl border border-indigo-200/80 dark:border-indigo-800/70 shadow-xs p-5 space-y-4">
          <div className="flex items-center gap-2 text-xs font-bold text-indigo-800 dark:text-indigo-300">
            <RefreshCw className="w-4 h-4 animate-spin text-indigo-700 dark:text-indigo-300" />
            <span>Gemini AI đang phân tích cấu trúc ngữ pháp, chia thể động từ và nghĩa từ vựng...</span>
          </div>
          <div className="space-y-2.5 animate-pulse">
            <div className="h-4 bg-slate-100 dark:bg-slate-800 rounded w-3/4" />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
              <div className="h-24 bg-slate-100 dark:bg-slate-800 rounded-xl" />
              <div className="h-24 bg-slate-100 dark:bg-slate-800 rounded-xl" />
            </div>
          </div>
        </div>
      )}

      {/* AI Grammar & Token Breakdown Panel */}
      {!isAnalyzingGrammar && grammarAnalysis && (
        <div className="bg-white dark:bg-[#131c2e] rounded-xl sm:rounded-2xl border border-slate-200/90 dark:border-slate-700/80 shadow-xs p-5 sm:p-6 space-y-6">
          {/* Panel Header + Folder Target */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
            <div className="space-y-1">
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <ScanSearch className="w-4 h-4 text-indigo-700 dark:text-indigo-300 shrink-0" />
                <span>Mổ xẻ Ngữ pháp &amp; Thể chia AI</span>
              </h3>
              {grammarAnalysis.sentenceSummary && (
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {grammarAnalysis.sentenceSummary}
                </p>
              )}
              {grammarAnalysis.naturalTranslation && (
                <p className="text-xs text-teal-800 dark:text-teal-300 font-semibold">
                  Dịch sát ngữ cảnh: &ldquo;{grammarAnalysis.naturalTranslation}&rdquo;
                </p>
              )}
            </div>

            {folderOptions.length > 0 && (
              <div className="flex items-center gap-2 shrink-0">
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 whitespace-nowrap">
                  Lưu từ vào:
                </label>
                <select
                  value={selectedFolderId}
                  onChange={(e) => setSelectedFolderId(e.target.value)}
                  className="h-9 px-2.5 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-800 dark:text-slate-100 focus:outline-none focus:border-teal-700 max-w-[210px]"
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

          {/* Section 1: Key Grammar Points */}
          {grammarAnalysis.grammarPoints.length > 0 && (
            <div className="space-y-3">
              <div className="text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5 text-indigo-700 dark:text-indigo-300" />
                <span>Cấu trúc ngữ pháp trong câu ({grammarAnalysis.grammarPoints.length})</span>
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-700/80 rounded-xl bg-slate-50/40 dark:bg-slate-900">
                {grammarAnalysis.grammarPoints.map((gp, idx) => (
                  <div key={`${gp.pattern}-${idx}`} className="p-3.5 sm:p-4 space-y-1">
                    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                      <span className="font-kanji text-sm sm:text-base font-bold text-indigo-800 dark:text-indigo-300">
                        {gp.pattern}
                      </span>
                      <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                        · {gp.jlptLevel}
                      </span>
                      {gp.usage && (
                        <span className="text-xs text-slate-600 dark:text-slate-300 font-mono">
                          · {gp.usage}
                        </span>
                      )}
                    </div>
                    <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                      {gp.explanation}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Section 2: Token & Conjugation Cards */}
          {grammarAnalysis.tokens.length > 0 && (
            <div className="space-y-3">
              <div className="text-xs font-bold text-slate-700 dark:text-slate-200 tabular-nums">
                Chi tiết từng từ &amp; Thể chia ({grammarAnalysis.tokens.length} thành phần)
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {grammarAnalysis.tokens.map((tok, idx) => {
                  const baseWord = (tok.baseForm || tok.surface).trim();
                  const saveKey = `${idx}-${baseWord}`;
                  const saveStatus = savedTokensMap[saveKey];
                  const alreadyInFolder = existingWordsInFolder.has(baseWord);

                  return (
                    <div
                      key={`${tok.surface}-${idx}`}
                      className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#131c2e] hover:border-slate-300 dark:hover:border-slate-600 transition-colors flex flex-col justify-between gap-2.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 space-y-0.5">
                          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                            <span className="font-kanji text-base font-bold text-slate-900 dark:text-slate-100">
                              <InteractiveKanjiText
                                text={tok.surface}
                                stripCloze={false}
                                kanjiClassName="hover:text-teal-700 dark:hover:text-teal-300 hover:bg-teal-50 dark:hover:bg-teal-950/60 rounded px-0.5 transition-colors cursor-pointer underline decoration-teal-300/70 underline-offset-4"
                              />
                            </span>
                            {tok.baseForm && tok.baseForm !== tok.surface && (
                              <span className="font-kanji text-xs font-semibold text-teal-800 dark:text-teal-300">
                                →{' '}
                                <InteractiveKanjiText
                                  text={tok.baseForm}
                                  stripCloze={false}
                                  kanjiClassName="hover:text-teal-700 dark:hover:text-teal-300 hover:bg-teal-50 dark:hover:bg-teal-950/60 rounded px-0.5 transition-colors cursor-pointer underline decoration-teal-300/70 underline-offset-2"
                                />
                              </span>
                            )}
                            {tok.reading && (
                              <span className="font-kanji text-xs text-slate-500 dark:text-slate-400">
                                ({tok.reading})
                              </span>
                            )}
                          </div>

                          <div className="text-[11px] text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-x-1.5">
                            <span className="font-semibold text-slate-700 dark:text-slate-200">{tok.partOfSpeech}</span>
                            {tok.conjugation && tok.conjugation !== 'Từ gốc' && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="text-indigo-700 dark:text-indigo-300 font-medium">{tok.conjugation}</span>
                              </>
                            )}
                            {tok.hanViet && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="uppercase font-semibold text-teal-700 dark:text-teal-400">
                                  {tok.hanViet}
                                </span>
                              </>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => speakJapanese(tok.reading || tok.surface)}
                            className="p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:text-teal-700 dark:hover:text-teal-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                            title="Nghe phát âm"
                          >
                            <Volume2 className="w-3.5 h-3.5" />
                          </button>

                          {selectedFolderId && (
                            <button
                              type="button"
                              onClick={() => handleSaveTokenToVocab(tok, idx)}
                              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 ${
                                saveStatus
                                  ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/70'
                                  : alreadyInFolder
                                  ? 'bg-slate-50 dark:bg-slate-900 hover:bg-teal-50 dark:hover:bg-teal-950/60 text-slate-600 dark:text-slate-300 hover:text-teal-800 dark:hover:text-teal-300 border-slate-200 dark:border-slate-700/80'
                                  : 'bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/50 text-teal-800 dark:text-teal-300 border-teal-200 dark:border-teal-800/70'
                              }`}
                              title={
                                alreadyInFolder
                                  ? 'Từ này đã có trong thư mục — bấm để gộp thêm câu ví dụ hiện tại'
                                  : 'Lưu từ này kèm câu ví dụ vào Kho từ vựng'
                              }
                            >
                              {saveStatus ? (
                                <>
                                  <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                                  <span>{saveStatus === 'created' ? 'Đã lưu' : 'Đã gộp'}</span>
                                </>
                              ) : (
                                <>
                                  <BookmarkPlus className="w-3 h-3" />
                                  <span>{alreadyInFolder ? 'Gộp ví dụ' : 'Lưu vào kho'}</span>
                                </>
                              )}
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="text-xs sm:text-sm font-medium text-slate-800 dark:text-slate-100 leading-snug pt-1 border-t border-slate-100 dark:border-slate-800">
                        {tok.meaning}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
