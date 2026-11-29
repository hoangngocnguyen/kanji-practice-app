import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Eye,
  HelpCircle,
  Layers,
  PenLine,
  RotateCcw,
  RotateCw,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react';
import { SrsRating } from '../../types/deck';
import { VocabCard, VocabPracticeMode } from '../../types/vocab';
import { useVocab } from '../../context/VocabContext';
import { speakJapanese } from '../../utils/speech';
import { DEFAULT_SRS_CONFIG, previewNextIntervals } from '../../utils/srsAlgorithm';
import {
  buildSentenceCloze,
  buildWordClozeChallenge,
  normalizeVocabText,
  stripAnkiClozeTags,
} from '../../utils/vocabParser';

interface VocabPracticeSessionProps {
  title: string;
  cards: VocabCard[];
  allPoolCards: VocabCard[];
  initialMode?: VocabPracticeMode;
  onExit: () => void;
}

type QuizDirection = 'word-to-meaning' | 'meaning-to-word' | 'reading-to-word';
type ClozeSubMode = 'mixed' | 'word' | 'sentence';

interface QuizOption {
  id: string;
  label: string;
  subLabel?: string;
  isCorrect: boolean;
}

const MODE_LABELS: Array<{ id: VocabPracticeMode; label: string }> = [
  { id: 'flashcard', label: 'Flashcard' },
  { id: 'quiz', label: 'Quiz' },
  { id: 'fill', label: 'Điền chỗ trống' },
  { id: 'cloze', label: 'Cloze Anki' },
];

