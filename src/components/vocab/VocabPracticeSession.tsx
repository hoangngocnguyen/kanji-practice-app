import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  Headphones,
  HelpCircle,
  Layers,
  PenLine,
  RotateCcw,
  RotateCw,
  ThumbsUp,
  Volume2,
  X,
  Zap,
} from 'lucide-react';
import {
  CardReviewDirection,
  SrsRating,
  SrsState,
} from '../../types/deck';
import {
  VocabCard,
  VocabPracticeMode,
  VocabReviewItem,
} from '../../types/vocab';
import {
  expandVocabCardsToReviewItems,
  isVocabCardDue,
  isVocabCardTwoWay,
  useVocab,
} from '../../context/VocabContext';
import { useKanji } from '../../context/KanjiContext';
import { speakJapanese, stopJapaneseSpeech } from '../../utils/speech';
import { previewNextIntervals } from '../../utils/srsAlgorithm';
import {
  recordVocabMistake,
  recordVocabSuccess,
  VocabMistakeSource,
} from '../../services/vocabMistakeBankService';
import {
  buildSentenceCloze,
  buildWordClozeChallenge,
  normalizeVocabText,
  stripAnkiClozeTags,
} from '../../utils/vocabParser';
import {
  extractUniqueHanChars,
  isHanKanjiChar,
  suggestWordHanViet,
} from '../../utils/vocabKanjiUtils';
import { InteractiveKanjiText } from './InteractiveKanjiText';
import { KanjiBreakdownStrip } from './KanjiBreakdownStrip';
import { useSelectionSafePointer } from '../../utils/selectionInteraction';
import { KanaMode, romajiToKana } from '../../utils/romajiConverter';
import { useJapaneseIme } from '../../utils/useJapaneseIme';
import { ImeCandidatePopover } from '../ImeCandidatePopover';

interface VocabPracticeSessionProps {
  title: string;
  cards: VocabCard[];
  allPoolCards: VocabCard[];
  initialMode?: VocabPracticeMode;
  onExit: () => void;
}

type QuizDirection = 'word-to-meaning' | 'meaning-to-word' | 'reading-to-word';
type ClozeSubMode = 'mixed' | 'word' | 'sentence';
type DictationScope = 'word' | 'sentence';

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
  { id: 'dictation', label: 'Nghe chép' },
];

function normalizeDictationComparison(text: string): string {
  return normalizeVocabText(text)
    .replace(/[。、．，.!！?？「」『』（）()・\s]/g, '')
    .trim();
}

function getFrontWordSizeClass(word: string): string {
  const len = Array.from(word || '').length;
  if (len <= 3) return 'text-6xl sm:text-8xl lg:text-[116px]';
  if (len <= 5) return 'text-5xl sm:text-7xl lg:text-8xl';
  if (len <= 8) return 'text-4xl sm:text-6xl lg:text-7xl';
  return 'text-3xl sm:text-5xl lg:text-6xl';
}

function getBackWordSizeClass(word: string): string {
  const len = Array.from(word || '').length;
  if (len <= 2) return 'text-5xl sm:text-6xl lg:text-7xl';
  if (len <= 4) return 'text-4xl sm:text-5xl lg:text-[52px]';
  if (len <= 7) return 'text-3xl sm:text-4xl lg:text-[42px]';
  return 'text-2xl sm:text-3xl lg:text-4xl';
}

