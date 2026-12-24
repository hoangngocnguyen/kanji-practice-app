import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  Copy,
  Eye,
  EyeOff,
  Languages,
  Plus,
  Square,
  Trash2,
  Volume2,
} from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Trans, useTranslation } from 'react-i18next';
import { useLocale } from '../context/LocaleContext';
import { useKanji } from '../context/KanjiContext';
import { useDecks } from '../context/DeckContext';
import { useVocab } from '../context/VocabContext';
import { japaneseToFullRomaji, japaneseToRomajiPairs } from '../utils/romajiConverter';
import { speakJapanese, stopJapaneseSpeech } from '../utils/speech';
import {
  computeSrsReaderStats,
  READER_SAMPLE_PASSAGES,
  ReaderFuriganaMode,
  ReaderToken,
  tokenizeJapaneseForSrsReader,
} from '../utils/srsReader';
import { extractUniqueHanChars, isHanKanjiChar } from '../utils/vocabKanjiUtils';
import { InteractiveKanjiText } from './vocab/InteractiveKanjiText';
import { getPrimaryEnglishMeaningSync, preloadEnglishMeanings } from '../services/kanjiEnService';

type ReaderTab = 'srs-reader' | 'romaji';
const PLAYBACK_RATES = [0.75, 0.85, 1.0, 1.2] as const;

