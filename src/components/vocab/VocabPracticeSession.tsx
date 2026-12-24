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
  RotateCcw,
  RotateCw,
  Shuffle,
  SlidersHorizontal,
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
import { useLocale } from '../../context/LocaleContext';
import { Trans, useTranslation } from 'react-i18next';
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
  initialMode?: VocabPracticeMode | 'fill';
  modes?: VocabPracticeMode[];
  shuffleCards?: boolean;
  shuffleModes?: boolean;
  onExit: () => void;
}

type QuizDirection = 'word-to-meaning' | 'meaning-to-word' | 'reading-to-word';
type ClozeSubMode = 'mixed' | 'word' | 'sentence';
type DictationScope = 'word' | 'sentence';

interface QuizOption {
  id: string;
  label: string;
  subLabel?: string;
  revealedSubLabel?: string;
  isCorrect: boolean;
}

interface MixedQueueItem {
  card: VocabCard;
  mode: VocabPracticeMode;
  direction: CardReviewDirection;
  srsState: SrsState;
}

interface VocabPracticePrefs {
  directionFilter: 'all' | CardReviewDirection;
  quizDirection: QuizDirection;
  clozeSubMode: ClozeSubMode;
  acceptKanaInCloze: boolean;
  dictationScope: DictationScope;
  dictationRate: number;
  dictationAutoPlay: boolean;
  imeMode: KanaMode;
}

const PREFS_STORAGE_KEY = 'luyenkanji_vocab_practice_prefs_v1';
const LEGACY_IME_STORAGE_KEY = 'vocab_dictation_ime_mode';

const ALL_MODES: VocabPracticeMode[] = ['flashcard', 'quiz', 'cloze', 'dictation'];