function shuffleList<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export const VocabPracticeSession: React.FC<VocabPracticeSessionProps> = ({
  title,
  cards,
  allPoolCards,
  initialMode = 'flashcard',
  onExit,
}) => {
  const { submitCardReview, srsConfig } = useVocab();
  const { inspectedKanji, enrichedDetails, openKanjiPracticeModal } = useKanji();

  const [mode, setMode] = useState<VocabPracticeMode>(initialMode);
  const [sessionCards, setSessionCards] = useState<VocabCard[]>(() => [...cards]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [sessionRunId, setSessionRunId] = useState(0);
  const [isFinished, setIsFinished] = useState(false);

  // Track missed/hard cards in session for instant retry
  const [correctCount, setCorrectCount] = useState(0);
  const [attemptedCount, setAttemptedCount] = useState(0);
  const [missedCardIds, setMissedCardIds] = useState<string[]>([]);

  // Flashcard state
  const [isFlipped, setIsFlipped] = useState(false);
  const [directionFilter, setDirectionFilter] = useState<'all' | CardReviewDirection>('all');
  const [preferDueTurns, setPreferDueTurns] = useState<boolean>(() =>
    cards.some((c) => isVocabCardDue(c))
  );
  const [showReverseHint, setShowReverseHint] = useState(false);
  const cardPointer = useSelectionSafePointer();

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

  // Dictation state
  const [dictationScope, setDictationScope] = useState<DictationScope>('word');
  const [dictationRate, setDictationRate] = useState<number>(0.85);
  const [dictationAutoPlay, setDictationAutoPlay] = useState<boolean>(true);
  const [dictationInput, setDictationInput] = useState('');
  const [dictationImeMode, setDictationImeMode] = useState<KanaMode>(() => {
    try {
      const saved = localStorage.getItem('vocab_dictation_ime_mode');
      if (saved === 'off' || saved === 'hiragana' || saved === 'katakana' || saved === 'kanji') {
        return saved;
      }
    } catch {}
    return 'hiragana';
  });
  const [dictationChecked, setDictationChecked] = useState<'correct' | 'wrong' | null>(null);
  const [showDictationMeaningHint, setShowDictationMeaningHint] = useState(false);
  const [showDictationFirstCharHint, setShowDictationFirstCharHint] = useState(false);
  const [isDictationSpeaking, setIsDictationSpeaking] = useState(false);

  const dictationIme = useJapaneseIme<HTMLInputElement>({
    value: dictationInput,
    onChange: setDictationInput,
    mode: dictationImeMode,
  });

  const handleDictationImeModeChange = useCallback(
    (nextMode: KanaMode) => {
      setDictationImeMode(nextMode);
      dictationIme.closeIme();
      try {
        localStorage.setItem('vocab_dictation_ime_mode', nextMode);
      } catch {}
      if (nextMode === 'hiragana' || nextMode === 'katakana') {
        setDictationInput((prev) => romajiToKana(prev, nextMode, false));
      }
      window.setTimeout(() => {
        dictationIme.inputRef.current?.focus();
      }, 0);
    },
    [dictationIme]
  );

  const [lastGradedBanner, setLastGradedBanner] = useState<{
    cardId: string;
    rating: SrsRating;
    intervalLabel: string;
    baselineSrsState: SrsState;
  } | null>(null);

  const hasTwoWayCards = useMemo(
    () => cards.some((c) => isVocabCardTwoWay(c)),
    [cards]
  );

  const flashcardQueue = useMemo<VocabReviewItem[]>(() => {
    if (preferDueTurns) {
      const dueQueue = expandVocabCardsToReviewItems(sessionCards, {
        onlyDue: true,
        directionFilter,
      });
      if (dueQueue.length > 0) return dueQueue;
    }
    return expandVocabCardsToReviewItems(sessionCards, {
      onlyDue: false,
      directionFilter,
    });
  }, [sessionCards, preferDueTurns, directionFilter]);

  const currentReviewItem =
    mode === 'flashcard' ? flashcardQueue[currentIndex] || null : null;
  const currentCard =
    mode === 'flashcard'
      ? currentReviewItem?.card || null
      : sessionCards[currentIndex] || null;
  const currentDirection: CardReviewDirection =
    mode === 'flashcard' ? currentReviewItem?.direction || 'forward' : 'forward';
  const activeStageLength =
    mode === 'flashcard' ? flashcardQueue.length : sessionCards.length;

  const distractorPool = allPoolCards.length >= sessionCards.length ? allPoolCards : sessionCards;
  const currentCardRef = useRef<VocabCard | null>(currentCard);
  currentCardRef.current = currentCard;
  const distractorPoolRef = useRef<VocabCard[]>(distractorPool);
  distractorPoolRef.current = distractorPool;
  const lastGradedBannerRef = useRef(lastGradedBanner);
  lastGradedBannerRef.current = lastGradedBanner;

  const resetCardInteractionState = useCallback(() => {
    stopJapaneseSpeech();
    setIsFlipped(false);
    setShowReverseHint(false);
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
    setDictationInput('');
    setDictationChecked(null);
    setShowDictationMeaningHint(false);
    setShowDictationFirstCharHint(false);
    setIsDictationSpeaking(false);
    dictationIme.closeIme();
    setLastGradedBanner(null);
  }, [dictationIme.closeIme]);

  const handleModeSwitch = (nextMode: VocabPracticeMode) => {
    stopJapaneseSpeech();
    setMode(nextMode);
    setCurrentIndex(0);
    setIsFinished(false);
    setSessionRunId((r) => r + 1);
    resetCardInteractionState();
  };

  const handleDirectionFilterChange = (nextDir: 'all' | CardReviewDirection) => {
    setDirectionFilter(nextDir);
    setCurrentIndex(0);
    setIsFinished(false);
    resetCardInteractionState();
  };

  const recordOutcome = useCallback(
    (
      cardId: string,
      isCorrect: boolean,
      source: VocabMistakeSource,
      explicitRating?: SrsRating,
      reviewOpts?: {
        direction?: CardReviewDirection;
        baselineSrsState?: SrsState;
      }
    ) => {
      if (
        !reviewOpts?.direction &&
        lastGradedBannerRef.current &&
        lastGradedBannerRef.current.cardId === cardId
      ) {
        return;
      }

      const appliedRating: SrsRating = explicitRating || (isCorrect ? 'good' : 'hard');
      const card =
        sessionCards.find((c) => c.id === cardId) ||
        allPoolCards.find((c) => c.id === cardId);

      setAttemptedCount((n) => n + 1);
      if (isCorrect) {
        setCorrectCount((n) => n + 1);
        void recordVocabSuccess(cardId);
      } else {
        setMissedCardIds((prev) => (prev.includes(cardId) ? prev : [...prev, cardId]));
        if (card) {
          void recordVocabMistake(card, source);
        }
      }

      if (card) {
        const direction = reviewOpts?.direction;
        const baselineSrsState = reviewOpts?.baselineSrsState ?? card.srsState;
        const res = submitCardReview(cardId, appliedRating, {
          ...(direction ? { direction } : {}),
          baselineSrsState,
        });
        if (res.updated && !direction) {
          setLastGradedBanner({
            cardId,
            rating: appliedRating,
            intervalLabel: res.intervalLabel,
            baselineSrsState,
          });
        }
      }
    },
    [submitCardReview, sessionCards, allPoolCards]
  );

  const handleOverrideGradedRating = useCallback(
    (newRating: SrsRating) => {
      if (!lastGradedBanner) return;
      if (newRating === lastGradedBanner.rating) return;

      const oldRating = lastGradedBanner.rating;
      const cardId = lastGradedBanner.cardId;
      const res = submitCardReview(cardId, newRating, {
        baselineSrsState: lastGradedBanner.baselineSrsState,
        skipStats: true,
      });

      const wasCorrect = oldRating !== 'hard';
      const nowCorrect = newRating !== 'hard';
      if (wasCorrect !== nowCorrect) {
        setCorrectCount((n) => Math.max(0, n + (nowCorrect ? 1 : -1)));
        if (nowCorrect) {
          setMissedCardIds((prev) => prev.filter((id) => id !== cardId));
          void recordVocabSuccess(cardId);
        } else {
          setMissedCardIds((prev) => (prev.includes(cardId) ? prev : [...prev, cardId]));
        }
      }

      if (res.updated) {
        setLastGradedBanner({
          ...lastGradedBanner,
          rating: newRating,
          intervalLabel: res.intervalLabel,
        });
      }
    },
    [lastGradedBanner, submitCardReview]
  );

  const goPrev = useCallback(() => {
    if (currentIndex <= 0) return;
    setCurrentIndex((i) => i - 1);
    resetCardInteractionState();
  }, [currentIndex, resetCardInteractionState]);

  const goNext = useCallback(() => {
    if (currentIndex + 1 >= activeStageLength) {
      setIsFinished(true);
      return;
    }
    setCurrentIndex((i) => i + 1);
    resetCardInteractionState();
  }, [currentIndex, activeStageLength, resetCardInteractionState]);

  const handleFlashcardRate = useCallback(
    (rating: SrsRating) => {
      if (!currentCard) return;
      const direction: CardReviewDirection =
        currentReviewItem?.direction || 'forward';
      const baselineSrsState =
        currentReviewItem?.srsState ?? currentCard.srsState;
      recordOutcome(currentCard.id, rating !== 'hard', 'srs', rating, {
        direction,
        baselineSrsState,
      });
      goNext();
    },
    [currentCard, currentReviewItem, recordOutcome, goNext]
  );

  // Build Quiz options once per card/index/direction so submitting an answer never reshuffles ABCD
  const quizOptions = useMemo<QuizOption[]>(() => {
    const targetCard = currentCardRef.current;
    if (!targetCard || mode !== 'quiz') return [];

    const pool = distractorPoolRef.current;
    const randomizedOthers = shuffleList(pool.filter((c) => c.id !== targetCard.id));
    const others = [
      ...randomizedOthers.filter(
        (c) => c.partOfSpeech && c.partOfSpeech === targetCard.partOfSpeech
      ),
      ...randomizedOthers.filter(
        (c) => !c.partOfSpeech || c.partOfSpeech !== targetCard.partOfSpeech
      ),
    ];

    const pickedDistractors: VocabCard[] = [];
    const seenLabels = new Set<string>([
      quizDirection === 'word-to-meaning' ? targetCard.meaning.trim() : targetCard.word.trim(),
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

    return shuffleList([
      toOption(targetCard, true),
      ...pickedDistractors.map((d) => toOption(d, false)),
    ]);
  }, [currentCard?.id, currentIndex, mode, quizDirection, sessionRunId]);

  const handlePickQuizOption = useCallback(
    (opt: QuizOption) => {
      if (!currentCard || selectedOptionId !== null) return;
      setSelectedOptionId(opt.id);
      recordOutcome(currentCard.id, opt.isCorrect, 'quiz');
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

  // Word cloze challenge (frozen per card/index/run so answering never reshuffles choices)
  const wordCloze = useMemo(() => {
    const targetCard = currentCardRef.current;
    if (!targetCard || mode !== 'cloze') return null;
    return buildWordClozeChallenge(targetCard, distractorPoolRef.current, currentIndex);
  }, [currentCard?.id, currentIndex, mode, sessionRunId]);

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
    recordOutcome(currentCard.id, isCorrect, 'fill');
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
    recordOutcome(currentCard.id, isCorrect, 'cloze');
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
    recordOutcome(currentCard.id, isCorrect, 'cloze');
  };

  const dictationSentenceExample = useMemo(() => {
    if (!currentCard || currentCard.examples.length === 0) return null;
    const found = currentCard.examples.find((ex) => stripAnkiClozeTags(ex.jp).trim().length > 0);
    return found || null;
  }, [currentCard]);

  const effectiveDictationScope: DictationScope =
    dictationScope === 'sentence' && dictationSentenceExample ? 'sentence' : 'word';

  const dictationSpeechText = useMemo(() => {
    if (!currentCard) return '';
    if (effectiveDictationScope === 'sentence' && dictationSentenceExample) {
      return stripAnkiClozeTags(dictationSentenceExample.jp);
    }
    return currentCard.reading || currentCard.word;
  }, [currentCard, effectiveDictationScope, dictationSentenceExample]);

  const dictationExpectedAnswer = useMemo(() => {
    if (!currentCard) return '';
    if (effectiveDictationScope === 'sentence' && dictationSentenceExample) {
      return stripAnkiClozeTags(dictationSentenceExample.jp);
    }
    return currentCard.word;
  }, [currentCard, effectiveDictationScope, dictationSentenceExample]);

  const playDictationAudio = useCallback(
    (overrideRate?: number) => {
      if (!dictationSpeechText) return;
      speakJapanese(dictationSpeechText, {
        rate: overrideRate ?? dictationRate,
        onStart: () => setIsDictationSpeaking(true),
        onEnd: () => setIsDictationSpeaking(false),
        onError: () => setIsDictationSpeaking(false),
      });
    },
    [dictationSpeechText, dictationRate]
  );

  useEffect(() => {
    if (
      mode !== 'dictation' ||
      isFinished ||
      !currentCard ||
      !dictationAutoPlay ||
      dictationChecked !== null
    ) {
      return;
    }
    const timer = window.setTimeout(() => {
      playDictationAudio();
    }, 150);
    return () => {
      window.clearTimeout(timer);
      stopJapaneseSpeech();
      setIsDictationSpeaking(false);
    };
  }, [
    mode,
    isFinished,
    currentCard?.id,
    effectiveDictationScope,
    dictationAutoPlay,
    dictationChecked,
    playDictationAudio,
  ]);

  useEffect(() => {
    return () => {
      stopJapaneseSpeech();
    };
  }, []);

  const handleCheckDictation = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!currentCard || dictationChecked !== null) return;
    dictationIme.closeIme();

    const finalizedInput =
      dictationImeMode === 'hiragana' || dictationImeMode === 'katakana'
        ? romajiToKana(dictationInput, dictationImeMode, true)
        : dictationInput;
    if (finalizedInput !== dictationInput) {
      setDictationInput(finalizedInput);
    }

    const normInput = normalizeDictationComparison(finalizedInput);
    if (!normInput) return;

    const validTargets = new Set<string>();
    if (effectiveDictationScope === 'sentence' && dictationSentenceExample) {
      const cleanSentence = stripAnkiClozeTags(dictationSentenceExample.jp);
      if (cleanSentence) validTargets.add(normalizeDictationComparison(cleanSentence));
      if (dictationSentenceExample.kana) {
        validTargets.add(normalizeDictationComparison(dictationSentenceExample.kana));
      }
    } else {
      if (currentCard.word) validTargets.add(normalizeDictationComparison(currentCard.word));
      if (currentCard.reading) validTargets.add(normalizeDictationComparison(currentCard.reading));
    }

    const isCorrect = validTargets.has(normInput);
    setDictationChecked(isCorrect ? 'correct' : 'wrong');
    recordOutcome(currentCard.id, isCorrect, 'dictation');
  };

  // Keyboard shortcuts (defer to stacked Kanji modal when open)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (inspectedKanji) return;
      if (e.key === 'Escape') {
        stopJapaneseSpeech();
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
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault();
          goPrev();
        } else if (e.key === 'ArrowRight') {
          e.preventDefault();
          if (currentIndex + 1 < activeStageLength) {
            setCurrentIndex((i) => i + 1);
            resetCardInteractionState();
          }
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
      } else if (mode === 'dictation' && !isTyping) {
        if (e.key === 'Enter' && dictationChecked !== null) {
          e.preventDefault();
          goNext();
        } else if (e.key === 'r' || e.key === 'R') {
          e.preventDefault();
          playDictationAudio();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    inspectedKanji,
    onExit,
    isFinished,
    currentCard,
    currentIndex,
    activeStageLength,
    mode,
    isFlipped,
    handleFlashcardRate,
    quizOptions,
    selectedOptionId,
    handlePickQuizOption,
    goPrev,
    goNext,
    resetCardInteractionState,
    effectiveClozeKind,
    sentenceClozeRevealed,
    dictationChecked,
    playDictationAudio,
  ]);

  const handleRestartMissed = () => {
    const missedSet = new Set(missedCardIds);
    const subset = cards.filter((c) => missedSet.has(c.id));
    if (subset.length === 0) return;
    setPreferDueTurns(false);
    setSessionCards(subset);
    setCurrentIndex(0);
    setSessionRunId((r) => r + 1);
    setCorrectCount(0);
    setAttemptedCount(0);
    setMissedCardIds([]);
    setIsFinished(false);
    resetCardInteractionState();
  };

  const handleRestartAll = () => {
    setPreferDueTurns(false);
    setSessionCards([...cards]);
    setCurrentIndex(0);
    setSessionRunId((r) => r + 1);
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
    : activeStageLength > 0
    ? Math.round(((currentIndex + 1) / activeStageLength) * 100)
    : 100;
  const missedCards = cards.filter((c) => missedCardIds.includes(c.id));
  const isFullStageFlashcard = mode === 'flashcard' && !isFinished && Boolean(currentCard);
  const activeSrsState = currentReviewItem?.srsState ?? currentCard?.srsState;
  const srsIntervals = activeSrsState
    ? previewNextIntervals(activeSrsState, srsConfig)
    : null;

  const renderSrsGradedBanner = (targetCardId: string) => {
    if (!lastGradedBanner || lastGradedBanner.cardId !== targetCardId) return null;
    const isHard = lastGradedBanner.rating === 'hard';
    return (
      <div
        className={`rounded-xl border px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 text-xs ${
          isHard
            ? 'bg-rose-50/90 border-rose-200 text-rose-900'
            : 'bg-emerald-50/90 border-emerald-200 text-emerald-900'
        }`}
      >
        <div className="flex items-center gap-1.5 font-bold tabular-nums">
          {isHard ? (
            <AlertTriangle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
          ) : (
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
          )}
          <span>
            {isHard
              ? 'Đã tính mức Khó'
              : lastGradedBanner.rating === 'easy'
              ? 'Đã đổi sang mức Dễ'
              : 'Đã tự tính mức Tốt'}{' '}
            · Ôn lại sau {lastGradedBanner.intervalLabel}
          </span>
        </div>

        <div className="flex items-center gap-1 text-[11px]">
          <span className="text-slate-500 mr-0.5">Đổi mức:</span>
          {(
            [
              { id: 'hard' as SrsRating, label: 'Khó' },
              { id: 'good' as SrsRating, label: 'Tốt' },
              { id: 'easy' as SrsRating, label: 'Dễ' },
            ] as const
          ).map((opt) => {
            const active = lastGradedBanner.rating === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => handleOverrideGradedRating(opt.id)}
                className={`px-2 py-0.5 rounded-md font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? opt.id === 'hard'
                      ? 'bg-rose-600 text-white border-rose-700'
                      : opt.id === 'easy'
                      ? 'bg-emerald-700 text-white border-emerald-800'
                      : 'bg-teal-700 text-white border-teal-800'
                    : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-200'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-50 w-screen h-[100dvh] bg-slate-50 flex flex-col overflow-hidden">
      {/* Top Bar */}
      <header className="shrink-0 bg-white border-b border-slate-200 px-3.5 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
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
              {mode === 'flashcard' ? 'Lượt' : 'Thẻ'}{' '}
              <strong>{Math.min(currentIndex + 1, activeStageLength)}</strong> /{' '}
              {activeStageLength} · Đúng <strong>{correctCount}</strong>/{attemptedCount}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 max-w-full">
          {mode === 'flashcard' && hasTwoWayCards && (
            <div className="flex items-center gap-0.5 p-1 bg-slate-100 rounded-xl overflow-x-auto max-w-full">
              {(
                [
                  { id: 'all', label: '2 chiều' },
                  { id: 'forward', label: 'Thuận A→B' },
                  { id: 'reverse', label: 'Đảo B→A' },
                ] as const
              ).map((dir) => (
                <button
                  key={dir.id}
                  type="button"
                  onClick={() => handleDirectionFilterChange(dir.id)}
                  className={`px-2.5 py-1 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    directionFilter === dir.id
                      ? 'bg-white text-teal-800 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {dir.label}
                </button>
              ))}
            </div>
          )}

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
      <div
        className={
          isFullStageFlashcard
            ? 'flex-1 min-h-0 overflow-hidden p-2.5 sm:p-4 lg:px-6 lg:py-4 flex flex-col justify-between gap-2.5 sm:gap-3'
            : 'flex-1 min-h-0 overflow-y-auto overscroll-contain px-3.5 sm:px-6 py-6 flex flex-col items-center'
        }
      >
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
                Đã ôn <strong>{activeStageLength}</strong> {mode === 'flashcard' ? 'lượt' : 'từ'} · Độ chính xác{' '}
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
                          <InteractiveKanjiText
                            text={c.word}
                            stripCloze={false}
                            kanjiClassName="hover:text-teal-700 hover:bg-teal-50 rounded px-0.5 transition-colors cursor-pointer underline decoration-teal-300/70 underline-offset-2"
                          />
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
        ) : currentCard && mode === 'flashcard' ? (
          <div className="flex-1 min-h-0 flex flex-col justify-between gap-2.5 sm:gap-3">
            {/* Card Row + Desktop Left/Right Arrows */}
            <div className="flex-1 min-h-0 w-full flex items-stretch justify-center gap-2 sm:gap-3 lg:gap-4">
              {/* Desktop Left Arrow */}
              <button
                type="button"
                onClick={goPrev}
                disabled={currentIndex <= 0}
                className="hidden sm:flex self-center w-10 h-10 rounded-full bg-white border border-slate-200 hover:border-teal-300 hover:bg-teal-50 text-slate-600 hover:text-teal-800 disabled:opacity-30 disabled:pointer-events-none items-center justify-center shadow-2xs transition-all cursor-pointer shrink-0"
                title="Thẻ trước (←)"
                aria-label="Thẻ trước"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>

              {/* Expanded Full-Height Flashcard Container */}
              <div
                onPointerDown={cardPointer.onPointerDown}
                onPointerCancel={cardPointer.onPointerCancel}
                onClick={(e) => {
                  if (cardPointer.shouldSuppressClick(e)) return;
                  setIsFlipped((f) => !f);
                }}
                className="flex-1 min-w-0 h-full bg-white rounded-2xl border border-slate-200 shadow-sm p-3.5 sm:p-5 lg:p-6 flex flex-col justify-between select-text selection:bg-teal-100 selection:text-teal-950 cursor-pointer transition-transform duration-150 overflow-hidden"
              >
                {/* Card Metadata Header */}
                <div className="flex items-center justify-between text-xs text-slate-500 shrink-0 pb-2 border-b border-slate-100">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="font-semibold text-teal-800 shrink-0">Thẻ Từ vựng</span>
                    {currentDirection === 'reverse' && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-semibold text-sky-700 shrink-0">
                          Chiều đảo (B → A)
                        </span>
                      </>
                    )}
                    {currentCard.partOfSpeech && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="truncate">{currentCard.partOfSpeech}</span>
                      </>
                    )}
                  </div>
                  {(isFlipped || currentDirection !== 'reverse') && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        speakJapanese(currentCard.reading || currentCard.word);
                      }}
                      className="w-9 h-9 flex items-center justify-center text-slate-400 hover:text-teal-700 hover:bg-teal-50 rounded-xl transition-colors cursor-pointer shrink-0"
                      title="Nghe phát âm tiếng Nhật"
                      aria-label="Nghe phát âm từ đang học"
                    >
                      <Volume2 className="w-4 h-4" />
                    </button>
                  )}
                </div>

                {/* Card Center Content */}
                <div
                  className={`flex-1 min-h-0 flex flex-col py-2 sm:py-3 ${
                    isFlipped
                      ? 'overflow-y-auto sm:overflow-hidden overscroll-contain'
                      : 'overflow-y-auto overscroll-contain'
                  }`}
                >
                  {!isFlipped ? (
                    currentDirection === 'reverse' ? (
                      <div className="text-center space-y-4 my-auto px-4 max-w-2xl mx-auto">
                        <div className="space-y-2">
                          <div className="text-xs font-semibold text-slate-500">
                            Nghĩa tiếng Việt
                            {currentCard.partOfSpeech ? ` · ${currentCard.partOfSpeech}` : ''}
                          </div>
                          <div className="text-2xl sm:text-4xl lg:text-5xl font-extrabold text-slate-900 leading-snug text-balance">
                            {currentCard.meaning}
                          </div>
                        </div>

                        {(() => {
                          const hintHanViet =
                            currentCard.hanViet ||
                            suggestWordHanViet(currentCard.word, enrichedDetails);
                          if (!currentCard.reading && !hintHanViet) return null;
                          return (
                            <div className="pt-1 flex flex-col items-center gap-2">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setShowReverseHint((v) => !v);
                                }}
                                className="px-3 py-1.5 text-xs font-semibold text-teal-800 bg-teal-50 hover:bg-teal-100 border border-teal-200 rounded-xl inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                              >
                                <HelpCircle className="w-3.5 h-3.5 text-teal-700" />
                                <span>{showReverseHint ? 'Ẩn gợi ý' : 'Hiện gợi ý'}</span>
                              </button>
                              {showReverseHint && (
                                <div className="text-xs sm:text-sm text-slate-600 flex flex-wrap items-center justify-center gap-x-2 gap-y-1">
                                  {hintHanViet && (
                                    <span className="font-bold text-teal-800 uppercase">
                                      Hán-Việt: {hintHanViet}
                                    </span>
                                  )}
                                  {hintHanViet && currentCard.reading && (
                                    <span aria-hidden="true">·</span>
                                  )}
                                  {currentCard.reading && (
                                    <span className="font-mono font-semibold text-slate-700">
                                      Kana: {currentCard.reading}
                                    </span>
                                  )}
                                </div>
                              )}
                            </div>
                          );
                        })()}

                        <p className="text-xs sm:text-sm text-slate-400 select-none">
                          Hãy nhớ từ tiếng Nhật · Chạm vào thẻ hoặc nhấn Space để lật
                        </p>
                      </div>
                    ) : (
                      <div className="text-center space-y-4 my-auto px-4">
                        <div
                          className={`font-kanji font-black text-slate-900 tracking-wide leading-tight ${getFrontWordSizeClass(
                            currentCard.word
                          )}`}
                        >
                          {currentCard.word}
                        </div>
                        <p className="text-xs sm:text-sm text-slate-400 select-none">
                          Chạm vào thẻ hoặc nhấn Space để lật
                        </p>
                      </div>
                    )
                  ) : (
                    <div className="w-full sm:h-full sm:min-h-0 animate-in fade-in duration-150">
                      <div className="w-full sm:h-full sm:min-h-0 grid grid-cols-1 sm:grid-cols-[2fr_3fr] gap-4 sm:gap-0 items-stretch">
                        {/* Left Column (40%): Vertically Centered Word + Reading + Han-Viet + Kanji Breakdown + Note */}
                        <div className="sm:h-full sm:min-h-0 sm:overflow-y-auto sm:border-r sm:border-slate-100 sm:pr-6 flex flex-col">
                          <div className="my-auto text-center space-y-2.5 py-2 w-full">
                            <div
                              className={`font-kanji font-black text-teal-900 leading-tight break-words ${getBackWordSizeClass(
                                currentCard.word
                              )}`}
                            >
                              <InteractiveKanjiText
                                text={currentCard.word}
                                stripCloze={false}
                                kanjiClassName="hover:text-teal-700 hover:bg-teal-50 rounded-xl px-1 transition-colors cursor-pointer underline decoration-teal-300/80 decoration-2 underline-offset-4"
                              />
                            </div>

                            {currentCard.reading && (
                              <div className="font-mono text-sm sm:text-base lg:text-lg font-bold text-slate-700">
                                {currentCard.reading}
                              </div>
                            )}

                            {(() => {
                              const displayHv =
                                currentCard.hanViet ||
                                suggestWordHanViet(currentCard.word, enrichedDetails);
                              if (!displayHv) return null;
                              return (
                                <div className="text-sm sm:text-base font-bold text-teal-700 uppercase">
                                  {displayHv}
                                </div>
                              );
                            })()}

                            <KanjiBreakdownStrip
                              text={currentCard.word}
                              align="center"
                              label="Nhấp chữ Kanji để tra cứu:"
                              className="pt-1"
                            />

                            {currentCard.note && (
                              <p className="text-xs sm:text-sm text-slate-600 max-w-sm mx-auto pt-1 leading-relaxed">
                                {currentCard.note}
                              </p>
                            )}
                          </div>
                        </div>

                        {/* Right Column (60%): Meaning + Practical Example Sentences */}
                        <div className="sm:h-full sm:min-h-0 sm:overflow-y-auto overscroll-contain sm:pl-6 sm:pr-2 flex flex-col">
                          <div className="sm:my-auto py-1 sm:py-3 space-y-3 sm:space-y-3.5 w-full max-w-3xl mx-auto">
                            <div className="p-3.5 sm:p-4 rounded-xl bg-teal-50/60 border border-teal-100 text-center sm:text-left">
                              <span className="text-[11px] font-semibold text-teal-800 block mb-1">
                                Nghĩa tiếng Việt
                              </span>
                              <p className="text-base sm:text-lg lg:text-xl font-bold text-slate-900 leading-snug">
                                {currentCard.meaning}
                              </p>
                            </div>

                            {currentCard.examples.length > 0 && (
                              <div className="space-y-2 text-left">
                                <div className="text-[11px] font-semibold text-slate-500">
                                  Ví dụ áp dụng ({currentCard.examples.length})
                                </div>
                                <div className="rounded-xl bg-slate-50 border border-slate-200/80 divide-y divide-slate-200/70">
                                  {currentCard.examples.map((ex) => {
                                    const cleanJp = stripAnkiClozeTags(ex.jp);
                                    return (
                                      <div
                                        key={ex.id}
                                        className="p-3 sm:p-3.5 flex items-start gap-3"
                                      >
                                        <button
                                          type="button"
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            speakJapanese(cleanJp);
                                          }}
                                          className="w-9 h-9 flex items-center justify-center text-slate-500 hover:text-teal-700 bg-white hover:bg-teal-50 border border-slate-200 rounded-lg cursor-pointer shrink-0 shadow-2xs transition-colors"
                                          title="Nghe câu ví dụ"
                                          aria-label="Nghe câu ví dụ"
                                        >
                                          <Volume2 className="w-4 h-4" />
                                        </button>
                                        <div className="space-y-1 min-w-0 flex-1">
                                          <p className="font-kanji text-sm sm:text-base font-medium text-slate-900 leading-relaxed break-words">
                                            <InteractiveKanjiText
                                              text={cleanJp}
                                              stripCloze={false}
                                              highlightTargets={[
                                                currentCard.word,
                                                currentCard.reading || '',
                                              ]}
                                              kanjiClassName="hover:text-teal-700 hover:bg-teal-50 rounded px-0.5 transition-colors cursor-pointer underline decoration-teal-300/70 underline-offset-4"
                                            />
                                          </p>
                                          {ex.kana && (
                                            <p className="text-xs sm:text-[13px] font-kanji text-teal-800 font-semibold leading-snug">
                                              {ex.kana}
                                            </p>
                                          )}
                                          <p className="text-xs sm:text-sm text-slate-600 leading-snug">
                                            {ex.vi}
                                          </p>
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Card Footer Hint */}
                <div className="flex items-center justify-center text-[11px] text-slate-400 shrink-0 pt-1.5 border-t border-slate-100/80 select-none">
                  {isFlipped ? (
                    <span>Chọn mức đánh giá bên dưới (1 · 2 · 3)</span>
                  ) : (
                    <span className="flex items-center gap-1">
                      <RotateCw className="w-3 h-3" />
                      <span>Lật thẻ</span>
                    </span>
                  )}
                </div>
              </div>

              {/* Desktop Right Arrow */}
              <button
                type="button"
                onClick={() => {
                  if (currentIndex + 1 < activeStageLength) {
                    setCurrentIndex((i) => i + 1);
                    resetCardInteractionState();
                  }
                }}
                disabled={currentIndex >= activeStageLength - 1}
                className="hidden sm:flex self-center w-10 h-10 rounded-full bg-white border border-slate-200 hover:border-teal-300 hover:bg-teal-50 text-slate-600 hover:text-teal-800 disabled:opacity-30 disabled:pointer-events-none items-center justify-center shadow-2xs transition-all cursor-pointer shrink-0"
                title="Thẻ tiếp theo (→)"
                aria-label="Thẻ tiếp theo"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>

            {/* Bottom Thumb-Zone Action Bar */}
            {!isFlipped ? (
              <div className="w-full flex sm:hidden items-center justify-between gap-2 shrink-0">
                <button
                  type="button"
                  onClick={goPrev}
                  disabled={currentIndex <= 0}
                  className="flex-1 h-10 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-600 disabled:opacity-30 flex items-center justify-center gap-1"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span>Thẻ trước</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (currentIndex + 1 < activeStageLength) {
                      setCurrentIndex((i) => i + 1);
                      resetCardInteractionState();
                    }
                  }}
                  disabled={currentIndex >= activeStageLength - 1}
                  className="flex-1 h-10 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-600 disabled:opacity-30 flex items-center justify-center gap-1"
                >
                  <span>Thẻ sau</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="w-full space-y-2 shrink-0">
                <div className="grid grid-cols-3 gap-2 sm:gap-3">
                  <button
                    type="button"
                    onClick={() => handleFlashcardRate('hard')}
                    className="min-h-[48px] py-2 px-2 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-900 transition-colors cursor-pointer flex flex-col items-center justify-center"
                  >
                    <span className="flex items-center gap-1 text-xs sm:text-[13px] font-bold">
                      <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />
                      <span>1. Khó</span>
                    </span>
                    <span className="text-[10px] sm:text-[11px] font-mono tabular-nums text-rose-700">
                      {srsIntervals?.hard}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleFlashcardRate('good')}
                    className="min-h-[48px] py-2 px-2 rounded-xl border border-sky-200 bg-sky-50 hover:bg-sky-100 text-sky-900 transition-colors cursor-pointer flex flex-col items-center justify-center"
                  >
                    <span className="flex items-center gap-1 text-xs sm:text-[13px] font-bold">
                      <ThumbsUp className="w-3.5 h-3.5 text-sky-600" />
                      <span>2. Tốt</span>
                    </span>
                    <span className="text-[10px] sm:text-[11px] font-mono tabular-nums text-sky-700">
                      {srsIntervals?.good}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleFlashcardRate('easy')}
                    className="min-h-[48px] py-2 px-2 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 transition-colors cursor-pointer flex flex-col items-center justify-center"
                  >
                    <span className="flex items-center gap-1 text-xs sm:text-[13px] font-bold">
                      <Zap className="w-3.5 h-3.5 text-emerald-600" />
                      <span>3. Dễ</span>
                    </span>
                    <span className="text-[10px] sm:text-[11px] font-mono tabular-nums text-emerald-700">
                      {srsIntervals?.easy}
                    </span>
                  </button>
                </div>

                {/* Mobile Prev/Next strip when flipped */}
                <div className="flex sm:hidden items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={goPrev}
                    disabled={currentIndex <= 0}
                    className="flex-1 h-10 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-600 disabled:opacity-30 flex items-center justify-center gap-1"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    <span>Thẻ trước</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (currentIndex + 1 < activeStageLength) {
                        setCurrentIndex((i) => i + 1);
                        resetCardInteractionState();
                      }
                    }}
                    disabled={currentIndex >= activeStageLength - 1}
                    className="flex-1 h-10 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-600 disabled:opacity-30 flex items-center justify-center gap-1"
                  >
                    <span>Thẻ sau</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : currentCard ? (
          <div className="w-full max-w-3xl space-y-4 my-auto">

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
                      <div className="pt-3 border-t border-slate-100 space-y-2.5">
                        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                          <div className="space-y-1.5 text-xs min-w-0 flex-1">
                            <div className="font-bold text-slate-900 flex flex-wrap items-center gap-x-1.5 gap-y-1">
                              <button
                                type="button"
                                onClick={() => speakJapanese(currentCard.reading || currentCard.word)}
                                className="p-1.5 rounded-lg bg-slate-100 hover:bg-teal-50 border border-slate-200 text-slate-600 hover:text-teal-700 cursor-pointer shrink-0 transition-colors"
                                title="Nghe phát âm từ vựng"
                                aria-label="Nghe phát âm từ vựng"
                              >
                                <Volume2 className="w-3.5 h-3.5" />
                              </button>
                              <span className="font-kanji text-sm">
                                <InteractiveKanjiText
                                  text={currentCard.word}
                                  stripCloze={false}
                                  kanjiClassName="hover:text-teal-700 hover:bg-teal-50 rounded px-0.5 transition-colors cursor-pointer underline decoration-teal-300/70 underline-offset-4"
                                />
                              </span>
                              {currentCard.reading && (
                                <span className="font-kanji text-teal-700">
                                  ({currentCard.reading})
                                </span>
                              )}
                              <span>· {currentCard.meaning}</span>
                            </div>
                            {currentCard.examples[0] && (
                              <div className="flex items-start gap-2 pt-0.5">
                                <button
                                  type="button"
                                  onClick={() =>
                                    speakJapanese(stripAnkiClozeTags(currentCard.examples[0].jp))
                                  }
                                  className="p-1.5 mt-0.5 rounded-lg bg-slate-50 hover:bg-teal-50 border border-slate-200 text-slate-600 hover:text-teal-700 cursor-pointer shrink-0 transition-colors"
                                  title="Nghe câu ví dụ"
                                  aria-label="Nghe câu ví dụ"
                                >
                                  <Volume2 className="w-3.5 h-3.5" />
                                </button>
                                <p className="text-slate-600 font-kanji leading-relaxed min-w-0">
                                  <InteractiveKanjiText
                                    text={currentCard.examples[0].jp}
                                    highlightTargets={[currentCard.word, currentCard.reading || '']}
                                    kanjiClassName="hover:text-teal-700 hover:bg-teal-50 rounded px-0.5 transition-colors cursor-pointer underline decoration-teal-300/60 underline-offset-2"
                                  />{' '}
                                  — <span className="font-sans">{currentCard.examples[0].vi}</span>
                                </p>
                              </div>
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

                        {renderSrsGradedBanner(currentCard.id)}

                        <KanjiBreakdownStrip
                          text={currentCard.word}
                          compact
                          label="Phân tích Kanji (bấm để tra cứu):"
                        />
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
                  (() => {
                    const sentenceKanjiContext = extractUniqueHanChars(activeExample.ex.jp);
                    const isFillRevealed = fillChecked !== null;
                    return (
                      <div className="p-4 sm:p-5 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
                        <div className="flex items-start justify-between gap-3">
                          <div className="font-kanji text-xl sm:text-2xl font-bold text-slate-900 leading-relaxed min-w-0 flex-1">
                            <InteractiveKanjiText
                              text={activeExample.seg.before}
                              stripCloze={false}
                              interactive={isFillRevealed}
                              contextCharsOverride={sentenceKanjiContext}
                              kanjiClassName="hover:text-teal-700 hover:bg-teal-50 rounded px-0.5 transition-colors cursor-pointer underline decoration-teal-300/70 underline-offset-4"
                            />
                            <span
                              className={`inline-flex items-center justify-center min-w-[72px] px-2.5 py-0.5 mx-1 rounded-lg border-2 border-dashed ${
                                fillChecked === 'correct'
                                  ? 'border-emerald-500 bg-emerald-50 text-emerald-800'
                                  : fillChecked === 'wrong'
                                  ? 'border-rose-400 bg-rose-50 text-rose-800'
                                  : 'border-teal-400 bg-white text-teal-700'
                              }`}
                            >
                              {isFillRevealed ? (
                                <InteractiveKanjiText
                                  text={activeExample.seg.answer}
                                  stripCloze={false}
                                  contextCharsOverride={sentenceKanjiContext}
                                  kanjiClassName="hover:text-teal-800 hover:bg-white/70 rounded px-0.5 transition-colors cursor-pointer underline decoration-current/60 underline-offset-4"
                                />
                              ) : (
                                fillInput.trim() || '______'
                              )}
                            </span>
                            <InteractiveKanjiText
                              text={activeExample.seg.after}
                              stripCloze={false}
                              interactive={isFillRevealed}
                              contextCharsOverride={sentenceKanjiContext}
                              kanjiClassName="hover:text-teal-700 hover:bg-teal-50 rounded px-0.5 transition-colors cursor-pointer underline decoration-teal-300/70 underline-offset-4"
                            />
                          </div>
                          {isFillRevealed && (
                            <button
                              type="button"
                              onClick={() => speakJapanese(stripAnkiClozeTags(activeExample.ex.jp))}
                              className="p-2 rounded-xl bg-white hover:bg-teal-50 border border-slate-200 text-slate-600 hover:text-teal-700 cursor-pointer shrink-0 transition-colors"
                              title="Nghe câu ví dụ"
                              aria-label="Nghe câu ví dụ"
                            >
                              <Volume2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>

                        <p className="text-xs sm:text-sm text-slate-700">{activeExample.ex.vi}</p>
                        <p className="text-xs text-slate-500">
                          Nghĩa từ mục tiêu: <strong className="text-slate-800">{currentCard.meaning}</strong>
                          {currentCard.partOfSpeech ? ` · ${currentCard.partOfSpeech}` : ''}
                        </p>
                      </div>
                    );
                  })()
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
                  <div className="space-y-2.5">
                    <div
                      className={`p-3.5 rounded-xl border text-xs flex items-center justify-between gap-3 ${
                        fillChecked === 'correct'
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                          : 'bg-rose-50 border-rose-200 text-rose-900'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        {fillChecked === 'correct' ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        ) : (
                          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                        )}
                        <div className="min-w-0">
                          <span className="font-bold mr-1.5">
                            {fillChecked === 'correct' ? 'Chính xác!' : 'Chưa đúng.'}
                          </span>
                          <span>
                            Đáp án:{' '}
                            <strong className="font-kanji">
                              <InteractiveKanjiText
                                text={activeExample?.seg?.answer || currentCard.word}
                                stripCloze={false}
                                kanjiClassName="hover:text-teal-800 hover:bg-white/70 rounded px-0.5 transition-colors cursor-pointer underline decoration-current/60 underline-offset-2"
                              />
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

                    {renderSrsGradedBanner(currentCard.id)}

                    <KanjiBreakdownStrip
                      text={currentCard.word}
                      compact
                      label="Phân tích Kanji (bấm để tra cứu):"
                    />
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
                        {(() => {
                          const wordKanjiContext = extractUniqueHanChars(currentCard.word);
                          const isWordClozeRevealed = clozeResult !== null;

                          return wordCloze.tokens.map((tok) => {
                            const canClickKanji = isWordClozeRevealed && isHanKanjiChar(tok.char);

                            if (!tok.masked) {
                              if (canClickKanji) {
                                return (
                                  <button
                                    key={tok.index}
                                    type="button"
                                    onClick={() =>
                                      openKanjiPracticeModal(tok.char, wordKanjiContext)
                                    }
                                    title={`Tra cứu chữ ${tok.char}`}
                                    aria-label={`Tra cứu chữ Kanji ${tok.char}`}
                                    className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-slate-50 hover:bg-teal-50 border border-slate-200 hover:border-teal-400 flex items-center justify-center font-kanji text-3xl sm:text-4xl font-black text-slate-900 hover:text-teal-800 transition-colors cursor-pointer underline decoration-teal-300/70 decoration-2 underline-offset-4"
                                  >
                                    {tok.char}
                                  </button>
                                );
                              }
                              return (
                                <span
                                  key={tok.index}
                                  className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-center font-kanji text-3xl sm:text-4xl font-black text-slate-900"
                                >
                                  {tok.char}
                                </span>
                              );
                            }

                            if (canClickKanji) {
                              return (
                                <button
                                  key={tok.index}
                                  type="button"
                                  onClick={() =>
                                    openKanjiPracticeModal(tok.char, wordKanjiContext)
                                  }
                                  title={`Tra cứu chữ ${tok.char}`}
                                  aria-label={`Tra cứu chữ Kanji ${tok.char}`}
                                  className={`w-14 h-14 sm:w-16 sm:h-16 rounded-2xl border-2 border-dashed flex items-center justify-center font-kanji text-3xl sm:text-4xl font-black transition-colors cursor-pointer underline decoration-current/60 decoration-2 underline-offset-4 ${
                                    clozeResult === 'correct'
                                      ? 'border-emerald-500 bg-emerald-50 hover:bg-emerald-100 text-emerald-800'
                                      : 'border-rose-400 bg-rose-50 hover:bg-rose-100 text-rose-800'
                                  }`}
                                >
                                  {tok.char}
                                </button>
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
                                {isWordClozeRevealed ? tok.char : '？'}
                              </span>
                            );
                          });
                        })()}
                      </div>

                      <div className="space-y-1.5">
                        <p className="text-base sm:text-lg font-bold text-slate-900">
                          {currentCard.meaning}
                        </p>
                        {(clozeResult !== null || showClozeReadingHint) && (
                          <div className="flex items-center justify-center flex-wrap gap-2 text-xs text-slate-500">
                            {clozeResult !== null && (
                              <button
                                type="button"
                                onClick={() =>
                                  speakJapanese(currentCard.reading || currentCard.word)
                                }
                                className="p-1.5 rounded-lg bg-slate-100 hover:bg-teal-50 border border-slate-200 text-slate-600 hover:text-teal-700 cursor-pointer transition-colors"
                                title="Nghe phát âm từ vựng"
                                aria-label="Nghe phát âm từ vựng"
                              >
                                <Volume2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                            {clozeResult !== null &&
                              (currentCard.hanViet ||
                                suggestWordHanViet(currentCard.word, enrichedDetails)) && (
                                <span className="font-bold uppercase text-slate-600">
                                  {currentCard.hanViet ||
                                    suggestWordHanViet(currentCard.word, enrichedDetails)}
                                </span>
                              )}
                            {(showClozeReadingHint || clozeResult !== null) &&
                              currentCard.reading && (
                                <span className="font-kanji font-semibold text-teal-700">
                                  {clozeResult !== null ? '· ' : ''}
                                  {currentCard.reading}
                                </span>
                              )}
                          </div>
                        )}
                      </div>

                      {clozeResult !== null && (
                        <div className="space-y-2.5 pt-2 text-left">
                          {renderSrsGradedBanner(currentCard.id)}
                          <KanjiBreakdownStrip
                            text={currentCard.word}
                            align="center"
                            compact
                            label="Phân tích Kanji (bấm để tra cứu):"
                          />
                          {currentCard.examples[0] && (
                            <div className="mx-auto max-w-xl p-2.5 rounded-xl bg-slate-50 border border-slate-200/80 flex items-start gap-2 text-left text-xs">
                              <button
                                type="button"
                                onClick={() =>
                                  speakJapanese(stripAnkiClozeTags(currentCard.examples[0].jp))
                                }
                                className="p-1.5 rounded-lg bg-white hover:bg-teal-50 border border-slate-200 text-slate-600 hover:text-teal-700 cursor-pointer shrink-0 transition-colors"
                                title="Nghe câu ví dụ"
                                aria-label="Nghe câu ví dụ"
                              >
                                <Volume2 className="w-3.5 h-3.5" />
                              </button>
                              <div className="min-w-0 space-y-0.5">
                                <p className="font-kanji text-slate-800 leading-relaxed">
                                  <InteractiveKanjiText
                                    text={currentCard.examples[0].jp}
                                    highlightTargets={[currentCard.word, currentCard.reading || '']}
                                    kanjiClassName="hover:text-teal-700 hover:bg-teal-50 rounded px-0.5 transition-colors cursor-pointer underline decoration-teal-300/60 underline-offset-2"
                                  />
                                </p>
                                <p className="text-slate-500">{currentCard.examples[0].vi}</p>
                              </div>
                            </div>
                          )}
                        </div>
                      )}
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
                    {(() => {
                      const sentenceKanjiContext = extractUniqueHanChars(activeExample.ex.jp);
                      return (
                        <div className="p-4 sm:p-5 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <div className="text-xs font-bold text-teal-800 flex items-center gap-1.5">
                              <Layers className="w-3.5 h-3.5" />
                              <span>Cloze trong ngữ cảnh câu</span>
                            </div>
                            {sentenceClozeRevealed && (
                              <button
                                type="button"
                                onClick={() =>
                                  speakJapanese(stripAnkiClozeTags(activeExample.ex.jp))
                                }
                                className="px-2.5 py-1 rounded-lg bg-white hover:bg-teal-50 border border-slate-200 text-xs font-semibold text-slate-700 hover:text-teal-700 inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                                title="Nghe câu ví dụ"
                              >
                                <Volume2 className="w-3.5 h-3.5" />
                                <span>Nghe câu</span>
                              </button>
                            )}
                          </div>
                          <div className="font-kanji text-xl sm:text-2xl font-bold text-slate-900 leading-relaxed">
                            <InteractiveKanjiText
                              text={activeExample.seg.before}
                              stripCloze={false}
                              interactive={sentenceClozeRevealed}
                              contextCharsOverride={sentenceKanjiContext}
                              kanjiClassName="hover:text-teal-700 hover:bg-teal-50 rounded px-0.5 transition-colors cursor-pointer underline decoration-teal-300/70 underline-offset-4"
                            />
                            <span
                              className={`inline-flex items-center px-2.5 py-0.5 mx-1 rounded-lg border-2 ${
                                sentenceClozeRevealed
                                  ? clozeResult === 'wrong'
                                    ? 'border-rose-400 bg-rose-50 text-rose-800'
                                    : 'border-emerald-500 bg-emerald-50 text-emerald-800'
                                  : 'border-dashed border-teal-500 bg-white text-teal-700'
                              }`}
                            >
                              {sentenceClozeRevealed ? (
                                <InteractiveKanjiText
                                  text={activeExample.seg.answer}
                                  stripCloze={false}
                                  contextCharsOverride={sentenceKanjiContext}
                                  kanjiClassName="hover:text-teal-800 hover:bg-white/70 rounded px-0.5 transition-colors cursor-pointer underline decoration-current/60 underline-offset-4"
                                />
                              ) : activeExample.seg.hint ? (
                                `[ ${activeExample.seg.hint} ]`
                              ) : (
                                '[ ... ]'
                              )}
                            </span>
                            <InteractiveKanjiText
                              text={activeExample.seg.after}
                              stripCloze={false}
                              interactive={sentenceClozeRevealed}
                              contextCharsOverride={sentenceKanjiContext}
                              kanjiClassName="hover:text-teal-700 hover:bg-teal-50 rounded px-0.5 transition-colors cursor-pointer underline decoration-teal-300/70 underline-offset-4"
                            />
                          </div>

                          <p className="text-xs sm:text-sm text-slate-700">{activeExample.ex.vi}</p>
                          {showClozeReadingHint && currentCard.reading && (
                            <p className="text-xs font-kanji text-teal-700 font-semibold">
                              Gợi ý âm đọc: {currentCard.reading}
                            </p>
                          )}
                        </div>
                      );
                    })()}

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
                        <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
                          <div className="flex items-center justify-between gap-3">
                            <div className="flex flex-wrap items-baseline gap-x-1.5">
                              <strong className="font-kanji text-sm text-slate-900">
                                <InteractiveKanjiText
                                  text={currentCard.word}
                                  stripCloze={false}
                                  kanjiClassName="hover:text-teal-700 hover:bg-teal-50 rounded px-0.5 transition-colors cursor-pointer underline decoration-teal-300/70 underline-offset-2"
                                />
                              </strong>
                              {currentCard.reading && (
                                <span className="font-kanji text-teal-700">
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
                          <KanjiBreakdownStrip text={currentCard.word} compact />
                        </div>

                        {clozeResult !== null ? (
                          <div className="space-y-2.5">
                            {renderSrsGradedBanner(currentCard.id)}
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
                                  recordOutcome(currentCard.id, b.rating !== 'hard', 'cloze', b.rating);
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
                    <BookOpen className="w-6 h-6 text-teal-600 mx-auto" />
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

            {/* MODE 5: NGHE CHÉP TỪ VỰNG / CÂU VÍ DỤ (DICTATION) */}
            {mode === 'dictation' && (
              <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-7 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="inline-flex p-1 bg-slate-100 rounded-xl gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setDictationScope('word');
                          resetCardInteractionState();
                        }}
                        className={`px-2.5 py-1.5 text-xs font-semibold rounded-lg cursor-pointer whitespace-nowrap ${
                          effectiveDictationScope === 'word'
                            ? 'bg-white text-teal-800 shadow-2xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        Nghe từ vựng
                      </button>
                      <button
                        type="button"
                        disabled={!dictationSentenceExample}
                        onClick={() => {
                          setDictationScope('sentence');
                          resetCardInteractionState();
                        }}
                        title={
                          dictationSentenceExample
                            ? 'Nghe và chép lại câu ví dụ của thẻ'
                            : 'Thẻ này chưa có câu ví dụ'
                        }
                        className={`px-2.5 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap ${
                          effectiveDictationScope === 'sentence'
                            ? 'bg-white text-teal-800 shadow-2xs cursor-pointer'
                            : dictationSentenceExample
                            ? 'text-slate-600 hover:text-slate-900 cursor-pointer'
                            : 'text-slate-400 opacity-60 cursor-not-allowed'
                        }`}
                      >
                        Nghe câu ví dụ
                      </button>
                    </div>

                    <div className="inline-flex p-1 bg-slate-100 rounded-xl gap-1">
                      {(
                        [
                          { rate: 0.75, label: '0.75x' },
                          { rate: 0.85, label: '0.85x' },
                          { rate: 1.0, label: '1.0x' },
                        ] as const
                      ).map((r) => (
                        <button
                          key={r.rate}
                          type="button"
                          onClick={() => setDictationRate(r.rate)}
                          className={`px-2.5 py-1.5 text-xs font-semibold rounded-lg tabular-nums cursor-pointer whitespace-nowrap ${
                            dictationRate === r.rate
                              ? 'bg-white text-teal-800 shadow-2xs'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          {r.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={dictationAutoPlay}
                      onChange={(e) => setDictationAutoPlay(e.target.checked)}
                      className="rounded border-slate-300 text-teal-700"
                    />
                    <span>Tự động phát âm</span>
                  </label>
                </div>

                {/* Audio Prompt Stage */}
                <div className="p-5 sm:p-6 rounded-xl bg-slate-50 border border-slate-200 text-center space-y-4">
                  <div className="text-xs text-slate-500">
                    {effectiveDictationScope === 'sentence'
                      ? 'Nghe câu tiếng Nhật và chép lại chính xác nội dung bạn nghe được:'
                      : 'Nghe phát âm và gõ lại từ tiếng Nhật (Kanji hoặc Kana):'}
                  </div>

                  <div className="flex flex-wrap items-center justify-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => playDictationAudio()}
                      className={`px-5 py-3 rounded-xl text-sm font-bold text-white transition-colors inline-flex items-center gap-2 cursor-pointer whitespace-nowrap shadow-xs ${
                        isDictationSpeaking
                          ? 'bg-teal-600 hover:bg-teal-700'
                          : 'bg-teal-700 hover:bg-teal-800'
                      }`}
                    >
                      <Headphones className="w-4 h-4" />
                      <span>
                        {isDictationSpeaking
                          ? 'Đang phát âm...'
                          : `Nghe lại (${dictationRate.toFixed(2).replace(/0$/, '')}x)`}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => playDictationAudio(0.7)}
                      className="px-4 py-3 rounded-xl text-xs font-semibold text-slate-700 bg-white hover:bg-teal-50 border border-slate-200 hover:border-teal-300 transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      <Volume2 className="w-4 h-4 text-teal-700" />
                      <span>Nghe thật chậm (0.7x)</span>
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setShowDictationMeaningHint((v) => !v)}
                      className="px-3 py-1.5 rounded-lg bg-white hover:bg-slate-100 border border-slate-200 text-xs font-semibold text-slate-700 cursor-pointer"
                    >
                      {showDictationMeaningHint ? 'Ẩn gợi ý nghĩa' : 'Gợi ý nghĩa tiếng Việt'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowDictationFirstCharHint((v) => !v)}
                      className="px-3 py-1.5 rounded-lg bg-white hover:bg-slate-100 border border-slate-200 text-xs font-semibold text-slate-700 cursor-pointer"
                    >
                      {showDictationFirstCharHint ? 'Ẩn gợi ý ký tự' : 'Gợi ý chữ đầu'}
                    </button>
                  </div>

                  {(showDictationMeaningHint || showDictationFirstCharHint) && (
                    <div className="mx-auto max-w-xl px-4 py-2.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-1 text-left">
                      {showDictationMeaningHint && (
                        <div>
                          Nghĩa:{' '}
                          <strong className="text-slate-900">
                            {effectiveDictationScope === 'sentence' && dictationSentenceExample
                              ? dictationSentenceExample.vi
                              : currentCard.meaning}
                          </strong>
                          {currentCard.partOfSpeech ? ` · ${currentCard.partOfSpeech}` : ''}
                        </div>
                      )}
                      {showDictationFirstCharHint && (
                        <div className="tabular-nums">
                          Gợi ý mở đầu:{' '}
                          <strong className="font-kanji">
                            {Array.from(dictationExpectedAnswer).slice(0, effectiveDictationScope === 'sentence' ? 3 : 1).join('')}…
                          </strong>{' '}
                          <span className="text-slate-600">
                            (Độ dài ~{Array.from(dictationExpectedAnswer).length} ký tự
                            {effectiveDictationScope === 'word' && currentCard.reading
                              ? ` · Kana ${Array.from(currentCard.reading).length} chữ`
                              : ''}
                            )
                          </span>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-xl border border-slate-200/80 overflow-x-auto max-w-full">
                      <span className="text-slate-500 font-medium px-1.5 text-[11px] whitespace-nowrap hidden sm:inline">
                        Bộ gõ:
                      </span>
                      {(
                        [
                          { id: 'off', label: 'Tắt', title: 'Dùng bàn phím hệ thống' },
                          {
                            id: 'hiragana',
                            label: 'Hiragana',
                            title: 'Nhập Romaji tự chuyển Hiragana (nhấn Space/Tab để chọn Kanji)',
                          },
                          {
                            id: 'katakana',
                            label: 'Katakana',
                            title: 'Nhập Romaji tự chuyển Katakana',
                          },
                          {
                            id: 'kanji',
                            label: 'IME Kanji',
                            title: 'Nhập Romaji rồi nhấn Space/Tab để chọn Kanji',
                          },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          disabled={dictationChecked !== null}
                          onClick={() => handleDictationImeModeChange(opt.id)}
                          title={opt.title}
                          className={`px-2.5 py-1 text-xs rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60 disabled:cursor-default ${
                            dictationImeMode === opt.id
                              ? opt.id === 'off'
                                ? 'bg-white text-slate-800 shadow-2xs font-bold'
                                : 'bg-teal-700 text-white shadow-2xs font-bold'
                              : 'text-slate-600 hover:text-slate-900 font-medium'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>

                    <span className="text-[11px] text-slate-500">
                      {dictationImeMode === 'hiragana' &&
                        'Gõ Romaji tự chuyển Hiragana · Space/Tab để đổi Kanji'}
                      {dictationImeMode === 'katakana' && 'Gõ Romaji tự chuyển Katakana'}
                      {dictationImeMode === 'kanji' &&
                        'Gõ Romaji rồi nhấn Space/Tab để chọn Kanji'}
                      {dictationImeMode === 'off' && 'Đang dùng bàn phím mặc định của thiết bị'}
                    </span>
                  </div>

                  <form onSubmit={handleCheckDictation} className="flex flex-col sm:flex-row gap-2">
                    <div className="relative flex-1">
                      <input
                        ref={dictationIme.inputRef}
                        type="text"
                        value={dictationInput}
                        disabled={dictationChecked !== null}
                        onChange={dictationIme.handleChange}
                        onKeyDown={dictationIme.handleKeyDown}
                        placeholder={
                          dictationImeMode === 'hiragana'
                            ? effectiveDictationScope === 'sentence'
                              ? 'Gõ Romaji tự chuyển Hiragana (Space/Tab chọn Kanji)...'
                              : 'Gõ Romaji tự chuyển Hiragana (vd: taberu -> たべる)...'
                            : dictationImeMode === 'katakana'
                            ? 'Gõ Romaji tự chuyển Katakana (vd: koohii -> コーヒー)...'
                            : dictationImeMode === 'kanji'
                            ? 'Gõ Romaji rồi nhấn Space hoặc Tab để chọn Kanji...'
                            : effectiveDictationScope === 'sentence'
                            ? 'Gõ lại câu tiếng Nhật bạn nghe được...'
                            : 'Gõ từ tiếng Nhật (Kanji hoặc Kana)...'
                        }
                        className="w-full h-11 px-3.5 rounded-xl border border-slate-300 bg-white text-sm font-kanji font-semibold focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-700 disabled:bg-slate-100"
                        autoFocus
                      />

                      {dictationIme.imeState.isOpen && (
                        <ImeCandidatePopover
                          candidates={dictationIme.imeState.candidates}
                          selectedIndex={dictationIme.imeState.selectedIndex}
                          onSelectCandidate={dictationIme.commitCandidate}
                          onClose={dictationIme.closeIme}
                          reading={dictationIme.imeState.reading}
                          position={dictationIme.imeState.position}
                          isLoading={dictationIme.imeState.isLoading}
                        />
                      )}
                    </div>

                    {dictationChecked === null ? (
                      <button
                        type="submit"
                        disabled={!dictationInput.trim()}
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
                        <span>Tiếp theo (Enter)</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </form>
                </div>

                {dictationChecked !== null && (
                  <div className="space-y-2.5">
                    <div
                      className={`p-4 rounded-xl border text-xs space-y-2 ${
                        dictationChecked === 'correct'
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                          : 'bg-rose-50 border-rose-200 text-rose-900'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-2 min-w-0">
                          {dictationChecked === 'correct' ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                          ) : (
                            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                          )}
                          <div className="space-y-1 min-w-0">
                            <div className="font-bold">
                              {dictationChecked === 'correct'
                                ? 'Chính xác! Bạn nghe chuẩn rồi.'
                                : 'Chưa khớp. Hãy đối chiếu lại đáp án:'}
                            </div>
                            <div className="text-sm font-kanji font-bold text-slate-900">
                              <InteractiveKanjiText
                                text={dictationExpectedAnswer}
                                stripCloze={false}
                                kanjiClassName="hover:text-teal-800 hover:bg-white/70 rounded px-0.5 transition-colors cursor-pointer underline decoration-current/60 underline-offset-2"
                              />
                            </div>
                            {effectiveDictationScope === 'word' ? (
                              <div className="text-slate-700">
                                {currentCard.reading && (
                                  <span className="font-kanji font-semibold text-teal-800 mr-1.5">
                                    {currentCard.reading}
                                  </span>
                                )}
                                <span>· {currentCard.meaning}</span>
                              </div>
                            ) : dictationSentenceExample ? (
                              <div className="text-slate-700 space-y-0.5">
                                {dictationSentenceExample.kana && (
                                  <div className="font-kanji text-teal-800 font-semibold">
                                    {dictationSentenceExample.kana}
                                  </div>
                                )}
                                <div>{dictationSentenceExample.vi}</div>
                              </div>
                            ) : null}
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => playDictationAudio()}
                          className="p-2 rounded-lg bg-white/80 hover:bg-white text-slate-700 cursor-pointer shrink-0"
                          title="Nghe lại"
                        >
                          <Volume2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {renderSrsGradedBanner(currentCard.id)}

                    <KanjiBreakdownStrip
                      text={
                        effectiveDictationScope === 'sentence' && dictationSentenceExample
                          ? stripAnkiClozeTags(dictationSentenceExample.jp)
                          : currentCard.word
                      }
                      compact
                      label="Phân tích Kanji (bấm để tra cứu):"
                    />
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