export const RomajiReaderView: React.FC = () => {
  const { inputText, setInputText, openKanjiPracticeModal } = useKanji();
  const { items: kanjiDeckItems } = useDecks();
  const { folders: vocabFolders, cards: vocabCards, addCard } = useVocab();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { t } = useTranslation('tools');
  const { isEn, showHanViet, toLocalePath } = useLocale();

  const initialTab: ReaderTab =
    searchParams.get('tab') === 'romaji' ? 'romaji' : 'srs-reader';
  const [activeTab, setActiveTab] = useState<ReaderTab>(initialTab);
  const [copied, setCopied] = useState<boolean>(false);
  const [fontSize, setFontSize] = useState<'sm' | 'md' | 'lg'>('md');

  // SRS Reader preferences & interactive state
  const [furiganaMode, setFuriganaMode] = useState<ReaderFuriganaMode>('smart');
  const [speechRate, setSpeechRate] = useState<number>(0.85);
  const [speakingSentenceId, setSpeakingSentenceId] = useState<string | null>(null);
  const [selectedToken, setSelectedToken] = useState<ReaderToken | null>(null);
  const [peekTokenId, setPeekTokenId] = useState<string | null>(null);
  const [targetFolderId, setTargetFolderId] = useState<string>(() => vocabFolders[0]?.id || '');
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);
  const [activeTranslationHint, setActiveTranslationHint] = useState<string | null>(null);
  const [, setEnReadyTick] = useState(0);

  useEffect(() => {
    if (!isEn) return;
    let active = true;
    preloadEnglishMeanings()
      .then(() => {
        if (active) setEnReadyTick((v) => v + 1);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [isEn]);

  useEffect(() => {
    if (!targetFolderId && vocabFolders.length > 0) {
      setTargetFolderId(vocabFolders[0].id);
    }
  }, [targetFolderId, vocabFolders]);

  useEffect(() => {
    return () => {
      stopJapaneseSpeech();
    };
  }, []);

  const getSampleTitle = (id: string, fallbackTitle: string): string => {
    switch (id) {
      case 'n5-library':
        return t('romajiReader.sampleTitles.n5Library');
      case 'n4-kyoto-trip':
        return t('romajiReader.sampleTitles.n4Kyoto');
      case 'n3-work-habits':
        return t('romajiReader.sampleTitles.n3Work');
      default:
        return fallbackTitle;
    }
  };

  const getTokenDisplayMeaning = (tok: ReaderToken): string => {
    if (!isEn) return tok.meaning;
    if (tok.kanjiChars.length === 1 && tok.surface === tok.kanjiChars[0]) {
      return getPrimaryEnglishMeaningSync(tok.kanjiChars[0]) || '';
    }
    if (tok.kanjiChars.length > 0) {
      const enParts = tok.kanjiChars
        .map((c) => {
          const m = getPrimaryEnglishMeaningSync(c);
          return m ? `${c}: ${m}` : '';
        })
        .filter(Boolean);
      if (enParts.length > 0) return enParts.join(' · ');
    }
    return '';
  };

  const handleTabChange = (nextTab: ReaderTab) => {
    setActiveTab(nextTab);
    if (nextTab === 'romaji') {
      setSearchParams({ tab: 'romaji' }, { replace: true });
    } else {
      setSearchParams({}, { replace: true });
    }
  };

  // Romaji computed values
  const romajiPairs = useMemo(() => japaneseToRomajiPairs(inputText), [inputText]);
  const fullRomajiText = useMemo(() => japaneseToFullRomaji(inputText), [inputText]);

  // SRS Reader computed values
  const readerSentences = useMemo(
    () =>
      tokenizeJapaneseForSrsReader(inputText, {
        kanjiItems: kanjiDeckItems,
        vocabCards,
      }),
    [inputText, kanjiDeckItems, vocabCards]
  );

  const readerStats = useMemo(
    () => computeSrsReaderStats(readerSentences),
    [readerSentences]
  );

  const passageKanjiChars = useMemo(
    () => extractUniqueHanChars(inputText),
    [inputText]
  );

  // Keep selectedToken synced if user saves it into Vocab folder
  const syncedSelectedToken = useMemo(() => {
    if (!selectedToken) return null;
    for (const sentence of readerSentences) {
      const found = sentence.tokens.find((t) => t.surface === selectedToken.surface);
      if (found) return found;
    }
    return selectedToken;
  }, [selectedToken, readerSentences]);

  const handleCopyRomaji = async () => {
    if (!fullRomajiText) return;
    try {
      await navigator.clipboard.writeText(fullRomajiText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {}
  };

  const handleSpeakSentence = (sentenceId: string, text: string) => {
    if (speakingSentenceId === sentenceId) {
      stopJapaneseSpeech();
      setSpeakingSentenceId(null);
      return;
    }
    setSpeakingSentenceId(sentenceId);
    speakJapanese(text, {
      rate: speechRate,
      onEnd: () => setSpeakingSentenceId(null),
      onError: () => setSpeakingSentenceId(null),
    });
  };

  const handleSpeakWholePassage = () => {
    if (!inputText.trim()) return;
    if (speakingSentenceId === '__all__') {
      stopJapaneseSpeech();
      setSpeakingSentenceId(null);
      return;
    }
    setSpeakingSentenceId('__all__');
    speakJapanese(inputText, {
      rate: speechRate,
      onEnd: () => setSpeakingSentenceId(null),
      onError: () => setSpeakingSentenceId(null),
    });
  };

  const handleSaveTokenToVocab = (tok: ReaderToken) => {
    const destId = targetFolderId || vocabFolders[0]?.id;
    if (!destId) {
      setSaveFeedback(t('romajiReader.noFolderError'));
      return;
    }
    const localizedMeaning = isEn ? getTokenDisplayMeaning(tok) : tok.meaning;
    const res = addCard(destId, {
      word: tok.surface,
      reading: tok.reading,
      meaning: localizedMeaning || (showHanViet ? tok.hanViet : '') || t('romajiReader.newWordFallback'),
      partOfSpeech: showHanViet ? tok.partOfSpeech || '' : '',
      hanViet: showHanViet ? tok.hanViet || '' : '',
      examples: [],
      cardMode: 'one-way',
    });
    if (res.card) {
      setSaveFeedback(
        res.created
          ? t('romajiReader.savedOne', { word: tok.surface })
          : t('romajiReader.alreadyInFolder', { word: tok.surface })
      );
      window.setTimeout(() => setSaveFeedback(null), 2600);
    }
  };

  const handleSaveAllUnseen = () => {
    const destId = targetFolderId || vocabFolders[0]?.id;
    if (!destId || readerStats.uniqueUnseenWords.length === 0) return;
    let added = 0;
    for (const item of readerStats.uniqueUnseenWords) {
      const enCharMeaning = isEn
        ? Array.from(item.surface)
            .map((c) => getPrimaryEnglishMeaningSync(c))
            .filter(Boolean)
            .join(', ')
        : '';
      const res = addCard(destId, {
        word: item.surface,
        reading: item.reading,
        meaning: (isEn ? enCharMeaning : item.meaning) || (showHanViet ? item.hanViet : '') || t('romajiReader.newWordFallback'),
        hanViet: showHanViet ? item.hanViet : '',
        examples: [],
        cardMode: 'one-way',
      });
      if (res.card && res.created) added += 1;
    }
    setSaveFeedback(
      added > 0
        ? t('romajiReader.savedMany', { count: added })
        : t('romajiReader.allAlreadySaved')
    );
    window.setTimeout(() => setSaveFeedback(null), 2800);
  };

  const readerFontClass =
    fontSize === 'sm'
      ? 'text-base leading-[2.05]'
      : fontSize === 'lg'
      ? 'text-xl sm:text-2xl leading-[2.2]'
      : 'text-lg leading-[2.15]';

  const selectedTokenMeaning = syncedSelectedToken ? getTokenDisplayMeaning(syncedSelectedToken) : '';

  return (
    <div className="space-y-4 animate-in fade-in duration-200">
      {/* Header Banner with Mode Switcher */}
      <div className="bg-white dark:bg-[#131c2e] rounded-xl sm:rounded-2xl border border-slate-200/90 dark:border-slate-700/80 px-4 py-3.5 sm:px-5 sm:py-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="min-w-0 flex-1 space-y-0.5">
            <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <BookOpen className="w-4 h-4 sm:w-5 sm:h-5 text-teal-700 dark:text-teal-400 shrink-0" />
              <span className="truncate">
                {activeTab === 'srs-reader'
                  ? t('romajiReader.titleReader')
                  : t('romajiReader.titleRomaji')}
              </span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-snug">
              {activeTab === 'srs-reader'
                ? t('romajiReader.descReader')
                : t('romajiReader.descRomaji')}
            </p>
          </div>

          <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 shrink-0">
            {/* Primary Tab Switcher */}
            <div className="inline-flex p-0.5 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700/80 rounded-lg text-xs font-semibold">
              <button
                type="button"
                onClick={() => handleTabChange('srs-reader')}
                className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  activeTab === 'srs-reader'
                    ? 'bg-teal-700 text-white shadow-2xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {t('romajiReader.tabReader')}
              </button>
              <button
                type="button"
                onClick={() => handleTabChange('romaji')}
                className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  activeTab === 'romaji'
                    ? 'bg-indigo-700 text-white shadow-2xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {t('romajiReader.tabRomaji')}
              </button>
            </div>

            {/* Font Size Picker */}
            <div
              className="inline-flex items-center bg-slate-100 dark:bg-slate-800 p-0.5 rounded-lg border border-slate-200 dark:border-slate-700/80 text-[11px] font-semibold"
              aria-label={t('romajiReader.fontSizeAria')}
            >
              {(['sm', 'md', 'lg'] as const).map((sz) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => setFontSize(sz)}
                  className={`px-2 py-1 rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    fontSize === sz
                      ? 'bg-white dark:bg-[#131c2e] text-slate-900 dark:text-slate-100 shadow-2xs font-bold'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {sz === 'sm' ? t('romajiReader.sizeSm') : sz === 'md' ? t('romajiReader.sizeMd') : t('romajiReader.sizeLg')}
                </button>
              ))}
            </div>

            {activeTab === 'romaji' && fullRomajiText && (
              <button
                type="button"
                onClick={handleCopyRomaji}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-indigo-900 dark:text-indigo-200 bg-indigo-50 dark:bg-indigo-950/45 hover:bg-indigo-100 border border-indigo-200 dark:border-indigo-800/70 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                {copied ? (
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span>{copied ? t('romajiReader.copied') : t('romajiReader.copy')}</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Input Text Box + Sample Passages */}
      <div className="bg-white dark:bg-[#131c2e] rounded-xl sm:rounded-2xl border border-slate-200/90 dark:border-slate-700/80 p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs border-b border-slate-100 dark:border-slate-800 pb-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-bold text-slate-700 dark:text-slate-200">{t('romajiReader.passageLabel')}</span>
            {activeTab === 'srs-reader' && (
              <div className="flex flex-wrap items-center gap-1.5">
                {READER_SAMPLE_PASSAGES.map((sample) => (
                  <button
                    key={sample.id}
                    type="button"
                    onClick={() => {
                      setInputText(sample.text);
                      setActiveTranslationHint(isEn ? null : sample.translationVi);
                      setSelectedToken(null);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-slate-50 dark:bg-slate-900 hover:bg-teal-50 dark:hover:bg-teal-950/60 border border-slate-200 dark:border-slate-700/80 hover:border-teal-300 dark:hover:border-teal-700 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:text-teal-800 dark:hover:text-teal-300 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
                  >
                    {t('romajiReader.sampleBtn', {
                      level: sample.level,
                      title: getSampleTitle(sample.id, sample.title),
                    })}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex items-center gap-2">
            {inputText.trim() && (
              <button
                type="button"
                onClick={handleSpeakWholePassage}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-lg cursor-pointer whitespace-nowrap shrink-0 ${
                  speakingSentenceId === '__all__'
                    ? 'bg-rose-50 dark:bg-rose-950/45 text-rose-700 dark:text-rose-400 border border-rose-200 dark:border-rose-800/70'
                    : 'text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                {speakingSentenceId === '__all__' ? (
                  <>
                    <Square className="w-3 h-3 fill-current" />
                    <span>{t('romajiReader.stopReading')}</span>
                  </>
                ) : (
                  <>
                    <Volume2 className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
                    <span>{t('romajiReader.readAll')}</span>
                  </>
                )}
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setInputText('');
                setActiveTranslationHint(null);
                setSelectedToken(null);
              }}
              disabled={!inputText}
              className="text-slate-400 hover:text-rose-600 disabled:opacity-30 cursor-pointer p-1 rounded-lg"
              title={t('romajiReader.clearTitle')}
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        <textarea
          value={inputText}
          onChange={(e) => {
            setInputText(e.target.value);
            setActiveTranslationHint(null);
          }}
          placeholder={t('romajiReader.passagePlaceholder')}
          rows={3}
          className="w-full p-3.5 bg-slate-50/70 dark:bg-slate-900 focus:bg-white dark:focus:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700/80 focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-700 text-sm font-kanji text-slate-800 dark:text-slate-100 resize-y leading-relaxed"
        />
      </div>

      {/* TAB 1: SMART SRS READER */}
      {activeTab === 'srs-reader' && (
        <>
          {inputText.trim() ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* Left 65% Interactive Reading Stage */}
              <div className="lg:col-span-8 bg-white dark:bg-[#131c2e] rounded-xl sm:rounded-2xl border border-slate-200/90 dark:border-slate-700/80 p-5 sm:p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600 dark:text-slate-300">
                    <span className="inline-flex items-center gap-1 font-medium text-emerald-700 dark:text-emerald-400">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{t('romajiReader.legendMastered')}</span>
                    </span>
                    <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
                      ·
                    </span>
                    <span className="inline-flex items-center gap-1 font-medium text-amber-700 dark:text-amber-300">
                      <span className="border-b-2 border-dashed border-amber-500 px-0.5">{t('romajiReader.legendLearning')}</span>
                    </span>
                    <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
                      ·
                    </span>
                    <span className="inline-flex items-center gap-1 font-medium text-teal-800 dark:text-teal-300">
                      <span className="border-b-2 border-teal-600 px-0.5">{t('romajiReader.legendUnseen')}</span>
                    </span>
                  </div>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    {t('romajiReader.readerHint')}
                  </span>
                </div>

                {/* Sentences List */}
                <div className="space-y-4">
                  {readerSentences.map((sentence, idx) => {
                    const isSpeakingThis = speakingSentenceId === sentence.id;
                    return (
                      <div
                        key={sentence.id}
                        className={`p-4 rounded-xl border transition-colors ${
                          isSpeakingThis
                            ? 'bg-teal-50/50 dark:bg-teal-950/60 border-teal-300 dark:border-teal-700/80'
                            : 'bg-slate-50/50 dark:bg-slate-900 border-slate-200/80 dark:border-slate-700/80 hover:border-slate-300 dark:hover:border-slate-600'
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          <button
                            type="button"
                            onClick={() => handleSpeakSentence(sentence.id, sentence.rawText)}
                            className={`mt-1.5 w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                              isSpeakingThis
                                ? 'bg-teal-700 text-white border-teal-700'
                                : 'bg-white dark:bg-[#131c2e] text-slate-600 dark:text-slate-300 hover:text-teal-700 dark:hover:text-teal-300 border-slate-200 dark:border-slate-700/80 hover:border-teal-300 dark:hover:border-teal-700'
                            }`}
                            title={isSpeakingThis ? t('romajiReader.stopSentenceTitle') : t('romajiReader.listenSentenceTitle', { num: idx + 1 })}
                            aria-label={isSpeakingThis ? t('romajiReader.stopReading') : t('romajiReader.listenSentenceTitle', { num: idx + 1 })}
                          >
                            {isSpeakingThis ? (
                              <Square className="w-3.5 h-3.5 fill-current" />
                            ) : (
                              <Volume2 className="w-4 h-4" />
                            )}
                          </button>

                          <div className={`font-kanji text-slate-900 dark:text-slate-100 flex-1 min-w-0 ${readerFontClass}`}>
                            {sentence.tokens.map((tok) => {
                              if (!tok.isKanjiWord) {
                                return <span key={tok.id}>{tok.surface}</span>;
                              }

                              const isSelected = syncedSelectedToken?.id === tok.id;
                              const isPeeking = peekTokenId === tok.id;
                              const showFurigana =
                                Boolean(tok.reading) &&
                                (furiganaMode === 'all' ||
                                  (furiganaMode === 'smart' &&
                                    (tok.status !== 'mastered' || isPeeking || isSelected)));

                              const underlineClass =
                                tok.status === 'mastered'
                                  ? 'decoration-emerald-400/50 hover:bg-emerald-50 dark:hover:bg-emerald-950/50'
                                  : tok.status === 'learning'
                                  ? 'underline decoration-dashed decoration-amber-500 underline-offset-4 hover:bg-amber-50 dark:hover:bg-amber-950/50'
                                  : 'underline decoration-solid decoration-teal-600 underline-offset-4 hover:bg-teal-50 dark:hover:bg-teal-950/60 font-semibold';

                              const tokHoverMeaning = getTokenDisplayMeaning(tok);

                              return (
                                <span
                                  key={tok.id}
                                  onClick={() => {
                                    setSelectedToken(tok);
                                    setPeekTokenId((prev) => (prev === tok.id ? null : tok.id));
                                  }}
                                  className={`inline-block mx-0.5 px-1 rounded leading-[1.15] transition-colors cursor-pointer align-baseline ${underlineClass} ${
                                    isSelected ? 'ring-2 ring-teal-600 bg-teal-50/80 dark:bg-teal-950/60' : ''
                                  }`}
                                  title={`${tok.surface}${tok.reading ? ` (${tok.reading})` : ''}${
                                    tokHoverMeaning ? ` — ${tokHoverMeaning}` : ''
                                  }`}
                                >
                                  <ruby className="ruby-align-center leading-[1.15]">
                                    <span className="leading-[1.15]">
                                      {Array.from(tok.surface).map((ch, charIdx) =>
                                        isHanKanjiChar(ch) ? (
                                          <button
                                            key={`${tok.id}-${charIdx}-${ch}`}
                                            type="button"
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              setSelectedToken(tok);
                                              setPeekTokenId(tok.id);
                                              openKanjiPracticeModal(
                                                ch,
                                                passageKanjiChars.length > 0
                                                  ? passageKanjiChars
                                                  : tok.kanjiChars
                                              );
                                            }}
                                            title={t('romajiReader.kanjiPracticeTitle', { char: ch })}
                                            aria-label={t('romajiReader.kanjiPracticeAria', { char: ch })}
                                            className="inline font-kanji text-[length:inherit] leading-[1.15] [font-weight:inherit] hover:text-teal-700 dark:hover:text-teal-300 hover:bg-teal-100/70 dark:hover:bg-teal-900/50 rounded px-[1px] transition-colors cursor-pointer"
                                          >
                                            {ch}
                                          </button>
                                        ) : (
                                          <React.Fragment key={`${tok.id}-${charIdx}`}>
                                            {ch}
                                          </React.Fragment>
                                        )
                                      )}
                                    </span>
                                    {showFurigana ? (
                                      <rt className="text-[0.52em] leading-none font-normal text-slate-500 dark:text-slate-400 select-none">
                                        {tok.reading}
                                      </rt>
                                    ) : (
                                      <rt className="text-[0.52em] leading-none opacity-0 select-none" aria-hidden="true">
                                        {tok.reading || ' '}
                                      </rt>
                                    )}
                                  </ruby>
                                </span>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {activeTranslationHint && !isEn && (
                  <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 space-y-1">
                    <div className="text-xs font-bold text-slate-700 dark:text-slate-200">{t('romajiReader.translationHintTitle')}</div>
                    <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      {activeTranslationHint}
                    </p>
                  </div>
                )}
              </div>

              {/* Right 35% Control & Inspector Deck */}
              <div className="lg:col-span-4 space-y-4">
                {/* Reading Controls & SRS Coverage */}
                <div className="bg-white dark:bg-[#131c2e] rounded-xl sm:rounded-2xl border border-slate-200/90 dark:border-slate-700/80 p-4 sm:p-5 space-y-4">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">{t('romajiReader.controlsTitle')}</h3>

                  {/* Furigana Mode */}
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
                      {t('romajiReader.furiganaLabel')}
                    </label>
                    <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700/80 text-xs font-semibold">
                      <button
                        type="button"
                        onClick={() => setFuriganaMode('smart')}
                        className={`py-1.5 px-2 rounded-lg cursor-pointer transition-colors whitespace-nowrap ${
                          furiganaMode === 'smart'
                            ? 'bg-white dark:bg-[#131c2e] text-teal-800 dark:text-teal-300 shadow-2xs font-bold'
                            : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                        }`}
                      >
                        {t('romajiReader.furiSmart')}
                      </button>
                      <button
                        type="button"
                        onClick={() => setFuriganaMode('all')}
                        className={`py-1.5 px-2 rounded-lg cursor-pointer transition-colors whitespace-nowrap ${
                          furiganaMode === 'all'
                            ? 'bg-white dark:bg-[#131c2e] text-teal-800 dark:text-teal-300 shadow-2xs font-bold'
                            : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                        }`}
                      >
                        {t('romajiReader.furiAll')}
                      </button>
                      <button
                        type="button"
                        onClick={() => setFuriganaMode('none')}
                        className={`py-1.5 px-2 rounded-lg cursor-pointer transition-colors whitespace-nowrap ${
                          furiganaMode === 'none'
                            ? 'bg-white dark:bg-[#131c2e] text-teal-800 dark:text-teal-300 shadow-2xs font-bold'
                            : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                        }`}
                      >
                        {t('romajiReader.furiNone')}
                      </button>
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug flex items-center gap-1">
                      {furiganaMode === 'smart' ? (
                        <>
                          <EyeOff className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 shrink-0" />
                          <span>{t('romajiReader.furiSmartDesc')}</span>
                        </>
                      ) : (
                        <>
                          <Eye className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400 shrink-0" />
                          <span>
                            {furiganaMode === 'all'
                              ? t('romajiReader.furiAllDesc')
                              : t('romajiReader.furiNoneDesc')}
                          </span>
                        </>
                      )}
                    </p>
                  </div>

                  {/* Playback Speed */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-600 dark:text-slate-300">{t('romajiReader.speedLabel')}</span>
                      <span className="font-mono font-bold text-teal-800 dark:text-teal-300 tabular-nums">
                        {speechRate.toFixed(2)}x
                      </span>
                    </div>
                    <div className="grid grid-cols-4 gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700/80 text-xs font-semibold tabular-nums">
                      {PLAYBACK_RATES.map((rate) => (
                        <button
                          key={rate}
                          type="button"
                          onClick={() => setSpeechRate(rate)}
                          className={`py-1.5 rounded-lg cursor-pointer transition-colors whitespace-nowrap ${
                            speechRate === rate
                              ? 'bg-white dark:bg-[#131c2e] text-teal-800 dark:text-teal-300 shadow-2xs font-bold'
                              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                          }`}
                        >
                          {rate}x
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* SRS Coverage Summary */}
                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-700 dark:text-slate-200">{t('romajiReader.coverageLabel')}</span>
                      <span className="font-bold text-teal-800 dark:text-teal-300 tabular-nums">
                        {t('romajiReader.knownPct', { pct: readerStats.knownCoveragePct })}
                      </span>
                    </div>
                    <div className="h-2 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden flex">
                      {readerStats.totalTokens > 0 && (
                        <>
                          <div
                            className="bg-emerald-600 h-full transition-all"
                            style={{
                              width: `${(readerStats.masteredCount / readerStats.totalTokens) * 100}%`,
                            }}
                          />
                          <div
                            className="bg-amber-400 h-full transition-all"
                            style={{
                              width: `${(readerStats.learningCount / readerStats.totalTokens) * 100}%`,
                            }}
                          />
                        </>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                      <span>
                        <Trans
                          ns="tools"
                          i18nKey="romajiReader.countMastered"
                          values={{ count: readerStats.masteredCount }}
                          components={{ strongEl: <strong className="text-emerald-700 dark:text-emerald-400" /> }}
                        />
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        <Trans
                          ns="tools"
                          i18nKey="romajiReader.countLearning"
                          values={{ count: readerStats.learningCount }}
                          components={{ strongEl: <strong className="text-amber-700 dark:text-amber-300" /> }}
                        />
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        <Trans
                          ns="tools"
                          i18nKey="romajiReader.countUnseen"
                          values={{ count: readerStats.unseenCount }}
                          components={{ strongEl: <strong className="text-teal-800 dark:text-teal-300" /> }}
                        />
                      </span>
                    </div>
                  </div>

                  {/* Quick Save Folder Selector & Save All Unseen */}
                  {vocabFolders.length > 0 && (
                    <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
                      <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
                        {t('romajiReader.saveFolderLabel')}
                      </label>
                      <select
                        value={targetFolderId}
                        onChange={(e) => setTargetFolderId(e.target.value)}
                        className="w-full h-9 px-2.5 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50 dark:bg-slate-900 text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:border-teal-700"
                      >
                        {vocabFolders.map((f) => (
                          <option key={f.id} value={f.id}>
                            {f.name}
                          </option>
                        ))}
                      </select>
                      {readerStats.uniqueUnseenWords.length > 0 && (
                        <button
                          type="button"
                          onClick={handleSaveAllUnseen}
                          className="w-full py-2 px-3 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span className="tabular-nums">
                            {t('romajiReader.saveAllUnseen', { count: readerStats.uniqueUnseenWords.length })}
                          </span>
                        </button>
                      )}
                    </div>
                  )}

                  {saveFeedback && (
                    <div className="px-3 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800/70 text-xs text-emerald-800 dark:text-emerald-300 font-medium">
                      {saveFeedback}
                    </div>
                  )}
                </div>

                {/* Selected Token Inspector */}
                <div className="bg-white dark:bg-[#131c2e] rounded-xl sm:rounded-2xl border border-slate-200/90 dark:border-slate-700/80 p-4 sm:p-5 space-y-3">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">{t('romajiReader.inspectorTitle')}</h3>
                  {syncedSelectedToken ? (
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="font-kanji text-2xl font-bold text-slate-900 dark:text-slate-100">
                            {syncedSelectedToken.surface}
                          </div>
                          {syncedSelectedToken.reading && (
                            <div className="text-sm font-kanji text-teal-800 dark:text-teal-300 font-semibold">
                              {syncedSelectedToken.reading}
                            </div>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            speakJapanese(syncedSelectedToken.surface, { rate: speechRate })
                          }
                          className="p-2 rounded-xl bg-slate-50 dark:bg-slate-900 hover:bg-teal-50 dark:hover:bg-teal-950/60 border border-slate-200 dark:border-slate-700/80 text-slate-600 dark:text-slate-300 hover:text-teal-700 dark:hover:text-teal-300 cursor-pointer"
                          title={t('romajiReader.speakWordTitle')}
                        >
                          <Volume2 className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-600 dark:text-slate-300">
                        {showHanViet && syncedSelectedToken.hanViet && (
                          <>
                            <span className="font-bold text-slate-800 dark:text-slate-100">
                              {syncedSelectedToken.hanViet}
                            </span>
                            <span aria-hidden="true">·</span>
                          </>
                        )}
                        {!isEn && syncedSelectedToken.partOfSpeech && (
                          <>
                            <span>{syncedSelectedToken.partOfSpeech}</span>
                            <span aria-hidden="true">·</span>
                          </>
                        )}
                        <span
                          className={
                            syncedSelectedToken.status === 'mastered'
                              ? 'text-emerald-700 dark:text-emerald-400 font-semibold'
                              : syncedSelectedToken.status === 'learning'
                              ? 'text-amber-700 dark:text-amber-300 font-semibold'
                              : 'text-teal-800 dark:text-teal-300 font-semibold'
                          }
                        >
                          {syncedSelectedToken.status === 'mastered'
                            ? t('romajiReader.statusMastered')
                            : syncedSelectedToken.status === 'learning'
                            ? t('romajiReader.statusLearning')
                            : t('romajiReader.statusUnseen')}
                        </span>
                      </div>

                      {selectedTokenMeaning && (
                        <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                          {selectedTokenMeaning}
                        </p>
                      )}

                      {/* Sub-Kanji Inspection Buttons */}
                      {syncedSelectedToken.kanjiChars.length > 0 && (
                        <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-1.5">
                          <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                            {t('romajiReader.subKanjiHint')}
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {syncedSelectedToken.kanjiChars.map((ch) => (
                              <button
                                key={ch}
                                type="button"
                                onClick={() =>
                                  openKanjiPracticeModal(ch, syncedSelectedToken.kanjiChars)
                                }
                                className="w-9 h-9 rounded-xl bg-slate-50 dark:bg-slate-900 hover:bg-teal-50 dark:hover:bg-teal-950/60 border border-slate-200 dark:border-slate-700/80 hover:border-teal-400 font-kanji text-lg font-bold text-slate-900 dark:text-slate-100 hover:text-teal-800 dark:hover:text-teal-300 cursor-pointer transition-colors"
                              >
                                {ch}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      <button
                        type="button"
                        onClick={() => handleSaveTokenToVocab(syncedSelectedToken)}
                        className="w-full py-2 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>
                          {syncedSelectedToken.matchedVocabCardId
                            ? t('romajiReader.alreadySavedWord')
                            : t('romajiReader.saveWordBtn')}
                        </span>
                      </button>
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                      {showHanViet ? t('romajiReader.inspectorEmpty') : t('romajiReader.inspectorEmptyEn')}
                    </p>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-white dark:bg-[#131c2e] rounded-xl sm:rounded-2xl border border-slate-200/90 dark:border-slate-700/80 p-10 text-center space-y-2 text-slate-500 dark:text-slate-400">
              <BookOpen className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto" />
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                {t('romajiReader.emptyReader')}
              </p>
            </div>
          )}
        </>
      )}

      {/* TAB 2: INTERLEAVED ROMAJI HEPBURN VIEW */}
      {activeTab === 'romaji' && (
        <>
          {inputText.trim() ? (
            <div className="bg-white dark:bg-[#131c2e] rounded-xl sm:rounded-2xl border border-slate-200/90 dark:border-slate-700/80 p-4 sm:p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2.5 text-xs text-slate-500 dark:text-slate-400">
                <span className="font-bold text-slate-700 dark:text-slate-200 tabular-nums">
                  {t('romajiReader.romajiResultHeader', { count: romajiPairs.length })}
                </span>
                <span>{t('romajiReader.hepburnStandard')}</span>
              </div>

              <div className="space-y-3">
                {romajiPairs.map((pair, idx) => (
                  <div
                    key={idx}
                    className="p-3.5 sm:p-4 bg-gradient-to-r from-indigo-50/40 via-white to-teal-50/30 dark:from-indigo-950/40 dark:via-[#131c2e] dark:to-teal-950/30 rounded-2xl border border-indigo-100/90 dark:border-indigo-800/60 space-y-1.5 hover:border-indigo-300 dark:hover:border-indigo-700 transition-colors"
                  >
                    <div
                      className={`font-kanji font-bold text-slate-900 dark:text-slate-100 flex items-start gap-2.5 ${
                        fontSize === 'sm'
                          ? 'text-sm'
                          : fontSize === 'lg'
                          ? 'text-lg'
                          : 'text-base'
                      }`}
                    >
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-black bg-teal-100 dark:bg-teal-900/50 text-teal-900 dark:text-teal-200 border border-teal-200 dark:border-teal-800/70 font-sans shrink-0 mt-0.5">
                        JP
                      </span>
                      <span className="select-text leading-relaxed">
                        <InteractiveKanjiText
                          text={pair.japanese}
                          stripCloze={false}
                          contextCharsOverride={passageKanjiChars}
                        />
                      </span>
                    </div>

                    <div
                      className={`font-mono font-medium text-indigo-900 dark:text-indigo-200 flex items-start gap-2.5 pl-0.5 ${
                        fontSize === 'sm'
                          ? 'text-xs'
                          : fontSize === 'lg'
                          ? 'text-base'
                          : 'text-sm'
                      }`}
                    >
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-indigo-100 dark:bg-indigo-900/50 text-indigo-900 dark:text-indigo-200 border border-indigo-200 dark:border-indigo-800/70 font-sans shrink-0 mt-0.5">
                        ROMAJI
                      </span>
                      <span className="select-text leading-relaxed">{pair.romaji}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="bg-white dark:bg-[#131c2e] rounded-xl sm:rounded-2xl border border-slate-200/90 dark:border-slate-700/80 p-10 text-center space-y-2 text-slate-400">
              <Languages className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto" />
              <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
                {t('romajiReader.emptyRomaji')}
              </p>
            </div>
          )}
        </>
      )}

      {/* Quick Action Bar to Translate or Kanji View */}
      {inputText.trim() && (
        <div className="flex flex-wrap items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => navigate(toLocalePath('/kanji'))}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-teal-800 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/50 border border-teal-200 dark:border-teal-800/70 rounded-xl cursor-pointer transition-colors"
          >
            <span>{t('romajiReader.openKanjiStrokesBtn')}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
};