export const VocabPracticeSession: React.FC<VocabPracticeSessionProps> = ({
  title,
  cards,
  allPoolCards,
  initialMode = 'flashcard',
  onExit,
}) => {
  const { submitCardReview } = useVocab();

  const [mode, setMode] = useState<VocabPracticeMode>(initialMode);
  const [sessionCards, setSessionCards] = useState<VocabCard[]>(() => [...cards]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFinished, setIsFinished] = useState(false);

  // Track missed/hard cards in session for instant retry
  const [correctCount, setCorrectCount] = useState(0);
  const [attemptedCount, setAttemptedCount] = useState(0);
  const [missedCardIds, setMissedCardIds] = useState<string[]>([]);

  // Flashcard state
  const [isFlipped, setIsFlipped] = useState(false);

  // Quiz state
  const [quizDirection, setQuizDirection] = useState<QuizDirection>('word-to-meaning');
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);

  // Fill-in-the-blank state
  const [fillInput, setFillInput] = useState('');
  const [fillChecked, setFillChecked] = useState<'correct' | 'wrong' | null>(null);
  const [showFillKanaHint, setShowFillKanaHint] = useState(false);
  const [showFillFirstCharHint, setShowFillFirstCharHint] = useState(false);
  const [acceptKanaInFill, setAcceptKanaInFill] = useState(true);

  // Cloze Anki state
  const [clozeSubMode, setClozeSubMode] = useState<ClozeSubMode>('mixed');
  const [clozeInput, setClozeInput] = useState('');
  const [clozePickedChar, setClozePickedChar] = useState<string | null>(null);
  const [clozeResult, setClozeResult] = useState<'correct' | 'wrong' | null>(null);
  const [sentenceClozeRevealed, setSentenceClozeRevealed] = useState(false);
  const [showClozeReadingHint, setShowClozeReadingHint] = useState(false);

  const currentCard = sessionCards[currentIndex] || null;
  const distractorPool = allPoolCards.length >= sessionCards.length ? allPoolCards : sessionCards;

  const resetCardInteractionState = useCallback(() => {
    setIsFlipped(false);
    setSelectedOptionId(null);
    setFillInput('');
    setFillChecked(null);
    setShowFillKanaHint(false);
    setShowFillFirstCharHint(false);
    setClozeInput('');
    setClozePickedChar(null);
    setClozeResult(null);
    setSentenceClozeRevealed(false);
    setShowClozeReadingHint(false);
  }, []);

  const handleModeSwitch = (nextMode: VocabPracticeMode) => {
    setMode(nextMode);
    resetCardInteractionState();
  };

  const recordOutcome = useCallback(
    (cardId: string, isCorrect: boolean, explicitRating?: SrsRating) => {
      setAttemptedCount((n) => n + 1);
      if (isCorrect) {
        setCorrectCount((n) => n + 1);
      } else {
        setMissedCardIds((prev) => (prev.includes(cardId) ? prev : [...prev, cardId]));
      }
      submitCardReview(cardId, explicitRating || (isCorrect ? 'good' : 'hard'));
    },
    [submitCardReview]
  );

  const goNext = useCallback(() => {
    if (currentIndex + 1 >= sessionCards.length) {
      setIsFinished(true);
      return;
    }
    setCurrentIndex((i) => i + 1);
    resetCardInteractionState();
  }, [currentIndex, sessionCards.length, resetCardInteractionState]);

  const handleFlashcardRate = useCallback(
    (rating: SrsRating) => {
      if (!currentCard) return;
      recordOutcome(currentCard.id, rating !== 'hard', rating);
      goNext();
    },
    [currentCard, recordOutcome, goNext]
  );

  // Build Quiz options for currentCard
  const quizOptions = useMemo<QuizOption[]>(() => {
    if (!currentCard || mode !== 'quiz') return [];

    const others = distractorPool
      .filter((c) => c.id !== currentCard.id)
      .sort((a, b) => {
        const samePosA = a.partOfSpeech && a.partOfSpeech === currentCard.partOfSpeech ? 0 : 1;
        const samePosB = b.partOfSpeech && b.partOfSpeech === currentCard.partOfSpeech ? 0 : 1;
        if (samePosA !== samePosB) return samePosA - samePosB;
        return Math.random() - 0.5;
      });

    const pickedDistractors: VocabCard[] = [];
    const seenLabels = new Set<string>([
      quizDirection === 'word-to-meaning' ? currentCard.meaning.trim() : currentCard.word.trim(),
    ]);

    for (const cand of others) {
      const key =
        quizDirection === 'word-to-meaning' ? cand.meaning.trim() : cand.word.trim();
      if (!key || seenLabels.has(key)) continue;
      seenLabels.add(key);
      pickedDistractors.push(cand);
      if (pickedDistractors.length >= 3) break;
    }

    const toOption = (card: VocabCard, isCorrect: boolean): QuizOption => {
      if (quizDirection === 'word-to-meaning') {
        return {
          id: card.id,
          label: card.meaning,
          subLabel: card.partOfSpeech,
          isCorrect,
        };
      }
      return {
        id: card.id,
        label: card.word,
        subLabel: card.reading || undefined,
        isCorrect,
      };
    };

    return [
      toOption(currentCard, true),
      ...pickedDistractors.map((d) => toOption(d, false)),
    ].sort(() => Math.random() - 0.5);
  }, [currentCard, mode, quizDirection, distractorPool]);

  const handlePickQuizOption = useCallback(
    (opt: QuizOption) => {
      if (!currentCard || selectedOptionId !== null) return;
      setSelectedOptionId(opt.id);
      recordOutcome(currentCard.id, opt.isCorrect);
    },
    [currentCard, selectedOptionId, recordOutcome]
  );

  // Active example sentence & cloze segment for Fill & Sentence Cloze
  const activeExample = useMemo(() => {
    if (!currentCard || currentCard.examples.length === 0) return null;
    // Prefer an example that produces a clean cloze segment
    for (const ex of currentCard.examples) {
      const seg = buildSentenceCloze(ex.jp, currentCard.word, currentCard.reading);
      if (seg) return { ex, seg };
    }
    return { ex: currentCard.examples[0], seg: null };
  }, [currentCard]);

  // Word cloze challenge
  const wordCloze = useMemo(() => {
    if (!currentCard || mode !== 'cloze') return null;
    return buildWordClozeChallenge(currentCard, distractorPool, currentIndex);
  }, [currentCard, mode, distractorPool, currentIndex]);

  const effectiveClozeKind: 'word' | 'sentence' = useMemo(() => {
    if (clozeSubMode === 'word') {
      return wordCloze ? 'word' : activeExample?.seg ? 'sentence' : 'word';
    }
    if (clozeSubMode === 'sentence') {
      return activeExample?.seg ? 'sentence' : wordCloze ? 'word' : 'sentence';
    }
    // Mixed: alternate cleanly when both exist
    if (wordCloze && activeExample?.seg) {
      return currentIndex % 2 === 0 ? 'word' : 'sentence';
    }
    return wordCloze ? 'word' : 'sentence';
  }, [clozeSubMode, wordCloze, activeExample, currentIndex]);

  const handleCheckFill = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!currentCard || fillChecked !== null) return;
    const userNorm = normalizeVocabText(fillInput);
    if (!userNorm) return;

    const validTargets = new Set<string>([normalizeVocabText(currentCard.word)]);
    if (activeExample?.seg?.answer) {
      validTargets.add(normalizeVocabText(activeExample.seg.answer));
    }
    if (acceptKanaInFill && currentCard.reading) {
      validTargets.add(normalizeVocabText(currentCard.reading));
    }

    const isCorrect = validTargets.has(userNorm);
    setFillChecked(isCorrect ? 'correct' : 'wrong');
    recordOutcome(currentCard.id, isCorrect);
  };

  const handleWordClozeAnswer = (answerStr: string, fromChip = false) => {
    if (!currentCard || !wordCloze || clozeResult !== null) return;
    const clean = answerStr.trim();
    if (!clean) return;

    if (fromChip) setClozePickedChar(clean);
    const normInput = normalizeVocabText(clean);
    const isCorrect =
      normInput === normalizeVocabText(wordCloze.missingAnswer) ||
      normInput === normalizeVocabText(currentCard.word);

    setClozeResult(isCorrect ? 'correct' : 'wrong');
    recordOutcome(currentCard.id, isCorrect);
    if (currentCard.reading || currentCard.word) {
      speakJapanese(currentCard.reading || currentCard.word);
    }
  };

  const handleSentenceClozeCheck = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!currentCard || !activeExample?.seg || clozeResult !== null) return;
    const normInput = normalizeVocabText(clozeInput);
    if (!normInput) return;

    const valid = new Set<string>([
      normalizeVocabText(activeExample.seg.answer),
      normalizeVocabText(currentCard.word),
    ]);
    if (currentCard.reading) {
      valid.add(normalizeVocabText(currentCard.reading));
    }

    const isCorrect = valid.has(normInput);
    setClozeResult(isCorrect ? 'correct' : 'wrong');
    setSentenceClozeRevealed(true);
    recordOutcome(currentCard.id, isCorrect);
  };

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onExit();
        return;
      }
      if (isFinished || !currentCard) return;

      const activeTag = (document.activeElement as HTMLElement | null)?.tagName;
      const isTyping = activeTag === 'INPUT' || activeTag === 'TEXTAREA';

      if (mode === 'flashcard' && !isTyping) {
        if (e.code === 'Space') {
          e.preventDefault();
          setIsFlipped((v) => !v);
        } else if (isFlipped && e.key === '1') {
          handleFlashcardRate('hard');
        } else if (isFlipped && e.key === '2') {
          handleFlashcardRate('good');
        } else if (isFlipped && e.key === '3') {
          handleFlashcardRate('easy');
        }
      } else if (mode === 'quiz' && !isTyping) {
        const idx = Number(e.key) - 1;
        if (idx >= 0 && idx < quizOptions.length && selectedOptionId === null) {
          handlePickQuizOption(quizOptions[idx]);
        } else if (e.key === 'Enter' && selectedOptionId !== null) {
          e.preventDefault();
          goNext();
        }
      } else if (mode === 'cloze' && effectiveClozeKind === 'sentence' && !isTyping) {
        if (e.code === 'Space' && !sentenceClozeRevealed) {
          e.preventDefault();
          setSentenceClozeRevealed(true);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    onExit,
    isFinished,
    currentCard,
    mode,
    isFlipped,
    handleFlashcardRate,
    quizOptions,
    selectedOptionId,
    handlePickQuizOption,
    goNext,
    effectiveClozeKind,
    sentenceClozeRevealed,
  ]);

  const handleRestartMissed = () => {
    const missedSet = new Set(missedCardIds);
    const subset = cards.filter((c) => missedSet.has(c.id));
    if (subset.length === 0) return;
    setSessionCards(subset);
    setCurrentIndex(0);
    setCorrectCount(0);
    setAttemptedCount(0);
    setMissedCardIds([]);
    setIsFinished(false);
    resetCardInteractionState();
  };

  const handleRestartAll = () => {
    setSessionCards([...cards]);
    setCurrentIndex(0);
    setCorrectCount(0);
    setAttemptedCount(0);
    setMissedCardIds([]);
    setIsFinished(false);
    resetCardInteractionState();
  };

  if (sessionCards.length === 0) {
    return (
      <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-8 max-w-md w-full text-center space-y-4">
          <BookOpen className="w-8 h-8 text-slate-300 mx-auto" />
          <p className="text-sm font-bold text-slate-900">Không có thẻ từ vựng nào để ôn tập</p>
          <button
            type="button"
            onClick={onExit}
            className="px-4 py-2 text-xs font-bold text-white bg-teal-700 hover:bg-teal-800 rounded-xl cursor-pointer"
          >
            Quay lại
          </button>
        </div>
      </div>
    );
  }

  const accuracyPct =
    attemptedCount > 0 ? Math.round((correctCount / attemptedCount) * 100) : 100;
  const progressPct = isFinished
    ? 100
    : Math.round(((currentIndex + 1) / sessionCards.length) * 100);
  const missedCards = cards.filter((c) => missedCardIds.includes(c.id));

  return (
    <div className="fixed inset-0 z-50 bg-slate-50 flex flex-col overflow-hidden">
      {/* Top Bar */}
      <header className="shrink-0 bg-white border-b border-slate-200 px-3.5 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onExit}
            aria-label="Thoát phiên ôn tập"
            className="w-9 h-9 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-slate-600 flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            <h2 className="text-sm font-bold text-slate-900 truncate">{title}</h2>
            <div className="text-xs text-slate-500 tabular-nums">
              Thẻ <strong>{Math.min(currentIndex + 1, sessionCards.length)}</strong> /{' '}
              {sessionCards.length} · Đúng <strong>{correctCount}</strong>/{attemptedCount}
            </div>
          </div>
        </div>

        {/* Mode Switcher */}
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl overflow-x-auto max-w-full">
          {MODE_LABELS.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => handleModeSwitch(m.id)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                mode === m.id
                  ? 'bg-white text-teal-800 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </header>

      {/* Progress Bar */}
      <div className="h-1 w-full bg-slate-200 shrink-0">
        <div
          className="h-full bg-teal-600 transition-all duration-200"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* Main Stage */}
      <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-3.5 sm:px-6 py-6 flex flex-col items-center">
        {isFinished ? (
          <div className="w-full max-w-2xl bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 space-y-6 my-auto">
            <div className="text-center space-y-2">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-extrabold text-slate-900">
                Hoàn thành phiên ôn tập!
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 tabular-nums">
                Đã ôn <strong>{sessionCards.length}</strong> từ · Độ chính xác{' '}
                <strong className="text-teal-700">{accuracyPct}%</strong> ({correctCount}/
                {attemptedCount})
              </p>
            </div>

            {missedCards.length > 0 && (
              <div className="space-y-2.5">
                <div className="text-xs font-bold text-slate-700">
                  Các từ cần chú ý ôn lại ({missedCards.length}):
                </div>
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl max-h-60 overflow-y-auto">
                  {missedCards.map((c) => (
                    <div
                      key={c.id}
                      className="px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0">
                        <span className="font-kanji text-base font-bold text-slate-900 mr-2">
                          {c.word}
                        </span>
                        {c.reading && (
                          <span className="font-kanji text-teal-700 mr-2">({c.reading})</span>
                        )}
                        <span className="text-slate-600">{c.meaning}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => speakJapanese(c.reading || c.word)}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-teal-700 hover:bg-slate-100 cursor-pointer shrink-0"
                        title="Nghe phát âm"
                      >
                        <Volume2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
              {missedCards.length > 0 && (
                <button
                  type="button"
                  onClick={handleRestartMissed}
                  className="px-4 py-2.5 text-xs font-bold text-white bg-teal-700 hover:bg-teal-800 rounded-xl inline-flex items-center gap-1.5 cursor-pointer min-h-[42px]"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Ôn lại {missedCards.length} từ hay nhầm</span>
                </button>
              )}
              <button
                type="button"
                onClick={handleRestartAll}
                className="px-4 py-2.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl inline-flex items-center gap-1.5 cursor-pointer min-h-[42px]"
              >
                <RotateCw className="w-3.5 h-3.5" />
                <span>Học lại từ đầu</span>
              </button>
              <button
                type="button"
                onClick={onExit}
                className="px-4 py-2.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-xl cursor-pointer min-h-[42px]"
              >
                Về danh sách
              </button>
            </div>
          </div>
        ) : currentCard ? (
          <div className="w-full max-w-3xl space-y-4 my-auto">
            {/* MODE 1: FLASHCARD SRS */}
            {mode === 'flashcard' && (
              <div
                onClick={() => setIsFlipped((f) => !f)}
                className="bg-white rounded-2xl border border-slate-200 hover:border-teal-300 p-5 sm:p-8 space-y-6 cursor-pointer select-none transition-colors"
              >
                <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                  <span>{currentCard.partOfSpeech || 'Từ vựng'}</span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      speakJapanese(currentCard.reading || currentCard.word);
                    }}
                    className="px-3 py-1.5 rounded-xl bg-slate-50 hover:bg-teal-50 border border-slate-200 text-slate-700 hover:text-teal-800 inline-flex items-center gap-1.5 cursor-pointer font-semibold"
                  >
                    <Volume2 className="w-3.5 h-3.5 text-teal-700" />
                    <span>Nghe phát âm</span>
                  </button>
                </div>

                <div className="text-center py-6 space-y-2">
                  <div className="font-kanji text-4xl sm:text-5xl font-black text-slate-900 tracking-tight">
                    {currentCard.word}
                  </div>
                  {isFlipped && (
                    <div className="space-y-1.5 pt-2 animate-in fade-in duration-150">
                      <div className="flex items-center justify-center flex-wrap gap-2 text-sm">
                        {currentCard.reading && (
                          <span className="font-kanji font-bold text-teal-700 text-lg">
                            {currentCard.reading}
                          </span>
                        )}
                        {currentCard.hanViet && (
                          <span className="text-xs font-bold text-slate-500 uppercase">
                            · {currentCard.hanViet}
                          </span>
                        )}
                      </div>
                      <p className="text-lg sm:text-xl font-bold text-slate-900">
                        {currentCard.meaning}
                      </p>
                      {currentCard.note && (
                        <p className="text-xs text-slate-600 max-w-lg mx-auto">
                          {currentCard.note}
                        </p>
                      )}
                    </div>
                  )}
                </div>

                {!isFlipped ? (
                  <div className="flex flex-col items-center gap-3 pt-2">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setIsFlipped(true);
                      }}
                      className="px-6 py-3 text-xs sm:text-sm font-bold text-white bg-teal-700 hover:bg-teal-800 rounded-xl inline-flex items-center gap-2 cursor-pointer min-h-[44px]"
                    >
                      <Eye className="w-4 h-4" />
                      <span>Lật xem đáp án &amp; ví dụ (Space)</span>
                    </button>
                    <span className="text-[11px] text-slate-400">
                      Nhấp vào thẻ hoặc nhấn Space để lật
                    </span>
                  </div>
                ) : (
                  <div className="space-y-5 pt-2 border-t border-slate-100">
                    {currentCard.examples.length > 0 && (
                      <div className="space-y-2">
                        <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                          Câu ví dụ ({currentCard.examples.length})
                        </div>
                        <div className="space-y-2">
                          {currentCard.examples.map((ex) => {
                            const cleanJp = stripAnkiClozeTags(ex.jp);
                            return (
                              <div
                                key={ex.id}
                                className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 flex items-start justify-between gap-3"
                              >
                                <div className="space-y-0.5 min-w-0">
                                  <p className="font-kanji text-sm font-semibold text-slate-900">
                                    {cleanJp}
                                  </p>
                                  {ex.kana && (
                                    <p className="font-kanji text-xs text-slate-500">{ex.kana}</p>
                                  )}
                                  <p className="text-xs text-slate-700">{ex.vi}</p>
                                </div>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    speakJapanese(cleanJp);
                                  }}
                                  className="p-1.5 rounded-lg text-slate-500 hover:text-teal-700 hover:bg-white cursor-pointer shrink-0"
                                  title="Nghe câu ví dụ"
                                >
                                  <Volume2 className="w-4 h-4" />
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    <div
                      onClick={(e) => e.stopPropagation()}
                      className="grid grid-cols-3 gap-2.5"
                    >
                      {(
                        [
                          { rating: 'hard' as SrsRating, label: '1 · Khó', cls: 'bg-rose-50 hover:bg-rose-100 text-rose-800 border-rose-200' },
                          { rating: 'good' as SrsRating, label: '2 · Nhớ', cls: 'bg-teal-50 hover:bg-teal-100 text-teal-800 border-teal-200' },
                          { rating: 'easy' as SrsRating, label: '3 · Dễ', cls: 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border-emerald-200' },
                        ] as const
                      ).map((btn) => (
                        <button
                          key={btn.rating}
                          type="button"
                          onClick={() => handleFlashcardRate(btn.rating)}
                          className={`py-2.5 px-3 rounded-xl border text-center transition-colors cursor-pointer min-h-[48px] ${btn.cls}`}
                        >
                          <div className="text-xs sm:text-sm font-bold">{btn.label}</div>
                          <div className="text-[11px] opacity-80 tabular-nums">
                            {previewNextIntervals(currentCard.srsState, DEFAULT_SRS_CONFIG)[btn.rating]}
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* MODE 2: QUIZ TRẮC NGHIỆM */}
            {mode === 'quiz' && (
              <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-7 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="inline-flex p-1 bg-slate-100 rounded-xl gap-1">
                    {(
                      [
                        { id: 'word-to-meaning', label: 'Từ → Nghĩa' },
                        { id: 'meaning-to-word', label: 'Nghĩa → Từ' },
                        { id: 'reading-to-word', label: 'Âm đọc / Nghe → Từ' },
                      ] as const
                    ).map((d) => (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => {
                          setQuizDirection(d.id);
                          setSelectedOptionId(null);
                        }}
                        className={`px-2.5 py-1.5 text-xs font-semibold rounded-lg cursor-pointer whitespace-nowrap ${
                          quizDirection === d.id
                            ? 'bg-white text-teal-800 shadow-2xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {d.label}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => speakJapanese(currentCard.reading || currentCard.word)}
                    className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-50 hover:bg-teal-50 border border-slate-200 rounded-xl inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Volume2 className="w-3.5 h-3.5 text-teal-700" />
                    <span>Nghe</span>
                  </button>
                </div>

                {quizOptions.length < 2 ? (
                  <div className="p-6 rounded-xl bg-slate-50 border border-slate-200 text-center space-y-2 text-xs text-slate-600">
                    <p>Cần tối thiểu 2 từ vựng để tạo câu hỏi trắc nghiệm Quiz.</p>
                    <button
                      type="button"
                      onClick={() => handleModeSwitch('flashcard')}
                      className="px-3.5 py-2 font-bold text-teal-800 bg-teal-50 border border-teal-200 rounded-xl cursor-pointer"
                    >
                      Chuyển sang Flashcard
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="text-center py-3 space-y-1.5">
                      <div className="text-xs text-slate-500">
                        {quizDirection === 'word-to-meaning'
                          ? 'Chọn nghĩa tiếng Việt đúng cho từ:'
                          : quizDirection === 'meaning-to-word'
                          ? 'Chọn từ tiếng Nhật đúng với nghĩa:'
                          : 'Nghe / xem cách đọc và chọn từ đúng:'}
                      </div>
                      <div
                        className={
                          quizDirection === 'meaning-to-word'
                            ? 'text-xl sm:text-2xl font-extrabold text-slate-900'
                            : 'font-kanji text-3xl sm:text-4xl font-black text-slate-900'
                        }
                      >
                        {quizDirection === 'word-to-meaning'
                          ? currentCard.word
                          : quizDirection === 'meaning-to-word'
                          ? currentCard.meaning
                          : currentCard.reading || currentCard.word}
                      </div>
                      {quizDirection === 'reading-to-word' && currentCard.partOfSpeech && (
                        <div className="text-xs text-slate-500">{currentCard.partOfSpeech}</div>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {quizOptions.map((opt, idx) => {
                        const isPicked = selectedOptionId === opt.id;
                        const isRevealed = selectedOptionId !== null;
                        let cardClass =
                          'bg-slate-50/70 hover:bg-teal-50/60 border-slate-200 text-slate-800';
                        if (isRevealed) {
                          if (opt.isCorrect) {
                            cardClass = 'bg-emerald-50 border-emerald-500 text-emerald-900';
                          } else if (isPicked && !opt.isCorrect) {
                            cardClass = 'bg-rose-50 border-rose-400 text-rose-900';
                          } else {
                            cardClass = 'bg-slate-50 border-slate-200 text-slate-400 opacity-75';
                          }
                        }

                        return (
                          <button
                            key={opt.id}
                            type="button"
                            disabled={isRevealed}
                            onClick={() => handlePickQuizOption(opt)}
                            className={`p-3.5 rounded-xl border text-left transition-colors flex items-center justify-between gap-3 cursor-pointer disabled:cursor-default min-h-[56px] ${cardClass}`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span className="w-6 h-6 rounded-lg bg-white border border-slate-200 text-[11px] font-bold text-slate-500 flex items-center justify-center shrink-0 tabular-nums">
                                {idx + 1}
                              </span>
                              <div className="min-w-0">
                                <div className="text-sm font-bold truncate font-kanji">
                                  {opt.label}
                                </div>
                                {opt.subLabel && (
                                  <div className="text-[11px] opacity-75 truncate">
                                    {opt.subLabel}
                                  </div>
                                )}
                              </div>
                            </div>

                            {isRevealed && opt.isCorrect && (
                              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                            )}
                            {isRevealed && isPicked && !opt.isCorrect && (
                              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                            )}
                          </button>
                        );
                      })}
                    </div>

                    {selectedOptionId !== null && (
                      <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="space-y-0.5 text-xs">
                          <div className="font-bold text-slate-900">
                            <span className="font-kanji text-sm mr-1.5">{currentCard.word}</span>
                            {currentCard.reading && (
                              <span className="font-kanji text-teal-700 mr-1.5">
                                ({currentCard.reading})
                              </span>
                            )}
                            <span>· {currentCard.meaning}</span>
                          </div>
                          {currentCard.examples[0] && (
                            <p className="text-slate-600 font-kanji">
                              {stripAnkiClozeTags(currentCard.examples[0].jp)} —{' '}
                              <span className="font-sans">{currentCard.examples[0].vi}</span>
                            </p>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={goNext}
                          className="px-4 py-2.5 text-xs font-bold text-white bg-teal-700 hover:bg-teal-800 rounded-xl inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap"
                        >
                          <span>Câu tiếp (Enter)</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </>
                )}
              </div>
            )}

            {/* MODE 3: ĐIỀN VÀO CHỖ TRỐNG */}
            {mode === 'fill' && (
              <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-7 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 font-bold text-slate-700">
                    <PenLine className="w-4 h-4 text-teal-700" />
                    <span>Điền từ thích hợp vào chỗ trống</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="inline-flex items-center gap-1.5 text-slate-600 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={acceptKanaInFill}
                        onChange={(e) => setAcceptKanaInFill(e.target.checked)}
                        className="rounded border-slate-300 text-teal-700"
                      />
                      <span>Chấp nhận gõ Kana</span>
                    </label>
                    {currentCard.reading && (
                      <button
                        type="button"
                        onClick={() => setShowFillKanaHint((v) => !v)}
                        className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold cursor-pointer"
                      >
                        {showFillKanaHint ? 'Ẩn Kana' : 'Gợi ý Kana'}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setShowFillFirstCharHint((v) => !v)}
                      className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold cursor-pointer"
                    >
                      Gợi ý chữ đầu
                    </button>
                  </div>
                </div>

                {activeExample && activeExample.seg ? (
                  <div className="p-4 sm:p-5 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
                    <div className="font-kanji text-xl sm:text-2xl font-bold text-slate-900 leading-relaxed">
                      <span>{activeExample.seg.before}</span>
                      <span
                        className={`inline-flex items-center justify-center min-w-[72px] px-2.5 py-0.5 mx-1 rounded-lg border-2 border-dashed ${
                          fillChecked === 'correct'
                            ? 'border-emerald-500 bg-emerald-50 text-emerald-800'
                            : fillChecked === 'wrong'
                            ? 'border-rose-400 bg-rose-50 text-rose-800'
                            : 'border-teal-400 bg-white text-teal-700'
                        }`}
                      >
                        {fillChecked !== null
                          ? activeExample.seg.answer
                          : fillInput.trim() || '______'}
                      </span>
                      <span>{activeExample.seg.after}</span>
                    </div>

                    <p className="text-xs sm:text-sm text-slate-700">{activeExample.ex.vi}</p>
                    <p className="text-xs text-slate-500">
                      Nghĩa từ mục tiêu: <strong className="text-slate-800">{currentCard.meaning}</strong>
                      {currentCard.partOfSpeech ? ` · ${currentCard.partOfSpeech}` : ''}
                    </p>
                  </div>
                ) : (
                  <div className="p-4 sm:p-5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                    <div className="text-xs text-amber-700 font-medium">
                      Từ này chưa có câu ví dụ khớp tự động — hãy nhớ và gõ từ theo nghĩa tiếng Việt:
                    </div>
                    <div className="text-lg sm:text-xl font-extrabold text-slate-900">
                      {currentCard.meaning}
                    </div>
                    {currentCard.partOfSpeech && (
                      <div className="text-xs text-slate-500">{currentCard.partOfSpeech}</div>
                    )}
                  </div>
                )}

                {(showFillKanaHint || showFillFirstCharHint) && (
                  <div className="px-3.5 py-2 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex flex-wrap gap-3">
                    {showFillKanaHint && currentCard.reading && (
                      <span>
                        Âm đọc: <strong className="font-kanji">{currentCard.reading}</strong>
                      </span>
                    )}
                    {showFillFirstCharHint && (
                      <span>
                        Chữ đầu:{' '}
                        <strong className="font-kanji">
                          {Array.from(activeExample?.seg?.answer || currentCard.word)[0]}…
                        </strong>
                      </span>
                    )}
                  </div>
                )}

                <form onSubmit={handleCheckFill} className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={fillInput}
                    disabled={fillChecked !== null}
                    onChange={(e) => setFillInput(e.target.value)}
                    placeholder="Nhập từ tiếng Nhật (Kanji hoặc Kana)..."
                    className="flex-1 h-11 px-3.5 rounded-xl border border-slate-300 bg-white text-sm font-kanji font-semibold focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-700 disabled:bg-slate-100"
                    autoFocus
                  />
                  {fillChecked === null ? (
                    <button
                      type="submit"
                      disabled={!fillInput.trim()}
                      className="px-5 h-11 text-xs font-bold text-white bg-teal-700 hover:bg-teal-800 disabled:bg-slate-200 disabled:text-slate-400 rounded-xl cursor-pointer whitespace-nowrap"
                    >
                      Kiểm tra
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={goNext}
                      className="px-5 h-11 text-xs font-bold text-white bg-teal-700 hover:bg-teal-800 rounded-xl inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      <span>Tiếp theo</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </form>

                {fillChecked !== null && (
                  <div
                    className={`p-3.5 rounded-xl border text-xs flex items-center justify-between gap-3 ${
                      fillChecked === 'correct'
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                        : 'bg-rose-50 border-rose-200 text-rose-900'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      {fillChecked === 'correct' ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      ) : (
                        <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                      )}
                      <div>
                        <span className="font-bold mr-1.5">
                          {fillChecked === 'correct' ? 'Chính xác!' : 'Chưa đúng.'}
                        </span>
                        <span>
                          Đáp án:{' '}
                          <strong className="font-kanji">
                            {activeExample?.seg?.answer || currentCard.word}
                          </strong>
                          {currentCard.reading ? ` (${currentCard.reading})` : ''}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        speakJapanese(
                          activeExample
                            ? stripAnkiClozeTags(activeExample.ex.jp)
                            : currentCard.reading || currentCard.word
                        )
                      }
                      className="p-1.5 rounded-lg bg-white/80 hover:bg-white text-slate-700 cursor-pointer shrink-0"
                      title="Nghe phát âm"
                    >
                      <Volume2 className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* MODE 4: CLOZE KIỂU ANKI (ĐOÁN CHỮ TRONG TỪ & TRONG CÂU) */}
            {mode === 'cloze' && (
              <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-7 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="inline-flex p-1 bg-slate-100 rounded-xl gap-1">
                    {(
                      [
                        { id: 'mixed', label: 'Kết hợp Từ & Câu' },
                        { id: 'word', label: 'Cloze trong từ' },
                        { id: 'sentence', label: 'Cloze trong câu' },
                      ] as const
                    ).map((sub) => (
                      <button
                        key={sub.id}
                        type="button"
                        onClick={() => {
                          setClozeSubMode(sub.id);
                          resetCardInteractionState();
                        }}
                        className={`px-2.5 py-1.5 text-xs font-semibold rounded-lg cursor-pointer whitespace-nowrap ${
                          clozeSubMode === sub.id
                            ? 'bg-white text-teal-800 shadow-2xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {sub.label}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowClozeReadingHint((v) => !v)}
                    className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <HelpCircle className="w-3.5 h-3.5 text-teal-700" />
                    <span>{showClozeReadingHint ? 'Ẩn âm đọc' : 'Hiện âm đọc'}</span>
                  </button>
                </div>

                {effectiveClozeKind === 'word' && wordCloze ? (
                  <div className="space-y-5">
                    <div className="text-center space-y-2 py-2">
                      <div className="text-xs text-slate-500">
                        Đoán chữ còn thiếu trong từ vựng sau:
                      </div>

                      <div className="flex items-center justify-center flex-wrap gap-2 py-2">
                        {wordCloze.tokens.map((tok) => {
                          if (!tok.masked) {
                            return (
                              <span
                                key={tok.index}
                                className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-center font-kanji text-3xl sm:text-4xl font-black text-slate-900"
                              >
                                {tok.char}
                              </span>
                            );
                          }

                          return (
                            <span
                              key={tok.index}
                              className={`w-14 h-14 sm:w-16 sm:h-16 rounded-2xl border-2 border-dashed flex items-center justify-center font-kanji text-3xl sm:text-4xl font-black ${
                                clozeResult === 'correct'
                                  ? 'border-emerald-500 bg-emerald-50 text-emerald-800'
                                  : clozeResult === 'wrong'
                                  ? 'border-rose-400 bg-rose-50 text-rose-800'
                                  : 'border-teal-500 bg-teal-50/50 text-teal-700'
                              }`}
                            >
                              {clozeResult !== null ? tok.char : '？'}
                            </span>
                          );
                        })}
                      </div>

                      <div className="space-y-1">
                        <p className="text-base sm:text-lg font-bold text-slate-900">
                          {currentCard.meaning}
                        </p>
                        <div className="flex items-center justify-center flex-wrap gap-2 text-xs text-slate-500">
                          {currentCard.hanViet && (
                            <span className="font-bold uppercase text-slate-600">
                              {currentCard.hanViet}
                            </span>
                          )}
                          {showClozeReadingHint && currentCard.reading && (
                            <span className="font-kanji font-semibold text-teal-700">
                              · {currentCard.reading}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Quick Character Chip Selection */}
                    <div className="space-y-2">
                      <div className="text-xs font-semibold text-slate-500 text-center">
                        Chọn nhanh chữ còn thiếu hoặc gõ trực tiếp bên dưới:
                      </div>
                      <div className="flex flex-wrap items-center justify-center gap-2">
                        {wordCloze.choices.map((ch) => {
                          const isAns = ch === wordCloze.missingAnswer;
                          const isPicked = clozePickedChar === ch;
                          let cls =
                            'bg-slate-50 hover:bg-teal-50 border-slate-200 hover:border-teal-400 text-slate-900';
                          if (clozeResult !== null) {
                            if (isAns) {
                              cls = 'bg-emerald-50 border-emerald-500 text-emerald-900';
                            } else if (isPicked && !isAns) {
                              cls = 'bg-rose-50 border-rose-400 text-rose-800';
                            } else {
                              cls = 'bg-slate-50 border-slate-200 text-slate-400 opacity-60';
                            }
                          }
                          return (
                            <button
                              key={ch}
                              type="button"
                              disabled={clozeResult !== null}
                              onClick={() => handleWordClozeAnswer(ch, true)}
                              className={`w-12 h-12 rounded-xl border font-kanji text-xl font-bold flex items-center justify-center transition-colors cursor-pointer disabled:cursor-default ${cls}`}
                            >
                              {ch}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        handleWordClozeAnswer(clozeInput, false);
                      }}
                      className="flex flex-col sm:flex-row gap-2"
                    >
                      <input
                        type="text"
                        value={clozeInput}
                        disabled={clozeResult !== null}
                        onChange={(e) => setClozeInput(e.target.value)}
                        placeholder={`Gõ chữ còn thiếu (${wordCloze.missingAnswer}) hoặc cả từ...`}
                        className="flex-1 h-11 px-3.5 rounded-xl border border-slate-300 bg-white text-sm font-kanji font-semibold focus:outline-none focus:border-teal-700 disabled:bg-slate-100"
                      />
                      {clozeResult === null ? (
                        <button
                          type="submit"
                          disabled={!clozeInput.trim()}
                          className="px-5 h-11 text-xs font-bold text-white bg-teal-700 hover:bg-teal-800 disabled:bg-slate-200 disabled:text-slate-400 rounded-xl cursor-pointer whitespace-nowrap"
                        >
                          Kiểm tra
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={goNext}
                          className="px-5 h-11 text-xs font-bold text-white bg-teal-700 hover:bg-teal-800 rounded-xl inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                        >
                          <span>Từ tiếp theo</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </form>
                  </div>
                ) : activeExample && activeExample.seg ? (
                  /* SENTENCE CLOZE (Anki {{c1::...}} style) */
                  <div className="space-y-5">
                    <div className="p-4 sm:p-5 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
                      <div className="text-xs font-bold text-teal-800 flex items-center gap-1.5">
                        <Layers className="w-3.5 h-3.5" />
                        <span>Cloze trong ngữ cảnh câu</span>
                      </div>
                      <div className="font-kanji text-xl sm:text-2xl font-bold text-slate-900 leading-relaxed">
                        <span>{activeExample.seg.before}</span>
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 mx-1 rounded-lg border-2 ${
                            sentenceClozeRevealed
                              ? clozeResult === 'wrong'
                                ? 'border-rose-400 bg-rose-50 text-rose-800'
                                : 'border-emerald-500 bg-emerald-50 text-emerald-800'
                              : 'border-dashed border-teal-500 bg-white text-teal-700'
                          }`}
                        >
                          {sentenceClozeRevealed
                            ? activeExample.seg.answer
                            : activeExample.seg.hint
                            ? `[ ${activeExample.seg.hint} ]`
                            : '[ ... ]'}
                        </span>
                        <span>{activeExample.seg.after}</span>
                      </div>

                      <p className="text-xs sm:text-sm text-slate-700">{activeExample.ex.vi}</p>
                      {showClozeReadingHint && currentCard.reading && (
                        <p className="text-xs font-kanji text-teal-700 font-semibold">
                          Gợi ý âm đọc: {currentCard.reading}
                        </p>
                      )}
                    </div>

                    {!sentenceClozeRevealed ? (
                      <div className="space-y-3">
                        <form onSubmit={handleSentenceClozeCheck} className="flex flex-col sm:flex-row gap-2">
                          <input
                            type="text"
                            value={clozeInput}
                            onChange={(e) => setClozeInput(e.target.value)}
                            placeholder="Gõ phần bị che hoặc bấm Hiện đáp án kiểu Anki..."
                            className="flex-1 h-11 px-3.5 rounded-xl border border-slate-300 bg-white text-sm font-kanji font-semibold focus:outline-none focus:border-teal-700"
                          />
                          <button
                            type="submit"
                            disabled={!clozeInput.trim()}
                            className="px-4 h-11 text-xs font-bold text-white bg-teal-700 hover:bg-teal-800 disabled:bg-slate-200 disabled:text-slate-400 rounded-xl cursor-pointer whitespace-nowrap"
                          >
                            Kiểm tra
                          </button>
                          <button
                            type="button"
                            onClick={() => setSentenceClozeRevealed(true)}
                            className="px-4 h-11 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Hiện đáp án (Space)</span>
                          </button>
                        </form>
                      </div>
                    ) : (
                      <div className="space-y-3 pt-1">
                        <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-3 text-xs">
                          <div>
                            <strong className="font-kanji text-sm text-slate-900 mr-1.5">
                              {currentCard.word}
                            </strong>
                            {currentCard.reading && (
                              <span className="font-kanji text-teal-700 mr-1.5">
                                ({currentCard.reading})
                              </span>
                            )}
                            <span className="text-slate-700">· {currentCard.meaning}</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => speakJapanese(stripAnkiClozeTags(activeExample.ex.jp))}
                            className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-600 hover:text-teal-700 cursor-pointer shrink-0"
                          >
                            <Volume2 className="w-4 h-4" />
                          </button>
                        </div>

                        {clozeResult !== null ? (
                          <div className="flex justify-end">
                            <button
                              type="button"
                              onClick={goNext}
                              className="px-5 py-2.5 text-xs font-bold text-white bg-teal-700 hover:bg-teal-800 rounded-xl inline-flex items-center gap-1.5 cursor-pointer"
                            >
                              <span>Tiếp theo</span>
                              <ArrowRight className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <div className="grid grid-cols-3 gap-2.5">
                            {(
                              [
                                { rating: 'hard' as SrsRating, label: 'Khó (Quên)', cls: 'bg-rose-50 hover:bg-rose-100 text-rose-800 border-rose-200' },
                                { rating: 'good' as SrsRating, label: 'Nhớ tốt', cls: 'bg-teal-50 hover:bg-teal-100 text-teal-800 border-teal-200' },
                                { rating: 'easy' as SrsRating, label: 'Quá dễ', cls: 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border-emerald-200' },
                              ] as const
                            ).map((b) => (
                              <button
                                key={b.rating}
                                type="button"
                                onClick={() => {
                                  recordOutcome(currentCard.id, b.rating !== 'hard', b.rating);
                                  goNext();
                                }}
                                className={`py-2.5 px-3 rounded-xl border text-xs font-bold cursor-pointer ${b.cls}`}
                              >
                                {b.label}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="p-6 rounded-xl bg-slate-50 border border-slate-200 text-center space-y-2 text-xs text-slate-600">
                    <Sparkles className="w-6 h-6 text-teal-600 mx-auto" />
                    <p>
                      Từ <strong className="font-kanji text-sm">{currentCard.word}</strong> chỉ có
                      1 ký tự và chưa có câu ví dụ cho Cloze. Hãy thêm câu ví dụ hoặc chuyển sang
                      Flashcard!
                    </p>
                    <button
                      type="button"
                      onClick={goNext}
                      className="px-4 py-2 text-xs font-bold text-white bg-teal-700 hover:bg-teal-800 rounded-xl cursor-pointer"
                    >
                      Bỏ qua từ này
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        ) : null}
      </div>
    </div>
  );
};