function loadPracticePrefs(): VocabPracticePrefs {
  let legacyIme: KanaMode = 'hiragana';
  try {
    const savedLegacy = localStorage.getItem(LEGACY_IME_STORAGE_KEY);
    if (
      savedLegacy === 'off' ||
      savedLegacy === 'hiragana' ||
      savedLegacy === 'katakana' ||
      savedLegacy === 'kanji'
    ) {
      legacyIme = savedLegacy;
    }
  } catch {}

  const defaults: VocabPracticePrefs = {
    directionFilter: 'all',
    quizDirection: 'word-to-meaning',
    clozeSubMode: 'mixed',
    acceptKanaInCloze: true,
    dictationScope: 'word',
    dictationRate: 0.85,
    dictationAutoPlay: true,
    imeMode: legacyIme,
  };

  try {
    const raw = localStorage.getItem(PREFS_STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<VocabPracticePrefs>;
    return {
      directionFilter:
        parsed.directionFilter === 'forward' || parsed.directionFilter === 'reverse'
          ? parsed.directionFilter
          : 'all',
      quizDirection:
        parsed.quizDirection === 'meaning-to-word' || parsed.quizDirection === 'reading-to-word'
          ? parsed.quizDirection
          : 'word-to-meaning',
      clozeSubMode:
        parsed.clozeSubMode === 'word' || parsed.clozeSubMode === 'sentence'
          ? parsed.clozeSubMode
          : 'mixed',
      acceptKanaInCloze:
        typeof parsed.acceptKanaInCloze === 'boolean' ? parsed.acceptKanaInCloze : true,
      dictationScope: parsed.dictationScope === 'sentence' ? 'sentence' : 'word',
      dictationRate:
        parsed.dictationRate === 0.7 ||
        parsed.dictationRate === 0.85 ||
        parsed.dictationRate === 1
          ? parsed.dictationRate
          : 0.85,
      dictationAutoPlay:
        typeof parsed.dictationAutoPlay === 'boolean' ? parsed.dictationAutoPlay : true,
      imeMode:
        parsed.imeMode === 'off' ||
        parsed.imeMode === 'hiragana' ||
        parsed.imeMode === 'katakana' ||
        parsed.imeMode === 'kanji'
          ? parsed.imeMode
          : legacyIme,
    };
  } catch {
    return defaults;
  }
}

function normalizePracticeMode(initialMode?: VocabPracticeMode | 'fill'): VocabPracticeMode {
  if (initialMode === 'fill') return 'cloze';
  if (
    initialMode === 'quiz' ||
    initialMode === 'cloze' ||
    initialMode === 'dictation' ||
    initialMode === 'flashcard'
  ) {
    return initialMode;
  }
  return 'flashcard';
}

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

function canCardRunMode(
  card: VocabCard,
  candidateMode: VocabPracticeMode,
  poolSize: number
): boolean {
  if (candidateMode === 'quiz') return poolSize >= 2;
  if (candidateMode === 'cloze') {
    return Array.from(card.word.trim()).length >= 2 || card.examples.length > 0;
  }
  return true;
}

function buildMixedQueue(
  cards: VocabCard[],
  enabledModes: VocabPracticeMode[],
  shuffleModes: boolean,
  directionFilter: 'all' | CardReviewDirection,
  poolSize: number
): MixedQueueItem[] {
  if (cards.length === 0) return [];
  const modes = enabledModes.length > 0 ? enabledModes : ['flashcard' as VocabPracticeMode];

  // Build balanced mode sequence across all cards
  const rawAssignments: VocabPracticeMode[] = [];
  if (shuffleModes && modes.length > 1) {
    while (rawAssignments.length < cards.length) {
      rawAssignments.push(...shuffleList(modes));
    }
  } else {
    for (let i = 0; i < cards.length; i += 1) {
      rawAssignments.push(modes[i % modes.length]);
    }
  }

  return cards.map((card, idx) => {
    let chosenMode = rawAssignments[idx] || modes[0];
    if (!canCardRunMode(card, chosenMode, poolSize)) {
      const fallback = modes.find((m) => canCardRunMode(card, m, poolSize));
      if (fallback) chosenMode = fallback;
    }

    let direction: CardReviewDirection = 'forward';
    if (chosenMode === 'flashcard' && isVocabCardTwoWay(card)) {
      if (directionFilter === 'reverse') {
        direction = 'reverse';
      } else if (directionFilter === 'all') {
        direction = idx % 2 === 1 ? 'reverse' : 'forward';
      }
    }

    const srsState =
      direction === 'reverse' && card.reverseSrsState
        ? card.reverseSrsState
        : card.srsState;

    return {
      card,
      mode: chosenMode,
      direction,
      srsState,
    };
  });
}

export const VocabPracticeSession: React.FC<VocabPracticeSessionProps> = ({
  title,
  cards,
  allPoolCards,
  initialMode = 'flashcard',
  modes: initialModesProp,
  shuffleCards = false,
  shuffleModes: initialShuffleModes = false,
  onExit,
}) => {
  const { submitCardReview, srsConfig } = useVocab();
  const { inspectedKanji, enrichedDetails, openKanjiPracticeModal } = useKanji();
  const { isEn } = useLocale();
  const { t } = useTranslation(['vocab', 'common']);
  const modeMeta = useMemo<Record<VocabPracticeMode, { label: string; shortDesc: string }>>(
    () => ({
      flashcard: {
        label: t('practice.modes.flashcardLabel'),
        shortDesc: t('practice.modes.flashcardDesc'),
      },
      quiz: {
        label: t('practice.modes.quizLabel'),
        shortDesc: t('practice.modes.quizDesc'),
      },
      cloze: {
        label: t('practice.modes.clozeLabel'),
        shortDesc: t('practice.modes.clozeDesc'),
      },
      dictation: {
        label: t('practice.modes.dictationLabel'),
        shortDesc: t('practice.modes.dictationDesc'),
      },
    }),
    [t]
  );
  const imeLabels = useMemo<Record<KanaMode, string>>(
    () => ({
      off: t('practice.imeOff'),
      hiragana: 'Hiragana',
      katakana: 'Katakana',
      kanji: t('practice.imeKanji'),
    }),
    [t]
  );

  const initialPrefs = useMemo(() => loadPracticePrefs(), []);

  const [configuredModes, setConfiguredModes] = useState<VocabPracticeMode[]>(() => {
    if (initialModesProp && initialModesProp.length > 0) {
      return initialModesProp;
    }
    return [normalizePracticeMode(initialMode)];
  });
  const [shuffleModesEnabled, setShuffleModesEnabled] = useState<boolean>(
    initialShuffleModes
  );
  const [sessionCards, setSessionCards] = useState<VocabCard[]>(() =>
    shuffleCards ? shuffleList(cards) : [...cards]
  );
  const [currentIndex, setCurrentIndex] = useState(0);
  const [sessionRunId, setSessionRunId] = useState(0);
  const [isFinished, setIsFinished] = useState(false);

  // Settings popover
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const settingsContainerRef = useRef<HTMLDivElement>(null);

  // Track missed/hard cards in session for instant retry
  const [correctCount, setCorrectCount] = useState(0);
  const [attemptedCount, setAttemptedCount] = useState(0);
  const [missedCardIds, setMissedCardIds] = useState<string[]>([]);

  // Flashcard state
  const [isFlipped, setIsFlipped] = useState(false);
  const [directionFilter, setDirectionFilter] = useState<'all' | CardReviewDirection>(
    initialPrefs.directionFilter
  );
  const [preferDueTurns, setPreferDueTurns] = useState<boolean>(() =>
    cards.some((c) => isVocabCardDue(c))
  );
  const [showReverseHint, setShowReverseHint] = useState(false);
  const cardPointer = useSelectionSafePointer();

  // Quiz state
  const [quizDirection, setQuizDirection] = useState<QuizDirection>(initialPrefs.quizDirection);
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);

  // Unified Cloze / Fill state
  const [clozeSubMode, setClozeSubMode] = useState<ClozeSubMode>(() =>
    initialMode === 'fill' ? 'sentence' : initialPrefs.clozeSubMode
  );
  const [acceptKanaInCloze, setAcceptKanaInCloze] = useState<boolean>(
    initialPrefs.acceptKanaInCloze
  );
  const [clozeInput, setClozeInput] = useState('');
  const [clozePickedChar, setClozePickedChar] = useState<string | null>(null);
  const [clozeResult, setClozeResult] = useState<'correct' | 'wrong' | null>(null);
  const [sentenceClozeRevealed, setSentenceClozeRevealed] = useState(false);
  const [showClozeHint, setShowClozeHint] = useState(false);

  // Dictation state
  const [dictationScope, setDictationScope] = useState<DictationScope>(initialPrefs.dictationScope);
  const [dictationRate, setDictationRate] = useState<number>(initialPrefs.dictationRate);
  const [dictationAutoPlay, setDictationAutoPlay] = useState<boolean>(
    initialPrefs.dictationAutoPlay
  );
  const [dictationInput, setDictationInput] = useState('');
  const [dictationChecked, setDictationChecked] = useState<'correct' | 'wrong' | null>(null);
  const [showDictationHint, setShowDictationHint] = useState(false);
  const [isDictationSpeaking, setIsDictationSpeaking] = useState(false);

  // Shared IME mode for Cloze & Dictation typing inputs
  const [imeMode, setImeMode] = useState<KanaMode>(initialPrefs.imeMode);

  // Persist user preferences
  useEffect(() => {
    try {
      const payload: VocabPracticePrefs = {
        directionFilter,
        quizDirection,
        clozeSubMode,
        acceptKanaInCloze,
        dictationScope,
        dictationRate,
        dictationAutoPlay,
        imeMode,
      };
      localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(payload));
      localStorage.setItem(LEGACY_IME_STORAGE_KEY, imeMode);
    } catch {}
  }, [
    directionFilter,
    quizDirection,
    clozeSubMode,
    acceptKanaInCloze,
    dictationScope,
    dictationRate,
    dictationAutoPlay,
    imeMode,
  ]);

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

  const dueCardCount = useMemo(
    () => cards.filter((c) => isVocabCardDue(c)).length,
    [cards]
  );

  const distractorPool = allPoolCards.length >= sessionCards.length ? allPoolCards : sessionCards;
  const isSingleFlashcardSession =
    configuredModes.length === 1 && configuredModes[0] === 'flashcard';
  const isMixedSession = configuredModes.length > 1;
  const configuredModesKey = configuredModes.join(',');

  const flashcardQueue = useMemo<VocabReviewItem[]>(() => {
    if (!isSingleFlashcardSession) return [];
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
  }, [isSingleFlashcardSession, sessionCards, preferDueTurns, directionFilter]);

  const mixedQueue = useMemo<MixedQueueItem[]>(() => {
    if (isSingleFlashcardSession) return [];
    return buildMixedQueue(
      sessionCards,
      configuredModes,
      shuffleModesEnabled,
      directionFilter,
      distractorPool.length
    );
  }, [
    isSingleFlashcardSession,
    sessionCards,
    configuredModesKey,
    shuffleModesEnabled,
    directionFilter,
    distractorPool.length,
    sessionRunId,
  ]);

  const currentReviewItem = isSingleFlashcardSession
    ? flashcardQueue[currentIndex] || null
    : null;
  const currentMixedItem = !isSingleFlashcardSession
    ? mixedQueue[currentIndex] || null
    : null;

  const activeMode: VocabPracticeMode = isSingleFlashcardSession
    ? 'flashcard'
    : currentMixedItem?.mode || configuredModes[0] || 'flashcard';

  const currentCard: VocabCard | null = isSingleFlashcardSession
    ? currentReviewItem?.card || null
    : currentMixedItem?.card || null;

  const currentDirection: CardReviewDirection = isSingleFlashcardSession
    ? currentReviewItem?.direction || 'forward'
    : currentMixedItem?.direction || 'forward';

  const activeStageLength = isSingleFlashcardSession
    ? flashcardQueue.length
    : mixedQueue.length;

  const activeInputValue = activeMode === 'dictation' ? dictationInput : clozeInput;
  const activeInputSetter = activeMode === 'dictation' ? setDictationInput : setClozeInput;

  const typingIme = useJapaneseIme<HTMLInputElement>({
    value: activeInputValue,
    onChange: activeInputSetter,
    mode: imeMode,
  });

  const handleImeModeChange = useCallback(
    (nextMode: KanaMode) => {
      setImeMode(nextMode);
      typingIme.closeIme();
      if (nextMode === 'hiragana' || nextMode === 'katakana') {
        if (activeMode === 'dictation') {
          setDictationInput((prev) => romajiToKana(prev, nextMode, false));
        } else if (activeMode === 'cloze') {
          setClozeInput((prev) => romajiToKana(prev, nextMode, false));
        }
      }
      window.setTimeout(() => {
        typingIme.inputRef.current?.focus();
      }, 0);
    },
    [typingIme, activeMode]
  );

  const cycleImeMode = useCallback(() => {
    const order: KanaMode[] = ['hiragana', 'kanji', 'katakana', 'off'];
    const idx = order.indexOf(imeMode);
    const next = order[(idx + 1) % order.length];
    handleImeModeChange(next);
  }, [imeMode, handleImeModeChange]);

  const currentCardRef = useRef<VocabCard | null>(currentCard);
  currentCardRef.current = currentCard;
  const distractorPoolRef = useRef<VocabCard[]>(distractorPool);
  distractorPoolRef.current = distractorPool;
  const lastGradedBannerRef = useRef(lastGradedBanner);
  lastGradedBannerRef.current = lastGradedBanner;

  // Close settings popover on click outside
  useEffect(() => {
    if (!isSettingsOpen) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (
        settingsContainerRef.current &&
        !settingsContainerRef.current.contains(e.target as Node)
      ) {
        setIsSettingsOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    return () => document.removeEventListener('mousedown', handlePointerDown);
  }, [isSettingsOpen]);

  const resetCardInteractionState = useCallback(() => {
    stopJapaneseSpeech();
    setIsFlipped(false);
    setShowReverseHint(false);
    setSelectedOptionId(null);
    setClozeInput('');
    setClozePickedChar(null);
    setClozeResult(null);
    setSentenceClozeRevealed(false);
    setShowClozeHint(false);
    setDictationInput('');
    setDictationChecked(null);
    setShowDictationHint(false);
    setIsDictationSpeaking(false);
    typingIme.closeIme();
    setLastGradedBanner(null);
  }, [typingIme.closeIme]);

  const switchModesFromSummary = (nextModes: VocabPracticeMode[], useShuffleModes = false) => {
    stopJapaneseSpeech();
    setConfiguredModes(nextModes);
    setShuffleModesEnabled(useShuffleModes);
    setSessionCards(shuffleCards ? shuffleList(cards) : [...cards]);
    setCurrentIndex(0);
    setCorrectCount(0);
    setAttemptedCount(0);
    setMissedCardIds([]);
    setIsFinished(false);
    setIsSettingsOpen(false);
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
        currentReviewItem?.direction || currentMixedItem?.direction || 'forward';
      const baselineSrsState =
        currentReviewItem?.srsState ?? currentMixedItem?.srsState ?? currentCard.srsState;
      recordOutcome(currentCard.id, rating !== 'hard', 'srs', rating, {
        direction,
        baselineSrsState,
      });
      goNext();
    },
    [currentCard, currentReviewItem, currentMixedItem, recordOutcome, goNext]
  );

  // Build Quiz options once per card/index/direction so submitting an answer never reshuffles ABCD.
  // Never expose reading under options when quizDirection === 'reading-to-word' before answering!
  const quizOptions = useMemo<QuizOption[]>(() => {
    const targetCard = currentCardRef.current;
    if (!targetCard || activeMode !== 'quiz') return [];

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
      if (quizDirection === 'reading-to-word') {
        return {
          id: card.id,
          label: card.word,
          subLabel: undefined,
          revealedSubLabel: card.reading || undefined,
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
  }, [currentCard?.id, currentIndex, activeMode, quizDirection, sessionRunId]);

  const handlePickQuizOption = useCallback(
    (opt: QuizOption) => {
      if (!currentCard || selectedOptionId !== null) return;
      setSelectedOptionId(opt.id);
      recordOutcome(currentCard.id, opt.isCorrect, 'quiz');
    },
    [currentCard, selectedOptionId, recordOutcome]
  );

  // Active example sentence & cloze segment for Sentence Cloze
  const activeExample = useMemo(() => {
    if (!currentCard || currentCard.examples.length === 0) return null;
    for (const ex of currentCard.examples) {
      const seg = buildSentenceCloze(ex.jp, currentCard.word, currentCard.reading);
      if (seg) return { ex, seg };
    }
    return { ex: currentCard.examples[0], seg: null };
  }, [currentCard]);

  // Word cloze challenge (frozen per card/index/run so answering never reshuffles choices)
  const wordCloze = useMemo(() => {
    const targetCard = currentCardRef.current;
    if (!targetCard || activeMode !== 'cloze') return null;
    return buildWordClozeChallenge(targetCard, distractorPoolRef.current, currentIndex);
  }, [currentCard?.id, currentIndex, activeMode, sessionRunId]);

  const effectiveClozeKind: 'word' | 'sentence' = useMemo(() => {
    if (clozeSubMode === 'word') {
      return wordCloze ? 'word' : 'sentence';
    }
    if (clozeSubMode === 'sentence') {
      return activeExample ? 'sentence' : wordCloze ? 'word' : 'sentence';
    }
    if (wordCloze && (activeExample?.seg || activeExample)) {
      return currentIndex % 2 === 0 ? 'word' : 'sentence';
    }
    return wordCloze ? 'word' : 'sentence';
  }, [clozeSubMode, wordCloze, activeExample, currentIndex]);

  const finalizeTypingText = (raw: string): string => {
    if (imeMode === 'hiragana' || imeMode === 'katakana') {
      return romajiToKana(raw, imeMode, true);
    }
    return raw;
  };

  const handleWordClozeAnswer = (answerStr: string, fromChip = false) => {
    if (!currentCard || !wordCloze || clozeResult !== null) return;
    typingIme.closeIme();
    const finalized = fromChip ? answerStr.trim() : finalizeTypingText(answerStr).trim();
    if (!fromChip && finalized !== clozeInput) {
      setClozeInput(finalized);
    }
    if (!finalized) return;

    if (fromChip) setClozePickedChar(finalized);
    const normInput = normalizeVocabText(finalized);
    const valid = new Set<string>([
      normalizeVocabText(wordCloze.missingAnswer),
      normalizeVocabText(currentCard.word),
    ]);
    if (acceptKanaInCloze && currentCard.reading) {
      valid.add(normalizeVocabText(currentCard.reading));
    }

    const isCorrect = valid.has(normInput);
    setClozeResult(isCorrect ? 'correct' : 'wrong');
    recordOutcome(currentCard.id, isCorrect, 'cloze');
    if (currentCard.reading || currentCard.word) {
      speakJapanese(currentCard.reading || currentCard.word);
    }
  };

  const handleSentenceClozeCheck = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!currentCard || clozeResult !== null) return;
    typingIme.closeIme();
    const finalized = finalizeTypingText(clozeInput);
    if (finalized !== clozeInput) {
      setClozeInput(finalized);
    }
    const normInput = normalizeVocabText(finalized);
    if (!normInput) return;

    const valid = new Set<string>([normalizeVocabText(currentCard.word)]);
    if (activeExample?.seg?.answer) {
      valid.add(normalizeVocabText(activeExample.seg.answer));
    }
    if (acceptKanaInCloze && currentCard.reading) {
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
      activeMode !== 'dictation' ||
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
    activeMode,
    isFinished,
    currentCard?.id,
    currentIndex,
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
    typingIme.closeIme();

    const finalizedInput = finalizeTypingText(dictationInput);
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

  // Keyboard shortcuts (defer to stacked Kanji modal or open settings popover)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (inspectedKanji) return;
      if (e.key === 'Escape') {
        if (isSettingsOpen) {
          setIsSettingsOpen(false);
          return;
        }
        stopJapaneseSpeech();
        onExit();
        return;
      }
      if (isSettingsOpen || isFinished || !currentCard) return;

      const activeTag = (document.activeElement as HTMLElement | null)?.tagName;
      const isTyping = activeTag === 'INPUT' || activeTag === 'TEXTAREA';

      if (activeMode === 'flashcard' && !isTyping) {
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
      } else if (activeMode === 'quiz' && !isTyping) {
        const idx = Number(e.key) - 1;
        if (idx >= 0 && idx < quizOptions.length && selectedOptionId === null) {
          handlePickQuizOption(quizOptions[idx]);
        } else if (e.key === 'Enter' && selectedOptionId !== null) {
          e.preventDefault();
          goNext();
        }
      } else if (activeMode === 'cloze' && !isTyping) {
        if (
          effectiveClozeKind === 'sentence' &&
          e.code === 'Space' &&
          !sentenceClozeRevealed
        ) {
          e.preventDefault();
          setSentenceClozeRevealed(true);
        } else if (e.key === 'Enter' && clozeResult !== null) {
          e.preventDefault();
          goNext();
        }
      } else if (activeMode === 'dictation' && !isTyping) {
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
    isSettingsOpen,
    onExit,
    isFinished,
    currentCard,
    currentIndex,
    activeStageLength,
    activeMode,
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
    clozeResult,
    dictationChecked,
    playDictationAudio,
  ]);

  const handleRestartMissed = () => {
    const missedSet = new Set(missedCardIds);
    const subset = cards.filter((c) => missedSet.has(c.id));
    if (subset.length === 0) return;
    setPreferDueTurns(false);
    setSessionCards(shuffleCards ? shuffleList(subset) : subset);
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
    setSessionCards(shuffleCards ? shuffleList(cards) : [...cards]);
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
        <div className="bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200 dark:border-slate-700/80 p-8 max-w-md w-full text-center space-y-4">
          <BookOpen className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto" />
          <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
            {t('practice.noCards')}
          </p>
          <button
            type="button"
            onClick={onExit}
            className="px-4 py-2 text-xs font-bold text-white bg-teal-700 hover:bg-teal-800 rounded-xl cursor-pointer"
          >
            {t('practice.goBack')}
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
  const isFullStageFlashcard = activeMode === 'flashcard' && !isFinished && Boolean(currentCard);
  const activeSrsState =
    currentReviewItem?.srsState ?? currentMixedItem?.srsState ?? currentCard?.srsState;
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
            ? 'bg-rose-50/90 dark:bg-rose-950/45 border-rose-200 dark:border-rose-800/70 text-rose-900 dark:text-rose-200'
            : 'bg-emerald-50/90 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800/70 text-emerald-900 dark:text-emerald-200'
        }`}
      >
        <div className="flex items-center gap-1.5 font-bold tabular-nums">
          {isHard ? (
            <AlertTriangle className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400 shrink-0" />
          ) : (
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
          )}
          <span>
            {isHard
              ? t('practice.ratedHardInterval', { interval: lastGradedBanner.intervalLabel })
              : lastGradedBanner.rating === 'easy'
              ? t('practice.ratedEasyInterval', { interval: lastGradedBanner.intervalLabel })
              : t('practice.ratedGoodInterval', { interval: lastGradedBanner.intervalLabel })}
          </span>
        </div>

        <div className="flex items-center gap-1 text-[11px]">
          <span className="text-slate-500 dark:text-slate-400 mr-0.5">
            {t('practice.change')}
          </span>
          {(
            [
              { id: 'hard' as SrsRating, label: t('practice.rateHardForgot').split(' ')[0] },
              { id: 'good' as SrsRating, label: t('practice.rateGoodLabel') },
              { id: 'easy' as SrsRating, label: t('practice.rateEasyLabel') },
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
                    : 'bg-white dark:bg-[#131c2e] hover:bg-slate-50 dark:hover:bg-slate-800/70 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700/80'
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

  const renderImeStatusToggle = (disabled: boolean) => (
    <button
      type="button"
      disabled={disabled}
      onClick={cycleImeMode}
      title={t('practice.imeStatusTooltip')}
      className="text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-teal-800 dark:hover:text-teal-300 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-default whitespace-nowrap"
    >
      {t('practice.imePrefix')}{' '}
      <span className="font-semibold text-teal-800 dark:text-teal-300">{imeLabels[imeMode]}</span>
    </button>
  );

  const renderImeSectionInPopover = () => (
    <div className="space-y-1.5">
      <div className="text-xs font-semibold text-slate-700 dark:text-slate-200">
        {t('practice.japaneseIme')}
      </div>
      <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
        {(
          [
            { id: 'off', label: imeLabels.off },
            { id: 'hiragana', label: imeLabels.hiragana },
            { id: 'katakana', label: imeLabels.katakana },
            { id: 'kanji', label: imeLabels.kanji },
          ] as const
        ).map((opt) => (
          <button
            key={opt.id}
            type="button"
            onClick={() => handleImeModeChange(opt.id)}
            className={`px-2.5 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
              imeMode === opt.id
                ? 'bg-white dark:bg-[#131c2e] text-teal-800 dark:text-teal-300 shadow-2xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>
      <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
        {imeMode === 'hiragana' && t('practice.imeDescHiragana')}
        {imeMode === 'katakana' && t('practice.imeDescKatakana')}
        {imeMode === 'kanji' && t('practice.imeDescKanji')}
        {imeMode === 'off' && t('practice.imeDescOff')}
      </p>
    </div>
  );

  const sentenceClozeHasExplicitSeg = Boolean(activeExample?.seg);
  const dictationRateLabel = dictationRate === 0.7 ? '0.7x' : dictationRate === 1 ? '1.0x' : '0.85x';

  return (
    <div className="fixed inset-0 z-50 w-screen h-[100dvh] bg-slate-50 dark:bg-slate-900 flex flex-col overflow-hidden">
      {/* Focused Header: Exit + Title/Progress + Single Settings Button */}
      <header className="relative shrink-0 bg-white dark:bg-[#131c2e] border-b border-slate-200 dark:border-slate-700/80 px-3.5 sm:px-6 py-2.5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onExit}
            aria-label={t('practice.exitSessionAria')}
            className="w-10 h-10 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#131c2e] hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center cursor-pointer shrink-0 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">{title}</h2>
            <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums truncate">
              <span className="font-semibold text-teal-800 dark:text-teal-300">
                {isMixedSession
                  ? t('practice.mixedModeLabel', { mode: modeMeta[activeMode].label })
                  : modeMeta[activeMode].label}
              </span>
              <span aria-hidden="true"> · </span>
              <span>
                {isSingleFlashcardSession
                  ? t('practice.cardWord')
                  : t('practice.itemWord')}{' '}
                <strong className="text-slate-800 dark:text-slate-100">
                  {Math.min(currentIndex + 1, activeStageLength)}
                </strong>
                /{activeStageLength}
              </span>
              <span aria-hidden="true"> · </span>
              <span>
                {t('practice.correctLabel')}{' '}
                <strong className="text-slate-800 dark:text-slate-100">{correctCount}</strong>/{attemptedCount}
              </span>
            </div>
          </div>
        </div>

        {/* Single Settings Popover Trigger */}
        {!isFinished && (
          <div ref={settingsContainerRef} className="relative shrink-0">
            <button
              type="button"
              onClick={() => setIsSettingsOpen((v) => !v)}
              aria-expanded={isSettingsOpen}
              aria-haspopup="dialog"
              className={`min-h-[40px] px-3.5 py-2 rounded-xl border text-xs font-semibold inline-flex items-center gap-2 cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                isSettingsOpen
                  ? 'bg-teal-50 dark:bg-teal-950/60 border-teal-300 dark:border-teal-700/80 text-teal-800 dark:text-teal-300'
                  : 'bg-white dark:bg-[#131c2e] border-slate-200 dark:border-slate-700/80 hover:bg-slate-50 dark:hover:bg-slate-800/70 text-slate-700 dark:text-slate-200'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400 shrink-0" />
              <span>{t('practice.options')}</span>
            </button>

            {isSettingsOpen && (
              <div
                role="dialog"
                aria-label={t('practice.optionsAria', { mode: modeMeta[activeMode].label })}
                className="absolute right-0 top-full mt-2 w-[min(340px,calc(100vw-24px))] bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200 dark:border-slate-700/80 shadow-xl p-4 space-y-4 z-50"
              >
                <div className="flex items-center justify-between pb-2.5 border-b border-slate-100 dark:border-slate-800">
                  <div>
                    <div className="text-xs font-bold text-slate-900 dark:text-slate-100">
                      {t('practice.options')} · {modeMeta[activeMode].label}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {isMixedSession
                        ? t('practice.shufflingModesCount', { count: configuredModes.length })
                        : modeMeta[activeMode].shortDesc}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsSettingsOpen(false)}
                    aria-label={t('practice.closeOptionsAria')}
                    className="w-8 h-8 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {activeMode === 'flashcard' && (
                  <div className="space-y-4">
                    {hasTwoWayCards && (
                      <div className="space-y-1.5">
                        <div className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                          {t('practice.cardDirection')}
                        </div>
                        <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
                          {(
                            [
                              { id: 'all', label: t('practice.dirAll') },
                              { id: 'forward', label: t('practice.dirFwd') },
                              { id: 'reverse', label: t('practice.dirRev') },
                            ] as const
                          ).map((dir) => (
                            <button
                              key={dir.id}
                              type="button"
                              onClick={() => handleDirectionFilterChange(dir.id)}
                              className={`px-2 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                                directionFilter === dir.id
                                  ? 'bg-white dark:bg-[#131c2e] text-teal-800 dark:text-teal-300 shadow-2xs'
                                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                              }`}
                            >
                              {dir.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {isSingleFlashcardSession && (
                      <div className="space-y-1.5">
                        <div className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                          {t('practice.cardScope')}
                        </div>
                        <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
                          <button
                            type="button"
                            disabled={dueCardCount === 0}
                            onClick={() => {
                              setPreferDueTurns(true);
                              setCurrentIndex(0);
                              resetCardInteractionState();
                            }}
                            className={`px-2.5 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap disabled:opacity-45 disabled:cursor-not-allowed ${
                              preferDueTurns && dueCardCount > 0
                                ? 'bg-white dark:bg-[#131c2e] text-teal-800 dark:text-teal-300 shadow-2xs'
                                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                            }`}
                          >
                            {t('practice.dueFilter', { count: dueCardCount })}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setPreferDueTurns(false);
                              setCurrentIndex(0);
                              resetCardInteractionState();
                            }}
                            className={`px-2.5 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                              !preferDueTurns || dueCardCount === 0
                                ? 'bg-white dark:bg-[#131c2e] text-teal-800 dark:text-teal-300 shadow-2xs'
                                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                            }`}
                          >
                            {t('practice.allFilter', { count: sessionCards.length })}
                          </button>
                        </div>
                      </div>
                    )}

                    {!hasTwoWayCards && !isSingleFlashcardSession && (
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {t('practice.flashcardOptionsDesc')}
                      </p>
                    )}
                  </div>
                )}

                {activeMode === 'quiz' && (
                  <div className="space-y-1.5">
                    <div className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                      {t('practice.quizQuestionType')}
                    </div>
                    <div className="space-y-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
                      {(
                        [
                          {
                            id: 'word-to-meaning',
                            label: t('practice.quizWordToMeaning'),
                          },
                          {
                            id: 'meaning-to-word',
                            label: t('practice.quizMeaningToWord'),
                          },
                          {
                            id: 'reading-to-word',
                            label: t('practice.quizReadingToWord'),
                          },
                        ] as const
                      ).map((d) => (
                        <button
                          key={d.id}
                          type="button"
                          onClick={() => {
                            setQuizDirection(d.id);
                            setSelectedOptionId(null);
                          }}
                          className={`w-full text-left px-3 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                            quizDirection === d.id
                              ? 'bg-white dark:bg-[#131c2e] text-teal-800 dark:text-teal-300 shadow-2xs'
                              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                          }`}
                        >
                          {d.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {activeMode === 'cloze' && (
                  <div className="space-y-4">
                    <div className="space-y-1.5">
                      <div className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                        {t('practice.clozeExerciseType')}
                      </div>
                      <div className="space-y-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
                        {(
                          [
                            {
                              id: 'mixed',
                              label: t('practice.clozeMixed'),
                            },
                            {
                              id: 'word',
                              label: t('practice.clozeWord'),
                            },
                            {
                              id: 'sentence',
                              label: t('practice.clozeSentence'),
                            },
                          ] as const
                        ).map((sub) => (
                          <button
                            key={sub.id}
                            type="button"
                            onClick={() => {
                              setClozeSubMode(sub.id);
                              resetCardInteractionState();
                            }}
                            className={`w-full text-left px-3 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                              clozeSubMode === sub.id
                                ? 'bg-white dark:bg-[#131c2e] text-teal-800 dark:text-teal-300 shadow-2xs'
                                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                            }`}
                          >
                            {sub.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <label className="flex items-start gap-2.5 text-xs text-slate-700 dark:text-slate-200 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={acceptKanaInCloze}
                        onChange={(e) => setAcceptKanaInCloze(e.target.checked)}
                        className="mt-0.5 rounded border-slate-300 dark:border-slate-600 text-teal-700 dark:text-teal-400"
                      />
                      <span>
                        <strong className="block font-semibold text-slate-800 dark:text-slate-100">
                          {t('practice.acceptKanaTitle')}
                        </strong>
                        <span className="text-[11px] text-slate-500 dark:text-slate-400">
                          {t('practice.acceptKanaDesc')}
                        </span>
                      </span>
                    </label>

                    {renderImeSectionInPopover()}
                  </div>
                )}

                {activeMode === 'dictation' && (
                  <div className="space-y-4">
                    <div className="space-y-1.5">
                      <div className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                        {t('practice.audioContent')}
                      </div>
                      <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
                        <button
                          type="button"
                          onClick={() => {
                            setDictationScope('word');
                            resetCardInteractionState();
                          }}
                          className={`px-2.5 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                            dictationScope === 'word'
                              ? 'bg-white dark:bg-[#131c2e] text-teal-800 dark:text-teal-300 shadow-2xs'
                              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                          }`}
                        >
                          {t('practice.dictationWord')}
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
                              ? t('practice.dictationSentenceTitle')
                              : t('practice.dictationNoSentenceTitle')
                          }
                          className={`px-2.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                            dictationScope === 'sentence' && dictationSentenceExample
                              ? 'bg-white dark:bg-[#131c2e] text-teal-800 dark:text-teal-300 shadow-2xs cursor-pointer'
                              : dictationSentenceExample
                              ? 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white cursor-pointer'
                              : 'text-slate-400 opacity-55 cursor-not-allowed'
                          }`}
                        >
                          {t('practice.dictationSentence')}
                        </button>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <div className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                        {t('practice.playbackSpeed')}
                      </div>
                      <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
                        {(
                          [
                            { rate: 0.7, label: t('practice.speedSlow') },
                            { rate: 0.85, label: t('practice.speedMed') },
                            { rate: 1.0, label: t('practice.speedNormal') },
                          ] as const
                        ).map((r) => (
                          <button
                            key={r.rate}
                            type="button"
                            onClick={() => setDictationRate(r.rate)}
                            className={`px-2 py-1.5 text-xs font-semibold rounded-lg tabular-nums transition-colors cursor-pointer whitespace-nowrap ${
                              dictationRate === r.rate
                                ? 'bg-white dark:bg-[#131c2e] text-teal-800 dark:text-teal-300 shadow-2xs'
                                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                            }`}
                          >
                            {r.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <label className="flex items-center gap-2.5 text-xs text-slate-700 dark:text-slate-200 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={dictationAutoPlay}
                        onChange={(e) => setDictationAutoPlay(e.target.checked)}
                        className="rounded border-slate-300 dark:border-slate-600 text-teal-700 dark:text-teal-400"
                      />
                      <span className="font-semibold text-slate-800 dark:text-slate-100">
                        {t('practice.autoPlayNext')}
                      </span>
                    </label>

                    {renderImeSectionInPopover()}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </header>

      {/* Progress Bar */}
      <div className="h-1 w-full bg-slate-200 dark:bg-slate-700 shrink-0">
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
          <div className="w-full max-w-2xl bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200 dark:border-slate-700/80 p-6 sm:p-8 space-y-6 my-auto">
            <div className="text-center space-y-2">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800/70 text-emerald-700 dark:text-emerald-400 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-extrabold text-slate-900 dark:text-slate-100">
                {t('practice.summaryTitle')}
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 tabular-nums">
                <Trans
                  i18nKey="practice.summaryStats"
                  ns="vocab"
                  values={{
                    modeLabel: isMixedSession
                      ? t('practice.mixedSummary', { count: configuredModes.length })
                      : modeMeta[configuredModes[0]].label,
                    total: activeStageLength,
                    unit: isSingleFlashcardSession ? t('practice.unitCards') : t('practice.unitItems'),
                    accuracy: accuracyPct,
                    correct: correctCount,
                    attempted: attemptedCount,
                  }}
                  components={{
                    bold: <strong />,
                    accent: <strong className="text-teal-700 dark:text-teal-400" />,
                  }}
                />
              </p>
            </div>

            {missedCards.length > 0 && (
              <div className="space-y-2.5">
                <div className="text-xs font-bold text-slate-700 dark:text-slate-200">
                  {t('practice.missedTitle', { count: missedCards.length })}
                </div>
                <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-700/80 rounded-xl max-h-60 overflow-y-auto">
                  {missedCards.map((c) => (
                    <div
                      key={c.id}
                      className="px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0">
                        <span className="font-kanji text-base font-bold text-slate-900 dark:text-slate-100 mr-2">
                          <InteractiveKanjiText
                            text={c.word}
                            stripCloze={false}
                            kanjiClassName="hover:text-teal-700 dark:hover:text-teal-300 hover:bg-teal-50 dark:hover:bg-teal-950/60 rounded px-0.5 transition-colors cursor-pointer underline decoration-teal-300/70 underline-offset-2"
                          />
                        </span>
                        {c.reading && (
                          <span className="font-kanji text-teal-700 dark:text-teal-400 mr-2">({c.reading})</span>
                        )}
                        <span className="text-slate-600 dark:text-slate-300">{c.meaning}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => speakJapanese(c.reading || c.word)}
                        className="p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:text-teal-700 dark:hover:text-teal-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
                        title={t('common:listen')}
                      >
                        <Volume2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
              {missedCards.length > 0 && (
                <button
                  type="button"
                  onClick={handleRestartMissed}
                  className="px-4 py-2.5 text-xs font-bold text-white bg-teal-700 hover:bg-teal-800 rounded-xl inline-flex items-center gap-1.5 cursor-pointer min-h-[42px] whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>
                    {t('practice.retryMissed', { count: missedCards.length })}
                  </span>
                </button>
              )}
              <button
                type="button"
                onClick={handleRestartAll}
                className="px-4 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl inline-flex items-center gap-1.5 cursor-pointer min-h-[42px] whitespace-nowrap"
              >
                <RotateCw className="w-3.5 h-3.5" />
                <span>{t('practice.restartSession')}</span>
              </button>
              <button
                type="button"
                onClick={onExit}
                className="px-4 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-[#131c2e] border border-slate-300 dark:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-800/70 rounded-xl cursor-pointer min-h-[42px] whitespace-nowrap"
              >
                {t('practice.backToList')}
              </button>
            </div>

            {/* Quick follow-up mode switch */}
            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 text-center space-y-2.5">
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {t('practice.tryAnotherMode')}
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2">
                {!isMixedSession && (
                  <button
                    type="button"
                    onClick={() => switchModesFromSummary([...ALL_MODES], true)}
                    className="px-3.5 py-2 text-xs font-semibold text-teal-800 dark:text-teal-300 bg-teal-50/70 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/50 border border-teal-200 dark:border-teal-800/70 rounded-xl inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap min-h-[40px]"
                  >
                    <Shuffle className="w-3.5 h-3.5" />
                    <span>{t('practice.mixAll4Modes')}</span>
                  </button>
                )}
                {ALL_MODES.filter((m) => isMixedSession || m !== configuredModes[0]).map(
                  (nextM) => (
                    <button
                      key={nextM}
                      type="button"
                      onClick={() => switchModesFromSummary([nextM], false)}
                      className="px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700/80 rounded-xl transition-colors cursor-pointer whitespace-nowrap min-h-[40px]"
                    >
                      {modeMeta[nextM].label}
                    </button>
                  )
                )}
              </div>
            </div>
          </div>
        ) : currentCard && activeMode === 'flashcard' ? (
          <div className="flex-1 min-h-0 flex flex-col justify-between gap-2.5 sm:gap-3">
            {/* Card Row + Desktop Left/Right Arrows */}
            <div className="flex-1 min-h-0 w-full flex items-stretch justify-center gap-2 sm:gap-3 lg:gap-4">
              <button
                type="button"
                onClick={goPrev}
                disabled={currentIndex <= 0}
                className="hidden sm:flex self-center w-10 h-10 rounded-full bg-white dark:bg-[#131c2e] border border-slate-200 dark:border-slate-700/80 hover:border-teal-300 dark:hover:border-teal-700 hover:bg-teal-50 dark:hover:bg-teal-950/60 text-slate-600 dark:text-slate-300 hover:text-teal-800 dark:hover:text-teal-300 disabled:opacity-30 disabled:pointer-events-none items-center justify-center shadow-2xs transition-all cursor-pointer shrink-0"
                title={t('practice.prevCardTitle')}
                aria-label={t('practice.prevCardShort')}
              >
                <ChevronLeft className="w-5 h-5" />
              </button>

              <div
                onPointerDown={cardPointer.onPointerDown}
                onPointerCancel={cardPointer.onPointerCancel}
                onClick={(e) => {
                  if (cardPointer.shouldSuppressClick(e)) return;
                  setIsFlipped((f) => !f);
                }}
                className="flex-1 min-w-0 h-full bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200 dark:border-slate-700/80 shadow-sm p-3.5 sm:p-5 lg:p-6 flex flex-col justify-between select-text selection:bg-teal-100 dark:selection:bg-teal-900/60 selection:text-teal-950 dark:selection:text-teal-100 cursor-pointer transition-transform duration-150 overflow-hidden"
              >
                {/* Card Metadata Header */}
                <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 shrink-0 pb-2 border-b border-slate-100 dark:border-slate-800">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="font-semibold text-teal-800 dark:text-teal-300 shrink-0">
                      {t('practice.vocabCard')}
                    </span>
                    {currentDirection === 'reverse' && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-semibold text-sky-700 dark:text-sky-300 shrink-0">
                          {t('practice.reverseDirLabel')}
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
                      className="w-9 h-9 flex items-center justify-center text-slate-400 hover:text-teal-700 dark:hover:text-teal-300 hover:bg-teal-50 dark:hover:bg-teal-950/60 rounded-xl transition-colors cursor-pointer shrink-0"
                      title={t('practice.listenJpTitle')}
                      aria-label={t('practice.listenWordAria')}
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
                          <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                            {t('practice.meaningLabel')}
                            {currentCard.partOfSpeech ? ` · ${currentCard.partOfSpeech}` : ''}
                          </div>
                          <div className="text-2xl sm:text-4xl lg:text-5xl font-extrabold text-slate-900 dark:text-slate-100 leading-snug text-balance">
                            {currentCard.meaning}
                          </div>
                        </div>

                        {(() => {
                          const hintHanViet = isEn
                            ? ''
                            : currentCard.hanViet ||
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
                                className="px-3 py-1.5 text-xs font-semibold text-teal-800 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/50 border border-teal-200 dark:border-teal-800/70 rounded-xl inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                              >
                                <HelpCircle className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
                                <span>
                                  {showReverseHint
                                    ? t('practice.hideHint')
                                    : t('practice.showHint')}
                                </span>
                              </button>
                              {showReverseHint && (
                                <div className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 flex flex-wrap items-center justify-center gap-x-2 gap-y-1">
                                  {hintHanViet && (
                                    <span className="font-bold text-teal-800 dark:text-teal-300 uppercase">
                                      Hán-Việt: {hintHanViet}
                                    </span>
                                  )}
                                  {hintHanViet && currentCard.reading && (
                                    <span aria-hidden="true">·</span>
                                  )}
                                  {currentCard.reading && (
                                    <span className="font-mono font-semibold text-slate-700 dark:text-slate-200">
                                      Kana: {currentCard.reading}
                                    </span>
                                  )}
                                </div>
                              )}
                            </div>
                          );
                        })()}

                        <p className="text-xs sm:text-sm text-slate-400 select-none">
                          {t('practice.reversePrompt')}
                        </p>
                      </div>
                    ) : (
                      <div className="text-center space-y-4 my-auto px-4">
                        <div
                          className={`font-kanji font-black text-slate-900 dark:text-slate-100 tracking-wide leading-tight ${getFrontWordSizeClass(
                            currentCard.word
                          )}`}
                        >
                          {currentCard.word}
                        </div>
                        <p className="text-xs sm:text-sm text-slate-400 select-none">
                          {t('practice.tapToFlip')}
                        </p>
                      </div>
                    )
                  ) : (
                    <div className="w-full sm:h-full sm:min-h-0 animate-in fade-in duration-150">
                      <div className="w-full sm:h-full sm:min-h-0 grid grid-cols-1 sm:grid-cols-[2fr_3fr] gap-4 sm:gap-0 items-stretch">
                        <div className="sm:h-full sm:min-h-0 sm:overflow-y-auto sm:border-r sm:border-slate-100 dark:sm:border-slate-800 sm:pr-6 flex flex-col">
                          <div className="my-auto text-center space-y-2.5 py-2 w-full">
                            <div
                              className={`font-kanji font-black text-teal-900 dark:text-teal-200 leading-tight break-words ${getBackWordSizeClass(
                                currentCard.word
                              )}`}
                            >
                              <InteractiveKanjiText
                                text={currentCard.word}
                                stripCloze={false}
                                kanjiClassName="hover:text-teal-700 dark:hover:text-teal-300 hover:bg-teal-50 dark:hover:bg-teal-950/60 rounded-xl px-1 transition-colors cursor-pointer underline decoration-teal-300/80 decoration-2 underline-offset-4"
                              />
                            </div>

                            {currentCard.reading && (
                              <div className="font-mono text-sm sm:text-base lg:text-lg font-bold text-slate-700 dark:text-slate-200">
                                {currentCard.reading}
                              </div>
                            )}

                            {!isEn &&
                              (() => {
                                const displayHv =
                                  currentCard.hanViet ||
                                  suggestWordHanViet(currentCard.word, enrichedDetails);
                                if (!displayHv) return null;
                                return (
                                  <div className="text-sm sm:text-base font-bold text-teal-700 dark:text-teal-400 uppercase">
                                    {displayHv}
                                  </div>
                                );
                              })()}

                            <KanjiBreakdownStrip
                              text={currentCard.word}
                              align="center"
                              label={t('practice.tapKanjiInspect')}
                              className="pt-1"
                            />

                            {currentCard.note && (
                              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 max-w-sm mx-auto pt-1 leading-relaxed">
                                {currentCard.note}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="sm:h-full sm:min-h-0 sm:overflow-y-auto overscroll-contain sm:pl-6 sm:pr-2 flex flex-col">
                          <div className="sm:my-auto py-1 sm:py-3 space-y-3 sm:space-y-3.5 w-full max-w-3xl mx-auto">
                            <div className="p-3.5 sm:p-4 rounded-xl bg-teal-50/60 dark:bg-teal-950/60 border border-teal-100 dark:border-teal-800/70 text-center sm:text-left">
                              <span className="text-[11px] font-semibold text-teal-800 dark:text-teal-300 block mb-1">
                                {t('practice.meaningLabel')}
                              </span>
                              <p className="text-base sm:text-lg lg:text-xl font-bold text-slate-900 dark:text-slate-100 leading-snug">
                                {currentCard.meaning}
                              </p>
                            </div>

                            {currentCard.examples.length > 0 && (
                              <div className="space-y-2 text-left">
                                <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                                  {t('practice.examplesCountTitle', {
                                    count: currentCard.examples.length,
                                  })}
                                </div>
                                <div className="rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700/80 divide-y divide-slate-200/70 dark:divide-slate-700/80">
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
                                          className="w-9 h-9 flex items-center justify-center text-slate-500 dark:text-slate-400 hover:text-teal-700 dark:hover:text-teal-300 bg-white dark:bg-[#131c2e] hover:bg-teal-50 dark:hover:bg-teal-950/60 border border-slate-200 dark:border-slate-700/80 rounded-lg cursor-pointer shrink-0 shadow-2xs transition-colors"
                                          title={t('practice.listenExample')}
                                          aria-label={t('practice.listenExample')}
                                        >
                                          <Volume2 className="w-4 h-4" />
                                        </button>
                                        <div className="space-y-1 min-w-0 flex-1">
                                          <p className="font-kanji text-sm sm:text-base font-medium text-slate-900 dark:text-slate-100 leading-relaxed break-words">
                                            <InteractiveKanjiText
                                              text={cleanJp}
                                              stripCloze={false}
                                              highlightTargets={[
                                                currentCard.word,
                                                currentCard.reading || '',
                                              ]}
                                              kanjiClassName="hover:text-teal-700 dark:hover:text-teal-300 hover:bg-teal-50 dark:hover:bg-teal-950/60 rounded px-0.5 transition-colors cursor-pointer underline decoration-teal-300/70 underline-offset-4"
                                            />
                                          </p>
                                          {ex.kana && (
                                            <p className="text-xs sm:text-[13px] font-kanji text-teal-800 dark:text-teal-300 font-semibold leading-snug">
                                              {ex.kana}
                                            </p>
                                          )}
                                          {!isEn && ex.vi && (
                                            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-snug">
                                              {ex.vi}
                                            </p>
                                          )}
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
                <div className="flex items-center justify-center text-[11px] text-slate-400 shrink-0 pt-1.5 border-t border-slate-100/80 dark:border-slate-800 select-none">
                  {isFlipped ? (
                    <span>{t('practice.rateRecallFooter')}</span>
                  ) : (
                    <span className="flex items-center gap-1">
                      <RotateCw className="w-3 h-3" />
                      <span>{t('practice.flipCard')}</span>
                    </span>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  if (currentIndex + 1 < activeStageLength) {
                    setCurrentIndex((i) => i + 1);
                    resetCardInteractionState();
                  }
                }}
                disabled={currentIndex >= activeStageLength - 1}
                className="hidden sm:flex self-center w-10 h-10 rounded-full bg-white dark:bg-[#131c2e] border border-slate-200 dark:border-slate-700/80 hover:border-teal-300 dark:hover:border-teal-700 hover:bg-teal-50 dark:hover:bg-teal-950/60 text-slate-600 dark:text-slate-300 hover:text-teal-800 dark:hover:text-teal-300 disabled:opacity-30 disabled:pointer-events-none items-center justify-center shadow-2xs transition-all cursor-pointer shrink-0"
                title={t('practice.nextCardTitle')}
                aria-label={t('practice.nextCardAria')}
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
                  className="flex-1 h-10 rounded-xl bg-white dark:bg-[#131c2e] border border-slate-200 dark:border-slate-700/80 text-xs font-semibold text-slate-600 dark:text-slate-300 disabled:opacity-30 flex items-center justify-center gap-1"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span>{t('practice.prevCardShort')}</span>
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
                  className="flex-1 h-10 rounded-xl bg-white dark:bg-[#131c2e] border border-slate-200 dark:border-slate-700/80 text-xs font-semibold text-slate-600 dark:text-slate-300 disabled:opacity-30 flex items-center justify-center gap-1"
                >
                  <span>{t('practice.nextCard')}</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="w-full space-y-2 shrink-0">
                <div className="grid grid-cols-3 gap-2 sm:gap-3">
                  <button
                    type="button"
                    onClick={() => handleFlashcardRate('hard')}
                    className="min-h-[48px] py-2 px-2 rounded-xl border border-rose-200 dark:border-rose-800/70 bg-rose-50 dark:bg-rose-950/45 hover:bg-rose-100 dark:hover:bg-rose-950/70 text-rose-900 dark:text-rose-200 transition-colors cursor-pointer flex flex-col items-center justify-center"
                  >
                    <span className="flex items-center gap-1 text-xs sm:text-[13px] font-bold">
                      <AlertTriangle className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
                      <span>{t('practice.btnHard')}</span>
                    </span>
                    <span className="text-[10px] sm:text-[11px] font-mono tabular-nums text-rose-700 dark:text-rose-400">
                      {srsIntervals?.hard}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleFlashcardRate('good')}
                    className="min-h-[48px] py-2 px-2 rounded-xl border border-sky-200 dark:border-sky-800/70 bg-sky-50 dark:bg-sky-950/45 hover:bg-sky-100 dark:hover:bg-sky-950/70 text-sky-900 dark:text-sky-200 transition-colors cursor-pointer flex flex-col items-center justify-center"
                  >
                    <span className="flex items-center gap-1 text-xs sm:text-[13px] font-bold">
                      <ThumbsUp className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                      <span>{t('practice.btnGood')}</span>
                    </span>
                    <span className="text-[10px] sm:text-[11px] font-mono tabular-nums text-sky-700 dark:text-sky-300">
                      {srsIntervals?.good}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleFlashcardRate('easy')}
                    className="min-h-[48px] py-2 px-2 rounded-xl border border-emerald-200 dark:border-emerald-800/70 bg-emerald-50 dark:bg-emerald-950/50 hover:bg-emerald-100 dark:hover:bg-emerald-950/80 text-emerald-900 dark:text-emerald-200 transition-colors cursor-pointer flex flex-col items-center justify-center"
                  >
                    <span className="flex items-center gap-1 text-xs sm:text-[13px] font-bold">
                      <Zap className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                      <span>{t('practice.btnEasy')}</span>
                    </span>
                    <span className="text-[10px] sm:text-[11px] font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                      {srsIntervals?.easy}
                    </span>
                  </button>
                </div>

                <div className="flex sm:hidden items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={goPrev}
                    disabled={currentIndex <= 0}
                    className="flex-1 h-10 rounded-xl bg-white dark:bg-[#131c2e] border border-slate-200 dark:border-slate-700/80 text-xs font-semibold text-slate-600 dark:text-slate-300 disabled:opacity-30 flex items-center justify-center gap-1"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    <span>{t('practice.prevCardShort')}</span>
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
                    className="flex-1 h-10 rounded-xl bg-white dark:bg-[#131c2e] border border-slate-200 dark:border-slate-700/80 text-xs font-semibold text-slate-600 dark:text-slate-300 disabled:opacity-30 flex items-center justify-center gap-1"
                  >
                    <span>{t('practice.nextCard')}</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : currentCard ? (
          <div className="w-full max-w-3xl space-y-4 my-auto">
            {/* MODE 2: QUIZ TRẮC NGHIỆM */}
            {activeMode === 'quiz' && (
              <div className="bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200 dark:border-slate-700/80 p-5 sm:p-7 space-y-5">
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
                  <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    {quizDirection === 'word-to-meaning'
                      ? t('practice.quizPromptWordToMeaning')
                      : quizDirection === 'meaning-to-word'
                      ? t('practice.quizPromptMeaningToWord')
                      : t('practice.quizPromptReadingToWord')}
                  </span>

                  <button
                    type="button"
                    onClick={() => speakJapanese(currentCard.reading || currentCard.word)}
                    className="px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-900 hover:bg-teal-50 dark:hover:bg-teal-950/60 border border-slate-200 dark:border-slate-700/80 rounded-xl inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Volume2 className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
                    <span>{t('practice.listenShort')}</span>
                  </button>
                </div>

                {quizOptions.length < 2 ? (
                  <div className="p-6 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 text-center space-y-2 text-xs text-slate-600 dark:text-slate-300">
                    <p>{t('practice.quizMinWords')}</p>
                    <button
                      type="button"
                      onClick={() => switchModesFromSummary(['flashcard'], false)}
                      className="px-3.5 py-2 font-bold text-teal-800 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800/70 rounded-xl cursor-pointer"
                    >
                      {t('practice.switchToFlashcard')}
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="text-center py-3 space-y-1.5">
                      <div
                        className={
                          quizDirection === 'meaning-to-word'
                            ? 'text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-slate-100'
                            : 'font-kanji text-3xl sm:text-4xl font-black text-slate-900 dark:text-slate-100'
                        }
                      >
                        {quizDirection === 'word-to-meaning'
                          ? currentCard.word
                          : quizDirection === 'meaning-to-word'
                          ? currentCard.meaning
                          : currentCard.reading || currentCard.word}
                      </div>
                      {quizDirection === 'reading-to-word' && currentCard.partOfSpeech && (
                        <div className="text-xs text-slate-500 dark:text-slate-400">{currentCard.partOfSpeech}</div>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {quizOptions.map((opt, idx) => {
                        const isPicked = selectedOptionId === opt.id;
                        const isRevealed = selectedOptionId !== null;
                        const displayedSubLabel =
                          opt.subLabel ?? (isRevealed ? opt.revealedSubLabel : undefined);

                        let cardClass =
                          'bg-slate-50/70 dark:bg-slate-900 hover:bg-teal-50/60 dark:hover:bg-teal-950/60 border-slate-200 dark:border-slate-700/80 text-slate-800 dark:text-slate-100';
                        if (isRevealed) {
                          if (opt.isCorrect) {
                            cardClass = 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-500 text-emerald-900 dark:text-emerald-200';
                          } else if (isPicked && !opt.isCorrect) {
                            cardClass = 'bg-rose-50 dark:bg-rose-950/45 border-rose-400 text-rose-900 dark:text-rose-200';
                          } else {
                            cardClass = 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700/80 text-slate-400 opacity-75';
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
                              <span className="w-6 h-6 rounded-lg bg-white dark:bg-[#131c2e] border border-slate-200 dark:border-slate-700/80 text-[11px] font-bold text-slate-500 dark:text-slate-400 flex items-center justify-center shrink-0 tabular-nums">
                                {idx + 1}
                              </span>
                              <div className="min-w-0">
                                <div className="text-sm font-bold truncate font-kanji">
                                  {opt.label}
                                </div>
                                {displayedSubLabel && (
                                  <div className="text-[11px] opacity-75 truncate">
                                    {displayedSubLabel}
                                  </div>
                                )}
                              </div>
                            </div>

                            {isRevealed && opt.isCorrect && (
                              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                            )}
                            {isRevealed && isPicked && !opt.isCorrect && (
                              <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
                            )}
                          </button>
                        );
                      })}
                    </div>

                    {selectedOptionId !== null && (
                      <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
                        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                          <div className="space-y-1.5 text-xs min-w-0 flex-1">
                            <div className="font-bold text-slate-900 dark:text-slate-100 flex flex-wrap items-center gap-x-1.5 gap-y-1">
                              <button
                                type="button"
                                onClick={() => speakJapanese(currentCard.reading || currentCard.word)}
                                className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-teal-50 dark:hover:bg-teal-950/60 border border-slate-200 dark:border-slate-700/80 text-slate-600 dark:text-slate-300 hover:text-teal-700 dark:hover:text-teal-300 cursor-pointer shrink-0 transition-colors"
                                title={t('practice.listenWordTitle')}
                                aria-label={t('practice.listenWordTitle')}
                              >
                                <Volume2 className="w-3.5 h-3.5" />
                              </button>
                              <span className="font-kanji text-sm">
                                <InteractiveKanjiText
                                  text={currentCard.word}
                                  stripCloze={false}
                                  kanjiClassName="hover:text-teal-700 dark:hover:text-teal-300 hover:bg-teal-50 dark:hover:bg-teal-950/60 rounded px-0.5 transition-colors cursor-pointer underline decoration-teal-300/70 underline-offset-4"
                                />
                              </span>
                              {currentCard.reading && (
                                <span className="font-kanji text-teal-700 dark:text-teal-400">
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
                                  className="p-1.5 mt-0.5 rounded-lg bg-slate-50 dark:bg-slate-900 hover:bg-teal-50 dark:hover:bg-teal-950/60 border border-slate-200 dark:border-slate-700/80 text-slate-600 dark:text-slate-300 hover:text-teal-700 dark:hover:text-teal-300 cursor-pointer shrink-0 transition-colors"
                                  title={t('practice.listenExample')}
                                  aria-label={t('practice.listenExample')}
                                >
                                  <Volume2 className="w-3.5 h-3.5" />
                                </button>
                                <p className="text-slate-600 dark:text-slate-300 font-kanji leading-relaxed min-w-0">
                                  <InteractiveKanjiText
                                    text={currentCard.examples[0].jp}
                                    highlightTargets={[currentCard.word, currentCard.reading || '']}
                                    kanjiClassName="hover:text-teal-700 dark:hover:text-teal-300 hover:bg-teal-50 dark:hover:bg-teal-950/60 rounded px-0.5 transition-colors cursor-pointer underline decoration-teal-300/60 underline-offset-2"
                                  />
                                  {!isEn && currentCard.examples[0].vi && (
                                    <>
                                      {' '}— <span className="font-sans">{currentCard.examples[0].vi}</span>
                                    </>
                                  )}
                                </p>
                              </div>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={goNext}
                            className="px-4 py-2.5 text-xs font-bold text-white bg-teal-700 hover:bg-teal-800 rounded-xl inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap"
                          >
                            <span>{t('practice.nextEnter')}</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        {renderSrsGradedBanner(currentCard.id)}

                        <KanjiBreakdownStrip
                          text={currentCard.word}
                          compact
                          label={t('practice.kanjiBreakdownPrompt')}
                        />
                      </div>
                    )}
                  </>
                )}
              </div>
            )}

            {/* MODE 3: ĐIỀN TỪ & CLOZE HỢP NHẤT */}
            {activeMode === 'cloze' && (
              <div className="bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200 dark:border-slate-700/80 p-5 sm:p-7 space-y-5">
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
                  <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    {effectiveClozeKind === 'word' && wordCloze
                      ? t('practice.clozePromptWord')
                      : sentenceClozeHasExplicitSeg
                      ? t('practice.clozePromptSentence')
                      : t('practice.clozePromptMeaning')}
                  </span>

                  <button
                    type="button"
                    onClick={() => setShowClozeHint((v) => !v)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-xl border inline-flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                      showClozeHint
                        ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-700/80 text-amber-900 dark:text-amber-200'
                        : 'bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border-slate-200 dark:border-slate-700/80 text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    <HelpCircle className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
                    <span>
                      {showClozeHint ? t('practice.hideHint') : t('practice.hint')}
                    </span>
                  </button>
                </div>

                {effectiveClozeKind === 'word' && wordCloze ? (
                  <div className="space-y-5">
                    <div className="text-center space-y-2 py-2">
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
                                    title={t('practice.inspectCharTitle', { char: tok.char })}
                                    aria-label={t('practice.inspectCharAria', { char: tok.char })}
                                    className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-slate-50 dark:bg-slate-900 hover:bg-teal-50 dark:hover:bg-teal-950/60 border border-slate-200 dark:border-slate-700/80 hover:border-teal-400 flex items-center justify-center font-kanji text-3xl sm:text-4xl font-black text-slate-900 dark:text-slate-100 hover:text-teal-800 dark:hover:text-teal-300 transition-colors cursor-pointer underline decoration-teal-300/70 decoration-2 underline-offset-4"
                                  >
                                    {tok.char}
                                  </button>
                                );
                              }
                              return (
                                <span
                                  key={tok.index}
                                  className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 flex items-center justify-center font-kanji text-3xl sm:text-4xl font-black text-slate-900 dark:text-slate-100"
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
                                  title={t('practice.inspectCharTitle', { char: tok.char })}
                                  aria-label={t('practice.inspectCharAria', { char: tok.char })}
                                  className={`w-14 h-14 sm:w-16 sm:h-16 rounded-2xl border-2 border-dashed flex items-center justify-center font-kanji text-3xl sm:text-4xl font-black transition-colors cursor-pointer underline decoration-current/60 decoration-2 underline-offset-4 ${
                                    clozeResult === 'correct'
                                      ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/50 hover:bg-emerald-100 text-emerald-800 dark:text-emerald-300'
                                      : 'border-rose-400 bg-rose-50 dark:bg-rose-950/45 hover:bg-rose-100 text-rose-800 dark:text-rose-300'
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
                                    ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300'
                                    : clozeResult === 'wrong'
                                    ? 'border-rose-400 bg-rose-50 dark:bg-rose-950/45 text-rose-800 dark:text-rose-300'
                                    : 'border-teal-500 bg-teal-50/50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-400'
                                }`}
                              >
                                {isWordClozeRevealed ? tok.char : '？'}
                              </span>
                            );
                          });
                        })()}
                      </div>

                      <div className="space-y-1.5">
                        <p className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
                          {currentCard.meaning}
                        </p>
                        {(clozeResult !== null || showClozeHint) && (
                          <div className="flex items-center justify-center flex-wrap gap-2 text-xs text-slate-500 dark:text-slate-400">
                            {clozeResult !== null && (
                              <button
                                type="button"
                                onClick={() =>
                                  speakJapanese(currentCard.reading || currentCard.word)
                                }
                                className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-teal-50 dark:hover:bg-teal-950/60 border border-slate-200 dark:border-slate-700/80 text-slate-600 dark:text-slate-300 hover:text-teal-700 dark:hover:text-teal-300 cursor-pointer transition-colors"
                                title={t('practice.listenWordTitle')}
                                aria-label={t('practice.listenWordTitle')}
                              >
                                <Volume2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                            {!isEn &&
                              (currentCard.hanViet ||
                                suggestWordHanViet(currentCard.word, enrichedDetails)) && (
                                <span className="font-bold uppercase text-slate-600 dark:text-slate-300">
                                  {currentCard.hanViet ||
                                    suggestWordHanViet(currentCard.word, enrichedDetails)}
                                </span>
                              )}
                            {currentCard.reading && (
                              <span className="font-kanji font-semibold text-teal-700 dark:text-teal-400">
                                {!isEn ? '· ' : ''}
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
                            label={t('practice.kanjiBreakdownPrompt')}
                          />
                          {currentCard.examples[0] && (
                            <div className="mx-auto max-w-xl p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700/80 flex items-start gap-2 text-left text-xs">
                              <button
                                type="button"
                                onClick={() =>
                                  speakJapanese(stripAnkiClozeTags(currentCard.examples[0].jp))
                                }
                                className="p-1.5 rounded-lg bg-white dark:bg-[#131c2e] hover:bg-teal-50 dark:hover:bg-teal-950/60 border border-slate-200 dark:border-slate-700/80 text-slate-600 dark:text-slate-300 hover:text-teal-700 dark:hover:text-teal-300 cursor-pointer shrink-0 transition-colors"
                                title={t('practice.listenExample')}
                                aria-label={t('practice.listenExample')}
                              >
                                <Volume2 className="w-3.5 h-3.5" />
                              </button>
                              <div className="min-w-0 space-y-0.5">
                                <p className="font-kanji text-slate-800 dark:text-slate-100 leading-relaxed">
                                  <InteractiveKanjiText
                                    text={currentCard.examples[0].jp}
                                    highlightTargets={[currentCard.word, currentCard.reading || '']}
                                    kanjiClassName="hover:text-teal-700 dark:hover:text-teal-300 hover:bg-teal-50 dark:hover:bg-teal-950/60 rounded px-0.5 transition-colors cursor-pointer underline decoration-teal-300/60 underline-offset-2"
                                  />
                                </p>
                                {!isEn && currentCard.examples[0].vi && (
                                  <p className="text-slate-500 dark:text-slate-400">{currentCard.examples[0].vi}</p>
                                )}
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Quick Character Chip Selection */}
                    <div className="space-y-2">
                      <div className="text-xs font-medium text-slate-500 dark:text-slate-400 text-center">
                        {t('practice.pickOrTypeChar')}
                      </div>
                      <div className="flex flex-wrap items-center justify-center gap-2">
                        {wordCloze.choices.map((ch) => {
                          const isAns = ch === wordCloze.missingAnswer;
                          const isPicked = clozePickedChar === ch;
                          let cls =
                            'bg-slate-50 dark:bg-slate-900 hover:bg-teal-50 dark:hover:bg-teal-950/60 border-slate-200 dark:border-slate-700/80 hover:border-teal-400 text-slate-900 dark:text-slate-100';
                          if (clozeResult !== null) {
                            if (isAns) {
                              cls = 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-500 text-emerald-900 dark:text-emerald-200';
                            } else if (isPicked && !isAns) {
                              cls = 'bg-rose-50 dark:bg-rose-950/45 border-rose-400 text-rose-800 dark:text-rose-300';
                            } else {
                              cls = 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700/80 text-slate-400 opacity-60';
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

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-end">
                        {renderImeStatusToggle(clozeResult !== null)}
                      </div>
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          handleWordClozeAnswer(clozeInput, false);
                        }}
                        className="flex flex-col sm:flex-row gap-2"
                      >
                        <div className="relative flex-1">
                          <input
                            ref={typingIme.inputRef}
                            type="text"
                            value={clozeInput}
                            disabled={clozeResult !== null}
                            onChange={typingIme.handleChange}
                            onKeyDown={typingIme.handleKeyDown}
                            placeholder={t('practice.wordClozePlaceholder')}
                            className="w-full h-11 px-3.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-[#131c2e] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 text-sm font-kanji font-semibold focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-700 disabled:bg-slate-100 dark:disabled:bg-slate-800"
                          />
                          {typingIme.imeState.isOpen && (
                            <ImeCandidatePopover
                              candidates={typingIme.imeState.candidates}
                              selectedIndex={typingIme.imeState.selectedIndex}
                              onSelectCandidate={typingIme.commitCandidate}
                              onClose={typingIme.closeIme}
                              reading={typingIme.imeState.reading}
                              position={typingIme.imeState.position}
                              isLoading={typingIme.imeState.isLoading}
                            />
                          )}
                        </div>
                        {clozeResult === null ? (
                          <button
                            type="submit"
                            disabled={!clozeInput.trim()}
                            className="px-5 h-11 text-xs font-bold text-white bg-teal-700 hover:bg-teal-800 disabled:bg-slate-200 dark:disabled:bg-slate-800 disabled:text-slate-400 rounded-xl cursor-pointer whitespace-nowrap"
                          >
                            {t('practice.check')}
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={goNext}
                            className="px-5 h-11 text-xs font-bold text-white bg-teal-700 hover:bg-teal-800 rounded-xl inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                          >
                            <span>{t('practice.nextShortEnter')}</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </form>
                    </div>
                  </div>
                ) : (
                  /* SENTENCE / MEANING CLOZE */
                  <div className="space-y-5">
                    {activeExample && activeExample.seg ? (
                      (() => {
                        const sentenceKanjiContext = extractUniqueHanChars(activeExample.ex.jp);
                        return (
                          <div className="p-4 sm:p-5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 space-y-2.5">
                            <div className="flex items-start justify-between gap-3">
                              <div className="font-kanji text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 leading-relaxed min-w-0 flex-1">
                                <InteractiveKanjiText
                                  text={activeExample.seg.before}
                                  stripCloze={false}
                                  interactive={sentenceClozeRevealed}
                                  contextCharsOverride={sentenceKanjiContext}
                                  kanjiClassName="hover:text-teal-700 dark:hover:text-teal-300 hover:bg-teal-50 dark:hover:bg-teal-950/60 rounded px-0.5 transition-colors cursor-pointer underline decoration-teal-300/70 underline-offset-4"
                                />
                                <span
                                  className={`inline-flex items-center px-2.5 py-0.5 mx-1 rounded-lg border-2 ${
                                    sentenceClozeRevealed
                                      ? clozeResult === 'wrong'
                                        ? 'border-rose-400 bg-rose-50 dark:bg-rose-950/45 text-rose-800 dark:text-rose-300'
                                        : 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300'
                                      : 'border-dashed border-teal-500 bg-white dark:bg-[#131c2e] text-teal-700 dark:text-teal-400'
                                  }`}
                                >
                                  {sentenceClozeRevealed ? (
                                    <InteractiveKanjiText
                                      text={activeExample.seg.answer}
                                      stripCloze={false}
                                      contextCharsOverride={sentenceKanjiContext}
                                      kanjiClassName="hover:text-teal-800 dark:hover:text-teal-300 hover:bg-white/70 dark:hover:bg-slate-800/70 rounded px-0.5 transition-colors cursor-pointer underline decoration-current/60 underline-offset-4"
                                    />
                                  ) : clozeInput.trim() ? (
                                    clozeInput.trim()
                                  ) : activeExample.seg.hint ? (
                                    `[ ${activeExample.seg.hint} ]`
                                  ) : (
                                    '______'
                                  )}
                                </span>
                                <InteractiveKanjiText
                                  text={activeExample.seg.after}
                                  stripCloze={false}
                                  interactive={sentenceClozeRevealed}
                                  contextCharsOverride={sentenceKanjiContext}
                                  kanjiClassName="hover:text-teal-700 dark:hover:text-teal-300 hover:bg-teal-50 dark:hover:bg-teal-950/60 rounded px-0.5 transition-colors cursor-pointer underline decoration-teal-300/70 underline-offset-4"
                                />
                              </div>

                              {sentenceClozeRevealed && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    speakJapanese(stripAnkiClozeTags(activeExample.ex.jp))
                                  }
                                  className="p-2 rounded-xl bg-white dark:bg-[#131c2e] hover:bg-teal-50 dark:hover:bg-teal-950/60 border border-slate-200 dark:border-slate-700/80 text-slate-600 dark:text-slate-300 hover:text-teal-700 dark:hover:text-teal-300 cursor-pointer shrink-0 transition-colors"
                                  title={t('practice.listenExample')}
                                  aria-label={t('practice.listenExample')}
                                >
                                  <Volume2 className="w-4 h-4" />
                                </button>
                              )}
                            </div>

                            {!isEn && activeExample.ex.vi && (
                              <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200">{activeExample.ex.vi}</p>
                            )}
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                              {t('practice.targetWord')}{' '}
                              <strong className="text-slate-800 dark:text-slate-100">{currentCard.meaning}</strong>
                              {currentCard.partOfSpeech ? ` · ${currentCard.partOfSpeech}` : ''}
                            </p>
                          </div>
                        );
                      })()
                    ) : (
                      <div className="p-4 sm:p-5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 space-y-2">
                        <div className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-slate-100">
                          {currentCard.meaning}
                        </div>
                        {currentCard.partOfSpeech && (
                          <div className="text-xs text-slate-500 dark:text-slate-400">{currentCard.partOfSpeech}</div>
                        )}
                      </div>
                    )}

                    {showClozeHint && (
                      <div className="px-3.5 py-2 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 text-xs text-amber-900 dark:text-amber-200 flex flex-wrap gap-x-4 gap-y-1">
                        {currentCard.reading && (
                          <span>
                            {t('practice.readingPrefix')}{' '}
                            <strong className="font-kanji">{currentCard.reading}</strong>
                          </span>
                        )}
                        <span>
                          {t('practice.firstChar')}{' '}
                          <strong className="font-kanji">
                            {Array.from(activeExample?.seg?.answer || currentCard.word)[0]}…
                          </strong>
                        </span>
                      </div>
                    )}

                    {!sentenceClozeRevealed ? (
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-end">
                          {renderImeStatusToggle(false)}
                        </div>
                        <form onSubmit={handleSentenceClozeCheck} className="flex flex-col sm:flex-row gap-2">
                          <div className="relative flex-1">
                            <input
                              ref={typingIme.inputRef}
                              type="text"
                              value={clozeInput}
                              onChange={typingIme.handleChange}
                              onKeyDown={typingIme.handleKeyDown}
                              placeholder={t('practice.sentenceClozePlaceholder')}
                              className="w-full h-11 px-3.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-[#131c2e] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 text-sm font-kanji font-semibold focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-700"
                              autoFocus
                            />
                            {typingIme.imeState.isOpen && (
                              <ImeCandidatePopover
                                candidates={typingIme.imeState.candidates}
                                selectedIndex={typingIme.imeState.selectedIndex}
                                onSelectCandidate={typingIme.commitCandidate}
                                onClose={typingIme.closeIme}
                                reading={typingIme.imeState.reading}
                                position={typingIme.imeState.position}
                                isLoading={typingIme.imeState.isLoading}
                              />
                            )}
                          </div>
                          <button
                            type="submit"
                            disabled={!clozeInput.trim()}
                            className="px-4 h-11 text-xs font-bold text-white bg-teal-700 hover:bg-teal-800 disabled:bg-slate-200 dark:disabled:bg-slate-800 disabled:text-slate-400 rounded-xl cursor-pointer whitespace-nowrap"
                          >
                            {t('practice.check')}
                          </button>
                          <button
                            type="button"
                            onClick={() => setSentenceClozeRevealed(true)}
                            className="px-4 h-11 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>{t('practice.revealAnswer')}</span>
                          </button>
                        </form>
                      </div>
                    ) : (
                      <div className="space-y-3 pt-1">
                        {clozeResult !== null && (
                          <div
                            className={`p-3.5 rounded-xl border text-xs flex items-center justify-between gap-3 ${
                              clozeResult === 'correct'
                                ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800/70 text-emerald-900 dark:text-emerald-200'
                                : 'bg-rose-50 dark:bg-rose-950/45 border-rose-200 dark:border-rose-800/70 text-rose-900 dark:text-rose-200'
                            }`}
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              {clozeResult === 'correct' ? (
                                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                              ) : (
                                <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
                              )}
                              <div className="min-w-0">
                                <span className="font-bold mr-1.5">
                                  {clozeResult === 'correct'
                                    ? t('practice.correctExclaim')
                                    : t('practice.wrongExclaim')}
                                </span>
                                <span>
                                  {t('practice.answerLabel')}{' '}
                                  <strong className="font-kanji">
                                    <InteractiveKanjiText
                                      text={activeExample?.seg?.answer || currentCard.word}
                                      stripCloze={false}
                                      kanjiClassName="hover:text-teal-800 dark:hover:text-teal-300 hover:bg-white/70 dark:hover:bg-slate-800/70 rounded px-0.5 transition-colors cursor-pointer underline decoration-current/60 underline-offset-2"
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
                              className="p-1.5 rounded-lg bg-white/80 dark:bg-[#131c2e] hover:bg-white dark:hover:bg-[#131c2e] text-slate-700 dark:text-slate-200 cursor-pointer shrink-0"
                              title={t('common:listen')}
                            >
                              <Volume2 className="w-4 h-4" />
                            </button>
                          </div>
                        )}

                        <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 space-y-2 text-xs">
                          <div className="flex items-center justify-between gap-3">
                            <div className="flex flex-wrap items-baseline gap-x-1.5">
                              <strong className="font-kanji text-sm text-slate-900 dark:text-slate-100">
                                <InteractiveKanjiText
                                  text={currentCard.word}
                                  stripCloze={false}
                                  kanjiClassName="hover:text-teal-700 dark:hover:text-teal-300 hover:bg-teal-50 dark:hover:bg-teal-950/60 rounded px-0.5 transition-colors cursor-pointer underline decoration-teal-300/70 underline-offset-2"
                                />
                              </strong>
                              {currentCard.reading && (
                                <span className="font-kanji text-teal-700 dark:text-teal-400">
                                  ({currentCard.reading})
                                </span>
                              )}
                              <span className="text-slate-700 dark:text-slate-200">· {currentCard.meaning}</span>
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
                              className="p-1.5 rounded-lg bg-white dark:bg-[#131c2e] border border-slate-200 dark:border-slate-700/80 text-slate-600 dark:text-slate-300 hover:text-teal-700 dark:hover:text-teal-300 cursor-pointer shrink-0"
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
                                <span>{t('practice.nextShortEnter')}</span>
                                <ArrowRight className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="grid grid-cols-3 gap-2.5">
                            {(
                              [
                                {
                                  rating: 'hard' as SrsRating,
                                  label: t('practice.rateHardForgot'),
                                  cls: 'bg-rose-50 dark:bg-rose-950/45 hover:bg-rose-100 dark:hover:bg-rose-950/70 text-rose-800 dark:text-rose-300 border-rose-200 dark:border-rose-800/70',
                                },
                                {
                                  rating: 'good' as SrsRating,
                                  label: t('practice.rateGoodLabel'),
                                  cls: 'bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/50 text-teal-800 dark:text-teal-300 border-teal-200 dark:border-teal-800/70',
                                },
                                {
                                  rating: 'easy' as SrsRating,
                                  label: t('practice.rateEasyLabel'),
                                  cls: 'bg-emerald-50 dark:bg-emerald-950/50 hover:bg-emerald-100 dark:hover:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/70',
                                },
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
                )}
              </div>
            )}

            {/* MODE 4: NGHE CHÉP TỪ VỰNG / CÂU VÍ DỤ (DICTATION) */}
            {activeMode === 'dictation' && (
              <div className="bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200 dark:border-slate-700/80 p-5 sm:p-7 space-y-5">
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
                  <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                    {effectiveDictationScope === 'sentence'
                      ? t('practice.sentenceDictation')
                      : t('practice.wordDictation')}
                    <span aria-hidden="true"> · </span>
                    <span>{dictationRateLabel}</span>
                  </span>

                  <button
                    type="button"
                    onClick={() => setShowDictationHint((v) => !v)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-xl border inline-flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                      showDictationHint
                        ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-700/80 text-amber-900 dark:text-amber-200'
                        : 'bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border-slate-200 dark:border-slate-700/80 text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    <HelpCircle className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
                    <span>
                      {showDictationHint ? t('practice.hideHint') : t('practice.hint')}
                    </span>
                  </button>
                </div>

                {/* Audio Prompt Stage */}
                <div className="p-5 sm:p-6 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 text-center space-y-4">
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {effectiveDictationScope === 'sentence'
                      ? t('practice.sentenceDictationDesc')
                      : t('practice.wordDictationDesc')}
                  </p>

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
                          ? t('practice.playing')
                          : t('practice.replayWithRate', { rate: dictationRateLabel })}
                      </span>
                    </button>

                    {dictationRate > 0.72 && (
                      <button
                        type="button"
                        onClick={() => playDictationAudio(0.7)}
                        className="px-4 py-3 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-[#131c2e] hover:bg-teal-50 dark:hover:bg-teal-950/60 border border-slate-200 dark:border-slate-700/80 hover:border-teal-300 dark:hover:border-teal-700 transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                      >
                        <Volume2 className="w-4 h-4 text-teal-700 dark:text-teal-400" />
                        <span>{t('practice.playSlow')}</span>
                      </button>
                    )}
                  </div>

                  {showDictationHint && (
                    <div className="mx-auto max-w-xl px-4 py-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 text-xs text-amber-900 dark:text-amber-200 space-y-1 text-left">
                      {(effectiveDictationScope !== 'sentence' || !isEn) && (
                        <div>
                          {t('practice.meaningPrefix')}{' '}
                          <strong className="text-slate-900 dark:text-slate-100">
                            {effectiveDictationScope === 'sentence' && dictationSentenceExample
                              ? dictationSentenceExample.vi
                              : currentCard.meaning}
                          </strong>
                          {currentCard.partOfSpeech ? ` · ${currentCard.partOfSpeech}` : ''}
                        </div>
                      )}
                      <div className="tabular-nums">
                        {t('practice.startsWith')}{' '}
                        <strong className="font-kanji">
                          {Array.from(dictationExpectedAnswer)
                            .slice(0, effectiveDictationScope === 'sentence' ? 3 : 1)
                            .join('')}
                          …
                        </strong>{' '}
                        <span className="text-slate-600 dark:text-slate-300">
                          {effectiveDictationScope === 'word' && currentCard.reading
                            ? t('practice.charAndKanaLength', {
                                chars: Array.from(dictationExpectedAnswer).length,
                                kana: Array.from(currentCard.reading).length,
                              })
                            : t('practice.charLengthOnly', {
                                chars: Array.from(dictationExpectedAnswer).length,
                              })}
                        </span>
                      </div>
                    </div>
                  )}
                </div>

                {/* Single Clean Input Row + Subtle IME Indicator */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-[11px] text-slate-400">
                      <Trans
                        i18nKey="practice.pressRToReplay"
                        ns="vocab"
                        components={{
                          key: (
                            <kbd className="font-mono font-semibold text-slate-500 dark:text-slate-400" />
                          ),
                        }}
                      />
                    </span>
                    {renderImeStatusToggle(dictationChecked !== null)}
                  </div>

                  <form onSubmit={handleCheckDictation} className="flex flex-col sm:flex-row gap-2">
                    <div className="relative flex-1">
                      <input
                        ref={typingIme.inputRef}
                        type="text"
                        value={dictationInput}
                        disabled={dictationChecked !== null}
                        onChange={typingIme.handleChange}
                        onKeyDown={typingIme.handleKeyDown}
                        placeholder={
                          imeMode === 'hiragana'
                            ? t('practice.placeholderHiragana')
                            : imeMode === 'katakana'
                            ? t('practice.placeholderKatakana')
                            : imeMode === 'kanji'
                            ? t('practice.placeholderKanji')
                            : effectiveDictationScope === 'sentence'
                            ? t('practice.placeholderSentence')
                            : t('practice.placeholderWord')
                        }
                        className="w-full h-11 px-3.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-[#131c2e] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 text-sm font-kanji font-semibold focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-700 disabled:bg-slate-100 dark:disabled:bg-slate-800"
                        autoFocus
                      />

                      {typingIme.imeState.isOpen && (
                        <ImeCandidatePopover
                          candidates={typingIme.imeState.candidates}
                          selectedIndex={typingIme.imeState.selectedIndex}
                          onSelectCandidate={typingIme.commitCandidate}
                          onClose={typingIme.closeIme}
                          reading={typingIme.imeState.reading}
                          position={typingIme.imeState.position}
                          isLoading={typingIme.imeState.isLoading}
                        />
                      )}
                    </div>

                    {dictationChecked === null ? (
                      <button
                        type="submit"
                        disabled={!dictationInput.trim()}
                        className="px-5 h-11 text-xs font-bold text-white bg-teal-700 hover:bg-teal-800 disabled:bg-slate-200 dark:disabled:bg-slate-800 disabled:text-slate-400 rounded-xl cursor-pointer whitespace-nowrap"
                      >
                        {t('practice.check')}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={goNext}
                        className="px-5 h-11 text-xs font-bold text-white bg-teal-700 hover:bg-teal-800 rounded-xl inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                      >
                        <span>{t('practice.nextShortEnter')}</span>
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
                          ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800/70 text-emerald-900 dark:text-emerald-200'
                          : 'bg-rose-50 dark:bg-rose-950/45 border-rose-200 dark:border-rose-800/70 text-rose-900 dark:text-rose-200'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-2 min-w-0">
                          {dictationChecked === 'correct' ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                          ) : (
                            <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                          )}
                          <div className="space-y-1 min-w-0">
                            <div className="font-bold">
                              {dictationChecked === 'correct'
                                ? t('practice.dictationCorrect')
                                : t('practice.dictationWrong')}
                            </div>
                            <div className="text-sm font-kanji font-bold text-slate-900 dark:text-slate-100">
                              <InteractiveKanjiText
                                text={dictationExpectedAnswer}
                                stripCloze={false}
                                kanjiClassName="hover:text-teal-800 dark:hover:text-teal-300 hover:bg-white/70 dark:hover:bg-slate-800/70 rounded px-0.5 transition-colors cursor-pointer underline decoration-current/60 underline-offset-2"
                              />
                            </div>
                            {effectiveDictationScope === 'word' ? (
                              <div className="text-slate-700 dark:text-slate-200">
                                {currentCard.reading && (
                                  <span className="font-kanji font-semibold text-teal-800 dark:text-teal-300 mr-1.5">
                                    {currentCard.reading}
                                  </span>
                                )}
                                <span>· {currentCard.meaning}</span>
                              </div>
                            ) : dictationSentenceExample ? (
                              <div className="text-slate-700 dark:text-slate-200 space-y-0.5">
                                {dictationSentenceExample.kana && (
                                  <div className="font-kanji text-teal-800 dark:text-teal-300 font-semibold">
                                    {dictationSentenceExample.kana}
                                  </div>
                                )}
                                {!isEn && dictationSentenceExample.vi && (
                                  <div>{dictationSentenceExample.vi}</div>
                                )}
                              </div>
                            ) : null}
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => playDictationAudio()}
                          className="p-2 rounded-lg bg-white/80 dark:bg-[#131c2e] hover:bg-white dark:hover:bg-[#131c2e] text-slate-700 dark:text-slate-200 cursor-pointer shrink-0"
                          title={t('practice.replayShort')}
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
                      label={t('practice.kanjiBreakdownPrompt')}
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
