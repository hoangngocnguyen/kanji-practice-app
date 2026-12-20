import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  RotateCw,
  Volume2,
  SlidersHorizontal,
  CheckCircle2,
  AlertTriangle,
  ThumbsUp,
  Zap,
  PenTool,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  X,
  Headphones,
  MessageSquareQuote,
  Eye,
  Check,
  XCircle,
  ArrowRight,
  HelpCircle,
} from 'lucide-react';
import { useDecks } from '../context/DeckContext';
import { useKanji } from '../context/KanjiContext';
import { useLocale } from '../context/LocaleContext';
import { getEnglishMeaningsSync } from '../services/kanjiEnService';
import {
  CardExampleSentence,
  CardReviewDirection,
  FlashcardReviewItem,
  ReviewFilterMode,
  SrsRating,
  SrsState,
} from '../types/deck';
import { previewNextIntervals } from '../utils/srsAlgorithm';
import { speakJapanese } from '../utils/speech';
import { extractUniqueKanji } from '../utils/kanji';
import { getKanjiInfo, KANJI_DICTIONARY } from '../data/kanjiDictionary';
import {
  getStaticSentencesForKanji,
  loadKanjiSentencesStatic,
} from '../services/kanjiLevelService';
import { BlindWritingPad } from './BlindWritingPad';
import { useSelectionSafePointer } from '../utils/selectionInteraction';

type SrsStudyStyle = 'flip' | 'write' | 'listen' | 'cloze';

interface FlashcardSrsSessionProps {
  folderId: string;
  initialMode?: ReviewFilterMode;
  onlyDue?: boolean;
  onExit: () => void;
}

const isHanChar = (ch: string) => /\p{Script=Han}/u.test(ch);

function getFrontWordSizeClass(word: string): string {
  const len = Array.from(word || '').length;
  if (len <= 3) return 'text-5xl sm:text-7xl lg:text-8xl';
  if (len <= 5) return 'text-4xl sm:text-6xl lg:text-7xl';
  return 'text-3xl sm:text-5xl lg:text-6xl';
}

function getBackCompoundTextSizeClass(word: string): string {
  const len = Array.from(word || '').length;
  if (len <= 2) return 'text-4xl sm:text-5xl lg:text-6xl';
  if (len <= 4) return 'text-3xl sm:text-4xl lg:text-[44px]';
  if (len <= 6) return 'text-3xl sm:text-4xl lg:text-[40px]';
  return 'text-2xl sm:text-3xl lg:text-4xl';
}

function getBackCompoundWordSizeClass(word: string): string {
  const len = Array.from(word || '').length;
  const sizeClass = getBackCompoundTextSizeClass(word);
  return len <= 6 ? `${sizeClass} whitespace-nowrap` : `${sizeClass} break-keep`;
}

function renderHighlightedSentence(sentence: string, targets: string[]) {
  const target = targets.find((t) => t && sentence.includes(t));
  if (!target) return sentence;
  return sentence.split(target).map((seg, idx, arr) => (
    <React.Fragment key={idx}>
      {seg}
      {idx < arr.length - 1 && (
        <span className="text-teal-700 dark:text-teal-400 font-black underline decoration-teal-300 underline-offset-2">
          {target}
        </span>
      )}
    </React.Fragment>
  ));
}

export const FlashcardSrsSession: React.FC<FlashcardSrsSessionProps> = ({
  folderId,
  initialMode = 'all',
  onlyDue = true,
  onExit,
}) => {
  const {
    folders,
    items,
    srsConfig,
    setSrsConfig,
    getReviewCardsForFolder,
    gradeFlashcard,
  } = useDecks();
  const { inspectedKanji, openKanjiPracticeModal } = useKanji();
  const { isEn } = useLocale();

  const [filterMode, setFilterMode] = useState<ReviewFilterMode>(initialMode);
  const [directionFilter, setDirectionFilter] = useState<'all' | CardReviewDirection>('all');
  const [studyStyle, setStudyStyle] = useState<SrsStudyStyle>('flip');
  const [cramMode, setCramMode] = useState<boolean>(!onlyDue);
  const [queue, setQueue] = useState<FlashcardReviewItem[]>(() =>
    getReviewCardsForFolder(folderId, initialMode, onlyDue, 'all')
  );
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [initialTotal, setInitialTotal] = useState<number>(() =>
    getReviewCardsForFolder(folderId, initialMode, onlyDue, 'all').length
  );
  const [isFlipped, setIsFlipped] = useState(false);
  const [showReverseHint, setShowReverseHint] = useState(false);
  const [selectedChoice, setSelectedChoice] = useState<string | null>(null);
  const [autoGradedInfo, setAutoGradedInfo] = useState<{
    cardId: string;
    rating: SrsRating;
    intervalLabel: string;
    baselineSrsState: SrsState;
  } | null>(null);
  const [showConfig, setShowConfig] = useState(false);
  const [requeuedIds, setRequeuedIds] = useState<Set<string>>(new Set());
  const [stats, setStats] = useState({ hard: 0, good: 0, easy: 0 });
  const [staticSentencesReady, setStaticSentencesReady] = useState(false);
  const cardBodyRef = useRef<HTMLDivElement | null>(null);
  const answerDetailsRef = useRef<HTMLDivElement | null>(null);
  const cardPointer = useSelectionSafePointer();
  const kanjiPointer = useSelectionSafePointer();

  const hasTwoWayCards = useMemo(() => {
    const allFolderCards = getReviewCardsForFolder(folderId, 'all', false, 'all');
    return allFolderCards.some(
      (c) => c.cardMode === 'both' || c.direction === 'reverse'
    );
  }, [folderId, getReviewCardsForFolder]);

  // Preload static sentences dictionary once for single-Kanji fallback when DB has no custom examples
  useEffect(() => {
    loadKanjiSentencesStatic()
      .then(() => setStaticSentencesReady(true))
      .catch(() => {});
  }, []);

  const folder = folders.find((f) => f.id === folderId);
  const sessionTitle =
    folderId === '__ALL__'
      ? isEn
        ? 'All Due Cards Today'
        : 'Ôn gộp hôm nay (Mọi thư mục)'
      : folderId === '__MISTAKES__'
      ? isEn
        ? 'Tricky Kanji Review'
        : 'Ôn tập chữ hay sai'
      : folder?.name || (isEn ? 'Study Deck' : 'Bài học');

  const reloadSession = useCallback(
    (
      mode: ReviewFilterMode,
      isCram: boolean,
      dirFilter: 'all' | CardReviewDirection = directionFilter
    ) => {
      const cards = getReviewCardsForFolder(folderId, mode, !isCram, dirFilter);
      setQueue(cards);
      setCurrentIndex(0);
      setInitialTotal(cards.length);
      setIsFlipped(false);
      setShowReverseHint(false);
      setSelectedChoice(null);
      setAutoGradedInfo(null);
      setRequeuedIds(new Set());
      setStats({ hard: 0, good: 0, easy: 0 });
    },
    [folderId, getReviewCardsForFolder, directionFilter]
  );

  const handleModeChange = (mode: ReviewFilterMode) => {
    setFilterMode(mode);
    reloadSession(mode, cramMode, directionFilter);
  };

  const handleDirectionFilterChange = (nextDir: 'all' | CardReviewDirection) => {
    setDirectionFilter(nextDir);
    reloadSession(filterMode, cramMode, nextDir);
  };

  const handleStudyStyleChange = (style: SrsStudyStyle) => {
    setStudyStyle(style);
    setIsFlipped(false);
    setShowReverseHint(false);
    setSelectedChoice(null);
    setAutoGradedInfo(null);
  };

  const currentCard = queue[currentIndex] || null;
  const completedCount = Math.max(0, initialTotal - queue.length);
  const progressPercent =
    initialTotal > 0 ? Math.min(100, Math.round((completedCount / initialTotal) * 100)) : 100;

  const intervals = useMemo(() => {
    if (!currentCard) return { hard: '', good: '', easy: '' };
    return previewNextIntervals(currentCard.srsState, srsConfig);
  }, [currentCard, srsConfig]);

  // All unique constituent Kanji inside current word (supports 1, 2, 3+ Kanji compounds)
  const constituentKanji = useMemo(() => {
    if (!currentCard) return [];
    const sourceText =
      currentCard.cardType === 'compound'
        ? currentCard.word || currentCard.kanji
        : currentCard.kanji;
    const extracted = extractUniqueKanji(sourceText);
    if (extracted.length > 0) {
      return extracted.map((k) => ({
        char: k.kanji,
        hanViet:
          k.detail?.hanViet ||
          getKanjiInfo(k.kanji)?.hanViet ||
          (k.kanji === currentCard.kanji ? currentCard.hanViet : ''),
      }));
    }
    return currentCard.kanji
      ? [
          {
            char: currentCard.kanji,
            hanViet: currentCard.hanViet || getKanjiInfo(currentCard.kanji)?.hanViet || '',
          },
        ]
      : [];
  }, [currentCard]);

  const constituentKanjiChars = useMemo(
    () => constituentKanji.map((k) => k.char),
    [constituentKanji]
  );

  const handleInspectKanjiChar = useCallback(
    (char: string) => {
      if (!char) return;
      const contextList =
        constituentKanjiChars.length > 0 ? constituentKanjiChars : [char];
      openKanjiPracticeModal(char, contextList);
    },
    [constituentKanjiChars, openKanjiPracticeModal]
  );

  // Resolve up to 2 example sentences: DB-stored examples first, static fallback for Kanji cards
  const resolvedExamples: CardExampleSentence[] = useMemo(() => {
    if (!currentCard) return [];
    if (currentCard.examples && currentCard.examples.length > 0) {
      return currentCard.examples.slice(0, 2);
    }
    if (currentCard.cardType === 'kanji' && staticSentencesReady) {
      const staticList = getStaticSentencesForKanji(currentCard.kanji, 2).filter(
        (ex) => ex.source === 'static' && ex.jp && ex.vi
      );
      return staticList.map((ex, idx) => ({
        id: `static-${currentCard.kanji}-${idx}`,
        jp: ex.jp,
        kana: ex.kana || '',
        vi: ex.vi,
      }));
    }
    return [];
  }, [currentCard, staticSentencesReady]);

  // Build 4 smart choices for Listen & Cloze active recall modes
  const recallTargetText = useMemo(() => {
    if (!currentCard) return '';
    return currentCard.cardType === 'compound'
      ? currentCard.word || currentCard.kanji
      : currentCard.kanji;
  }, [currentCard]);

  const activeRecallOptions = useMemo(() => {
    if (!currentCard || !recallTargetText) return [];

    const poolTexts = new Set<string>();
    if (currentCard.cardType === 'compound') {
      for (const it of items) {
        for (const cw of it.compoundWords || []) {
          if (cw.word && cw.word !== recallTargetText) poolTexts.add(cw.word);
        }
      }
      for (const qCard of queue) {
        if (qCard.cardType === 'compound' && qCard.word && qCard.word !== recallTargetText) {
          poolTexts.add(qCard.word);
        }
      }
    } else {
      for (const it of items) {
        if (it.kanji && it.kanji !== recallTargetText) poolTexts.add(it.kanji);
      }
      for (const qCard of queue) {
        if (qCard.kanji && qCard.kanji !== recallTargetText) poolTexts.add(qCard.kanji);
      }
    }

    // Pad with dictionary Kanji/words if deck pool is tiny
    if (poolTexts.size < 6) {
      const dictKeys = Object.keys(KANJI_DICTIONARY);
      for (let i = 0; i < dictKeys.length && poolTexts.size < 12; i += 3) {
        const k = dictKeys[i];
        if (k && k !== recallTargetText) poolTexts.add(k);
      }
    }

    const distractors = Array.from(poolTexts)
      .sort(() => 0.5 - Math.random())
      .slice(0, 3);

    const opts = [recallTargetText, ...distractors];
    for (let i = opts.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [opts[i], opts[j]] = [opts[j], opts[i]];
    }
    return opts;
  }, [currentCard, recallTargetText, items, queue]);

  const clozePromptData = useMemo(() => {
    if (!currentCard) return null;
    const matchTarget =
      currentCard.cardType === 'compound'
        ? currentCard.word || currentCard.kanji
        : currentCard.kanji;
    const exWithTarget =
      resolvedExamples.find((ex) => matchTarget && ex.jp.includes(matchTarget)) ||
      resolvedExamples.find((ex) => currentCard.kanji && ex.jp.includes(currentCard.kanji));

    if (exWithTarget) {
      const tokenToMask = exWithTarget.jp.includes(matchTarget)
        ? matchTarget
        : currentCard.kanji;
      return {
        hasSentence: true,
        maskedJp: exWithTarget.jp.split(tokenToMask).join('【 ＿ 】'),
        fullJp: exWithTarget.jp,
        kana: exWithTarget.kana,
        vi: exWithTarget.vi,
        correctToken: tokenToMask,
      };
    }

    const enMeanings =
      isEn && currentCard.cardType === 'kanji'
        ? getEnglishMeaningsSync(currentCard.kanji)
        : [];
    const clueMeaning =
      currentCard.cardType === 'compound'
        ? isEn
          ? currentCard.word || 'Japanese compound'
          : currentCard.wordMeaning || 'Từ ghép tiếng Nhật'
        : isEn
        ? enMeanings.join(', ') || '—'
        : currentCard.meanings.join(', ') || currentCard.hanViet;
    const clueReading =
      currentCard.cardType === 'compound'
        ? currentCard.reading || ''
        : [...currentCard.onReadings.slice(0, 2), ...currentCard.kunReadings.slice(0, 2)]
            .filter(Boolean)
            .join(' · ');

    return {
      hasSentence: false,
      maskedJp: '',
      fullJp: recallTargetText,
      kana: clueReading,
      vi: clueMeaning,
      correctToken: recallTargetText,
    };
  }, [currentCard, resolvedExamples, recallTargetText, isEn]);

  // Reset choice, hint visibility, scroll position & auto-speak in Listen mode when moving to a card
  useEffect(() => {
    if (!isFlipped) {
      setSelectedChoice(null);
      setShowReverseHint(false);
    }
    if (cardBodyRef.current) cardBodyRef.current.scrollTop = 0;
    if (answerDetailsRef.current) answerDetailsRef.current.scrollTop = 0;
    if (!isFlipped && currentCard && studyStyle === 'listen' && recallTargetText) {
      const timer = window.setTimeout(() => {
        speakJapanese(recallTargetText);
      }, 150);
      return () => window.clearTimeout(timer);
    }
  }, [currentCard?.cardId, studyStyle, isFlipped, recallTargetText]);

  useEffect(() => {
    setShowReverseHint(false);
    setAutoGradedInfo((prev) =>
      prev && currentCard && prev.cardId === currentCard.cardId ? prev : null
    );
  }, [currentCard?.cardId]);

  const handleAdvanceAutoGraded = useCallback(() => {
    if (!currentCard) return;
    const rating =
      autoGradedInfo && autoGradedInfo.cardId === currentCard.cardId
        ? autoGradedInfo.rating
        : 'good';

    const nextQueue = queue.filter((_, idx) => idx !== currentIndex);
    if (rating === 'hard' && !requeuedIds.has(currentCard.cardId)) {
      setRequeuedIds((s) => new Set(s).add(currentCard.cardId));
      nextQueue.push(currentCard);
    }

    setQueue(nextQueue);
    setCurrentIndex((prevIdx) =>
      nextQueue.length === 0 ? 0 : Math.min(prevIdx, nextQueue.length - 1)
    );
    setIsFlipped(false);
    setSelectedChoice(null);
    setAutoGradedInfo(null);
  }, [currentCard, autoGradedInfo, queue, currentIndex, requeuedIds]);

  const handlePrevCard = useCallback(() => {
    if (queue.length <= 1 || currentIndex <= 0) return;
    setCurrentIndex((i) => Math.max(0, i - 1));
    setIsFlipped(false);
    setSelectedChoice(null);
    setAutoGradedInfo(null);
  }, [queue.length, currentIndex]);

  const handleNextCard = useCallback(() => {
    if (currentCard && autoGradedInfo && autoGradedInfo.cardId === currentCard.cardId) {
      handleAdvanceAutoGraded();
      return;
    }
    if (queue.length <= 1 || currentIndex >= queue.length - 1) return;
    setCurrentIndex((i) => Math.min(queue.length - 1, i + 1));
    setIsFlipped(false);
    setSelectedChoice(null);
    setAutoGradedInfo(null);
  }, [queue.length, currentIndex, currentCard, autoGradedInfo, handleAdvanceAutoGraded]);

  const handleAutoGradeChoice = useCallback(
    (isCorrect: boolean) => {
      if (!currentCard) return;
      if (autoGradedInfo && autoGradedInfo.cardId === currentCard.cardId) return;

      const rating: SrsRating = isCorrect ? 'good' : 'hard';
      const baselineSrsState = currentCard.srsState;
      const res = gradeFlashcard(currentCard, rating);
      setStats((prev) => ({ ...prev, [rating]: prev[rating] + 1 }));
      setAutoGradedInfo({
        cardId: currentCard.cardId,
        rating,
        intervalLabel: res.intervalLabel,
        baselineSrsState,
      });
    },
    [currentCard, autoGradedInfo, gradeFlashcard]
  );

  const handleOverrideAutoGrade = useCallback(
    (newRating: SrsRating) => {
      if (!currentCard || !autoGradedInfo || autoGradedInfo.cardId !== currentCard.cardId) return;
      if (newRating === autoGradedInfo.rating) return;

      const oldRating = autoGradedInfo.rating;
      const res = gradeFlashcard(currentCard, newRating, {
        baselineSrsState: autoGradedInfo.baselineSrsState,
        skipStats: true,
      });

      setStats((prev) => ({
        ...prev,
        [oldRating]: Math.max(0, prev[oldRating] - 1),
        [newRating]: prev[newRating] + 1,
      }));
      setAutoGradedInfo({
        ...autoGradedInfo,
        rating: newRating,
        intervalLabel: res.intervalLabel,
      });
    },
    [currentCard, autoGradedInfo, gradeFlashcard]
  );

  const handleRate = useCallback(
    (rating: SrsRating) => {
      if (!currentCard) return;
      if (autoGradedInfo && autoGradedInfo.cardId === currentCard.cardId) {
        if (rating !== autoGradedInfo.rating) {
          handleOverrideAutoGrade(rating);
        }
        handleAdvanceAutoGraded();
        return;
      }

      gradeFlashcard(currentCard, rating);
      setStats((prev) => ({ ...prev, [rating]: prev[rating] + 1 }));

      const nextQueue = queue.filter((_, idx) => idx !== currentIndex);
      if (rating === 'hard' && !requeuedIds.has(currentCard.cardId)) {
        setRequeuedIds((s) => new Set(s).add(currentCard.cardId));
        nextQueue.push(currentCard);
      }

      setQueue(nextQueue);
      setCurrentIndex((prevIdx) =>
        nextQueue.length === 0 ? 0 : Math.min(prevIdx, nextQueue.length - 1)
      );
      setIsFlipped(false);
      setSelectedChoice(null);
      setAutoGradedInfo(null);
    },
    [
      currentCard,
      currentIndex,
      queue,
      gradeFlashcard,
      requeuedIds,
      autoGradedInfo,
      handleOverrideAutoGrade,
      handleAdvanceAutoGraded,
    ]
  );

  // Lock background scroll while flashcard review modal is open
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  // Keyboard shortcuts: paused automatically when PracticeModal (inspectedKanji) is open on top
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (inspectedKanji) return;
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        if (showConfig) {
          setShowConfig(false);
        } else {
          onExit();
        }
        return;
      }
      if (e.target instanceof HTMLButtonElement && (e.code === 'Space' || e.code === 'Enter')) {
        return;
      }
      const isCurrentAutoGraded = Boolean(
        currentCard && autoGradedInfo && autoGradedInfo.cardId === currentCard.cardId
      );
      if (e.code === 'Space' || e.code === 'Enter') {
        if (isFlipped && isCurrentAutoGraded) {
          e.preventDefault();
          handleAdvanceAutoGraded();
          return;
        }
        if (studyStyle === 'flip' || isFlipped || selectedChoice !== null) {
          e.preventDefault();
          if (currentCard) setIsFlipped((f) => !f);
        }
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handlePrevCard();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleNextCard();
      } else if (isFlipped && currentCard) {
        if (isCurrentAutoGraded) {
          if (e.key === '1') handleOverrideAutoGrade('hard');
          if (e.key === '2') handleOverrideAutoGrade('good');
          if (e.key === '3') handleOverrideAutoGrade('easy');
        } else {
          if (e.key === '1') handleRate('hard');
          if (e.key === '2') handleRate('good');
          if (e.key === '3') handleRate('easy');
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    inspectedKanji,
    currentCard,
    isFlipped,
    studyStyle,
    selectedChoice,
    autoGradedInfo,
    handleAdvanceAutoGraded,
    handleOverrideAutoGrade,
    handleRate,
    handlePrevCard,
    handleNextCard,
    showConfig,
    onExit,
  ]);

  const highlightTargets = useMemo(() => {
    if (!currentCard) return [];
    const list: string[] = [];
    if (currentCard.cardType === 'compound' && currentCard.word) {
      list.push(currentCard.word);
    }
    if (currentCard.kanji) {
      list.push(currentCard.kanji);
    }
    return list;
  }, [currentCard]);

  return (
    <div
      className="fixed inset-0 z-50 w-screen h-[100dvh] bg-slate-50 dark:bg-slate-900 flex flex-col overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-label={isEn ? 'Flashcard Review Session' : 'Phiên ôn tập Flashcard'}
    >
      <div className="w-full h-full p-2.5 sm:p-4 lg:px-6 lg:py-4 flex flex-col gap-2.5 sm:gap-3 overflow-hidden">
        {/* 1. Compact Top Control Bar + Progress */}
        <div className="space-y-2 shrink-0 w-full">
          <div className="bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200/90 dark:border-slate-700/80 px-3 py-2 sm:px-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={onExit}
                className="w-9 h-9 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:text-teal-800 dark:hover:text-teal-300 hover:bg-teal-50 dark:hover:bg-teal-950/60 border border-slate-200 dark:border-slate-700/80 rounded-xl transition-colors cursor-pointer shrink-0"
                title={isEn ? 'Close review session (Esc)' : 'Đóng phiên ôn tập (Esc)'}
                aria-label={isEn ? 'Close review session' : 'Đóng phiên ôn tập'}
              >
                <X className="w-4 h-4" />
              </button>
              <div className="min-w-0">
                <h2 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100 truncate max-w-[180px] sm:max-w-[360px] lg:max-w-[520px]">
                  {sessionTitle}
                </h2>
                <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                  <span>
                    {isEn ? 'Card' : 'Thẻ'} {queue.length > 0 ? currentIndex + 1 : 0} / {queue.length}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {cramMode
                      ? isEn
                        ? 'Cram all'
                        : 'Ôn toàn bộ'
                      : isEn
                      ? 'SRS Due'
                      : 'Đến hạn SRS'}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {/* Active Recall Study Style Switcher */}
              <div className="flex items-center gap-0.5 p-0.5 bg-teal-50/90 dark:bg-teal-950/60 border border-teal-200/80 dark:border-teal-800/70 rounded-xl">
                {(
                  [
                    { id: 'flip', label: isEn ? 'Flip' : 'Lật thẻ', icon: RotateCw },
                    { id: 'write', label: isEn ? 'Blind Write' : 'Viết mù', icon: PenTool },
                    { id: 'listen', label: isEn ? 'Listen' : 'Nghe', icon: Headphones },
                    { id: 'cloze', label: isEn ? 'Fill-in' : 'Điền câu', icon: MessageSquareQuote },
                  ] as const
                ).map((m) => {
                  const Icon = m.icon;
                  const active = studyStyle === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => handleStudyStyleChange(m.id)}
                      className={`px-2 sm:px-2.5 py-1 text-[11px] sm:text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1 ${
                        active
                          ? 'bg-teal-700 text-white shadow-2xs font-bold'
                          : 'text-teal-900 dark:text-teal-200 hover:bg-teal-100/70 dark:hover:bg-teal-900/50'
                      }`}
                    >
                      <Icon className="w-3 h-3 shrink-0" />
                      <span>{m.label}</span>
                    </button>
                  );
                })}
              </div>

              {hasTwoWayCards && (
                <div className="flex items-center gap-0.5 p-0.5 bg-slate-100 dark:bg-slate-800 rounded-xl">
                  {(
                    [
                      { id: 'all', label: isEn ? '2-way' : '2 chiều' },
                      { id: 'forward', label: isEn ? 'A→B' : 'Thuận A→B' },
                      { id: 'reverse', label: isEn ? 'B→A' : 'Đảo B→A' },
                    ] as const
                  ).map((dir) => (
                    <button
                      key={dir.id}
                      type="button"
                      onClick={() => handleDirectionFilterChange(dir.id)}
                      className={`px-2 sm:px-2.5 py-1 text-[11px] sm:text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        directionFilter === dir.id
                          ? 'bg-white dark:bg-[#131c2e] text-teal-800 dark:text-teal-300 shadow-2xs font-semibold'
                          : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      {dir.label}
                    </button>
                  ))}
                </div>
              )}

              <div className="flex items-center gap-0.5 p-0.5 bg-slate-100 dark:bg-slate-800 rounded-xl">
                {(
                  [
                    { id: 'all', label: isEn ? 'All' : 'Tất cả' },
                    { id: 'kanji', label: 'Kanji' },
                    { id: 'compound', label: isEn ? 'Compounds' : 'Từ ghép' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => handleModeChange(tab.id)}
                    className={`px-2 sm:px-2.5 py-1 text-[11px] sm:text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      filterMode === tab.id
                        ? 'bg-white dark:bg-[#131c2e] text-slate-900 dark:text-slate-100 shadow-2xs font-semibold'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setShowConfig((s) => !s)}
                className={`w-9 h-9 flex items-center justify-center rounded-xl border transition-colors cursor-pointer shrink-0 ${
                  showConfig
                    ? 'bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300 border-teal-300 dark:border-teal-700/80'
                    : 'bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 border-slate-200 dark:border-slate-700/80'
                }`}
                title={isEn ? 'Customize SRS intervals' : 'Tùy chỉnh thời gian Anki SRS'}
              >
                <SlidersHorizontal className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* SRS Interval Config Drawer */}
          {showConfig && (
            <div className="bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200 dark:border-slate-700/80 p-3.5 space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100">
                  {isEn ? 'Repetition intervals (Anki-style)' : 'Mốc thời gian lặp lại (chuẩn Anki)'}
                </h3>
                <button
                  type="button"
                  onClick={() => setSrsConfig({ hardMinutes: 10, goodDays: 1, easyDays: 4 })}
                  className="text-[11px] text-teal-700 dark:text-teal-400 hover:underline cursor-pointer"
                >
                  {isEn ? 'Default' : 'Mặc định'}
                </button>
              </div>
              <div className="grid grid-cols-3 gap-2 text-xs">
                <label className="space-y-1">
                  <span className="font-semibold text-rose-700 dark:text-rose-400 block text-[11px]">
                    {isEn ? 'Hard (min)' : 'Khó (phút)'}
                  </span>
                  <input
                    type="number"
                    min={1}
                    max={1440}
                    value={srsConfig.hardMinutes}
                    onChange={(e) =>
                      setSrsConfig({
                        ...srsConfig,
                        hardMinutes: Math.max(1, Number(e.target.value) || 10),
                      })
                    }
                    className="w-full px-2.5 py-1 border border-slate-200 dark:border-slate-700/80 rounded-lg font-mono tabular-nums"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-semibold text-sky-700 dark:text-sky-300 block text-[11px]">
                    {isEn ? 'Good (days)' : 'Tốt (ngày)'}
                  </span>
                  <input
                    type="number"
                    min={1}
                    max={60}
                    value={srsConfig.goodDays}
                    onChange={(e) =>
                      setSrsConfig({
                        ...srsConfig,
                        goodDays: Math.max(1, Number(e.target.value) || 1),
                      })
                    }
                    className="w-full px-2.5 py-1 border border-slate-200 dark:border-slate-700/80 rounded-lg font-mono tabular-nums"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-semibold text-emerald-700 dark:text-emerald-400 block text-[11px]">
                    {isEn ? 'Easy (days)' : 'Dễ (ngày)'}
                  </span>
                  <input
                    type="number"
                    min={1}
                    max={90}
                    value={srsConfig.easyDays}
                    onChange={(e) =>
                      setSrsConfig({
                        ...srsConfig,
                        easyDays: Math.max(1, Number(e.target.value) || 4),
                      })
                    }
                    className="w-full px-2.5 py-1 border border-slate-200 dark:border-slate-700/80 rounded-lg font-mono tabular-nums"
                  />
                </label>
              </div>
            </div>
          )}

          {/* Thin Progress Bar */}
          <div className="w-full h-1 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
            <div
              className="h-full bg-teal-700 transition-all duration-200"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>

        {/* 2. Expanded Responsive Card Stage + Action Group */}
        {!currentCard ? (
          <div className="flex-1 flex items-center justify-center py-4">
            <div className="w-full max-w-[520px] bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200/90 dark:border-slate-700/80 p-7 sm:p-8 text-center space-y-4 shadow-sm">
              <div className="w-12 h-12 mx-auto rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800/70 flex items-center justify-center text-emerald-700 dark:text-emerald-400">
                <CheckCircle2 className="w-7 h-7" />
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  {initialTotal === 0
                    ? folderId === '__MISTAKES__'
                      ? isEn
                        ? 'No tricky kanji left to review'
                        : 'Không còn chữ hay sai nào cần ôn'
                      : isEn
                      ? 'No cards due right now'
                      : 'Không có thẻ nào đến hạn ôn tập'
                    : isEn
                    ? 'Review session complete!'
                    : 'Hoàn thành phiên ôn tập!'}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {initialTotal === 0
                    ? folderId === '__MISTAKES__'
                      ? isEn
                        ? 'You have mastered all previously missed kanji.'
                        : 'Các chữ hay nhầm đã được bạn ôn vững.'
                      : isEn
                      ? 'All cards in this deck are scheduled for a later date.'
                      : 'Tất cả thẻ trong thư mục này đều chưa đến lịch ôn lại.'
                    : isEn
                    ? 'You finished every card due in this session.'
                    : 'Bạn đã hoàn tất toàn bộ thẻ cần ôn trong phiên này.'}
                </p>
              </div>

              {stats.hard + stats.good + stats.easy > 0 && (
                <div className="flex items-center justify-center gap-5 text-xs tabular-nums">
                  <span className="text-rose-700 dark:text-rose-400 font-semibold">
                    {isEn ? 'Hard' : 'Khó'}: {stats.hard}
                  </span>
                  <span className="text-sky-700 dark:text-sky-300 font-semibold">
                    {isEn ? 'Good' : 'Tốt'}: {stats.good}
                  </span>
                  <span className="text-emerald-700 dark:text-emerald-400 font-semibold">
                    {isEn ? 'Easy' : 'Dễ'}: {stats.easy}
                  </span>
                </div>
              )}

              <div className="flex items-center justify-center gap-2.5 pt-1 flex-wrap">
                <button
                  type="button"
                  onClick={() => {
                    setCramMode(true);
                    reloadSession(filterMode, true, directionFilter);
                  }}
                  className="px-3.5 py-2 text-xs sm:text-[13px] font-semibold text-teal-800 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/50 border border-teal-200 dark:border-teal-800/70 rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{isEn ? 'Review all cards' : 'Ôn lại tất cả'}</span>
                </button>
                <button
                  type="button"
                  onClick={onExit}
                  className="px-4 py-2 text-xs sm:text-[13px] font-bold text-white bg-teal-700 hover:bg-teal-800 rounded-xl transition-colors cursor-pointer"
                >
                  {isEn ? 'Back to deck' : 'Quay lại bài học'}
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex-1 min-h-0 flex flex-col justify-between gap-2.5 sm:gap-3">
            {/* Card Row + Desktop Left/Right Arrows */}
            <div className="flex-1 min-h-0 w-full flex items-stretch justify-center gap-2 sm:gap-3 lg:gap-4">
              {/* Desktop Left Arrow */}
              <button
                type="button"
                onClick={handlePrevCard}
                disabled={currentIndex <= 0}
                className="hidden sm:flex self-center w-10 h-10 rounded-full bg-white dark:bg-[#131c2e] border border-slate-200 dark:border-slate-700/80 hover:border-teal-300 dark:hover:border-teal-700 hover:bg-teal-50 dark:hover:bg-teal-950/60 text-slate-600 dark:text-slate-300 hover:text-teal-800 dark:hover:text-teal-300 disabled:opacity-30 disabled:pointer-events-none items-center justify-center shadow-2xs transition-all cursor-pointer shrink-0"
                title="Thẻ trước (←)"
                aria-label="Thẻ trước"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>

              {/* Expanded Flashcard Container: stretches full height & width inside full-screen workspace */}
              <div
                onPointerDown={cardPointer.onPointerDown}
                onPointerCancel={cardPointer.onPointerCancel}
                onClick={(e) => {
                  if (cardPointer.shouldSuppressClick(e)) return;
                  if (studyStyle === 'flip' || isFlipped) {
                    setIsFlipped((f) => !f);
                  }
                }}
                className={`flex-1 min-w-0 h-full bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200 dark:border-slate-700/80 shadow-sm p-3.5 sm:p-5 lg:p-6 flex flex-col justify-between select-text selection:bg-teal-100 dark:selection:bg-teal-900/60 selection:text-teal-950 dark:selection:text-teal-100 transition-transform duration-150 overflow-hidden ${
                  studyStyle === 'flip' || isFlipped ? 'cursor-pointer' : 'cursor-default'
                }`}
              >
                {/* Card Metadata Header */}
                <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 shrink-0 pb-2 border-b border-slate-100 dark:border-slate-800">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="font-semibold text-teal-800 dark:text-teal-300 shrink-0">
                      {currentCard.cardType === 'kanji'
                        ? isEn
                          ? 'Kanji Card'
                          : 'Thẻ Kanji'
                        : isEn
                        ? `${Array.from(currentCard.word || currentCard.kanji).length}-char Compound`
                        : `Thẻ Từ ghép ${Array.from(currentCard.word || currentCard.kanji).length} chữ`}
                    </span>
                    {currentCard.direction === 'reverse' && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-semibold text-sky-700 dark:text-sky-300 shrink-0">
                          {isEn ? 'Reverse (B → A)' : 'Chiều đảo (B → A)'}
                        </span>
                      </>
                    )}
                    <span aria-hidden="true">·</span>
                    <span className="truncate">{currentCard.folderName}</span>
                  </div>
                  {(isFlipped ||
                    (studyStyle === 'flip' && currentCard.direction !== 'reverse')) && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        speakJapanese(
                          currentCard.cardType === 'kanji'
                            ? currentCard.kanji
                            : currentCard.word || currentCard.kanji
                        );
                      }}
                      className="w-9 h-9 flex items-center justify-center text-slate-400 hover:text-teal-700 dark:hover:text-teal-300 hover:bg-teal-50 dark:hover:bg-teal-950/60 rounded-xl transition-colors cursor-pointer shrink-0"
                      title={isEn ? 'Listen to pronunciation' : 'Nghe phát âm tiếng Nhật'}
                      aria-label={isEn ? 'Listen to pronunciation' : 'Nghe phát âm từ đang học'}
                    >
                      <Volume2 className="w-4 h-4" />
                    </button>
                  )}
                </div>

                {/* Card Center Content */}
                <div
                  ref={cardBodyRef}
                  className={`flex-1 min-h-0 flex flex-col py-2 sm:py-3 ${
                    isFlipped
                      ? 'overflow-y-auto sm:overflow-hidden overscroll-contain'
                      : 'overflow-y-auto overscroll-contain'
                  }`}
                >
                  {!isFlipped ? (
                    studyStyle === 'write' ? (
                      <BlindWritingPad
                        key={`${currentCard.cardId}-blind`}
                        kanjiChars={
                          constituentKanjiChars.length > 0
                            ? constituentKanjiChars
                            : [currentCard.kanji]
                        }
                        hanViet={
                          isEn
                            ? ''
                            : currentCard.cardType === 'compound'
                            ? currentCard.wordHanViet || currentCard.hanViet
                            : currentCard.hanViet
                        }
                        meaning={
                          currentCard.cardType === 'compound'
                            ? isEn
                              ? currentCard.word || 'Japanese compound'
                              : currentCard.wordMeaning || 'Từ ghép tiếng Nhật'
                            : isEn
                            ? getEnglishMeaningsSync(currentCard.kanji).join(', ') || '—'
                            : currentCard.meanings.join(', ') || 'Chưa cập nhật nghĩa'
                        }
                        readingHint={
                          currentCard.cardType === 'compound'
                            ? currentCard.reading
                            : [
                                currentCard.onReadings.length > 0
                                  ? `On: ${currentCard.onReadings.slice(0, 2).join(', ')}`
                                  : '',
                                currentCard.kunReadings.length > 0
                                  ? `Kun: ${currentCard.kunReadings.slice(0, 2).join(', ')}`
                                  : '',
                              ]
                                .filter(Boolean)
                                .join(' · ')
                        }
                        audioText={recallTargetText}
                        onCompleteOrReveal={() => setIsFlipped(true)}
                      />
                    ) : studyStyle === 'listen' ? (
                      <div
                        onClick={(e) => e.stopPropagation()}
                        className="my-auto max-w-2xl w-full mx-auto space-y-5 px-2 text-center"
                      >
                        <div className="space-y-2.5">
                          <div className="text-[11px] font-bold uppercase tracking-wider text-teal-700 dark:text-teal-400">
                            {isEn ? 'Listen & pick the matching word' : 'Nghe phát âm & chọn chữ đúng'}
                          </div>
                          <button
                            type="button"
                            onClick={() => speakJapanese(recallTargetText)}
                            className="mx-auto w-20 h-20 rounded-2xl bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/50 border-2 border-teal-200 dark:border-teal-800/70 text-teal-800 dark:text-teal-300 flex items-center justify-center transition-transform active:scale-95 cursor-pointer shadow-2xs"
                            title={isEn ? 'Replay audio' : 'Nghe lại phát âm'}
                            aria-label={isEn ? 'Replay audio' : 'Nghe lại phát âm'}
                          >
                            <Volume2 className="w-8 h-8" />
                          </button>
                          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                            {isEn
                              ? 'Tap the speaker to replay, then pick the correct answer below'
                              : 'Bấm vào loa để nghe lại rồi chọn đáp án đúng bên dưới'}
                          </p>
                        </div>

                        <div className="grid grid-cols-2 gap-3 sm:gap-4">
                          {activeRecallOptions.map((opt) => {
                            const isSelected = selectedChoice === opt;
                            const isCorrect = opt === recallTargetText;
                            const showResult = selectedChoice !== null;

                            return (
                              <button
                                key={opt}
                                type="button"
                                disabled={showResult}
                                onClick={() => {
                                  const isRight = opt === recallTargetText;
                                  setSelectedChoice(opt);
                                  handleAutoGradeChoice(isRight);
                                  if (isRight) {
                                    window.setTimeout(() => setIsFlipped(true), 450);
                                  }
                                }}
                                className={`min-h-[68px] px-3 py-3 rounded-2xl border-2 font-kanji text-2xl sm:text-3xl font-black transition-all flex items-center justify-center gap-2 cursor-pointer disabled:cursor-default ${
                                  showResult && isCorrect
                                    ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-500 text-emerald-900 dark:text-emerald-200'
                                    : showResult && isSelected && !isCorrect
                                    ? 'bg-rose-50 dark:bg-rose-950/45 border-rose-400 text-rose-900 dark:text-rose-200'
                                    : 'bg-slate-50 dark:bg-slate-900 hover:bg-teal-50 dark:hover:bg-teal-950/60 border-slate-200 dark:border-slate-700/80 hover:border-teal-400 text-slate-900 dark:text-slate-100'
                                }`}
                              >
                                <span>{opt}</span>
                                {showResult && isCorrect && (
                                  <Check className="w-5 h-5 text-emerald-600 shrink-0" />
                                )}
                                {showResult && isSelected && !isCorrect && (
                                  <XCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0" />
                                )}
                              </button>
                            );
                          })}
                        </div>

                        {selectedChoice !== null && selectedChoice !== recallTargetText && (
                          <div className="pt-1 flex flex-col items-center gap-2">
                            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-800 dark:text-rose-300">
                              <AlertTriangle className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
                              <span>
                                {isEn
                                  ? `Marked Hard · Next review in ${autoGradedInfo?.intervalLabel || intervals.hard}`
                                  : `Đã tính mức Khó · Ôn lại sau ${autoGradedInfo?.intervalLabel || intervals.hard}`}
                              </span>
                            </span>
                            <button
                              type="button"
                              onClick={() => setIsFlipped(true)}
                              className="px-4 py-2 text-xs font-bold text-white bg-teal-700 hover:bg-teal-800 rounded-xl inline-flex items-center gap-1.5 cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>{isEn ? 'Show answer details' : 'Mở mặt sau xem chi tiết'}</span>
                            </button>
                          </div>
                        )}
                      </div>
                    ) : studyStyle === 'cloze' && clozePromptData ? (
                      <div
                        onClick={(e) => e.stopPropagation()}
                        className="my-auto max-w-2xl w-full mx-auto space-y-5 px-2 text-center"
                      >
                        <div className="space-y-2">
                          <div className="text-[11px] font-bold uppercase tracking-wider text-teal-700 dark:text-teal-400">
                            {clozePromptData.hasSentence
                              ? isEn
                                ? 'Fill in the blank'
                                : 'Điền chữ vào câu ngữ cảnh'
                              : isEn
                              ? 'Recall by meaning & reading'
                              : 'Nhớ chữ theo nghĩa & âm đọc'}
                          </div>

                          <div className="p-4 sm:p-5 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200/90 dark:border-slate-700/80 space-y-1.5">
                            {clozePromptData.hasSentence && (
                              <p className="font-kanji text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 leading-relaxed">
                                {clozePromptData.maskedJp}
                              </p>
                            )}
                            {(!isEn || !clozePromptData.hasSentence) && (
                              <p className="text-sm sm:text-base font-bold text-teal-900 dark:text-teal-200">
                                {clozePromptData.vi}
                              </p>
                            )}
                            {clozePromptData.kana && (
                              <p className="text-xs sm:text-sm font-mono text-slate-500 dark:text-slate-400">
                                {clozePromptData.kana}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-3 sm:gap-4">
                          {activeRecallOptions.map((opt) => {
                            const isSelected = selectedChoice === opt;
                            const isCorrect =
                              opt === clozePromptData.correctToken ||
                              opt === recallTargetText;
                            const showResult = selectedChoice !== null;

                            return (
                              <button
                                key={opt}
                                type="button"
                                disabled={showResult}
                                onClick={() => {
                                  setSelectedChoice(opt);
                                  handleAutoGradeChoice(isCorrect);
                                  speakJapanese(clozePromptData.fullJp || recallTargetText);
                                  if (isCorrect) {
                                    window.setTimeout(() => setIsFlipped(true), 500);
                                  }
                                }}
                                className={`min-h-[62px] px-3 py-2.5 rounded-2xl border-2 font-kanji text-2xl sm:text-3xl font-black transition-all flex items-center justify-center gap-2 cursor-pointer disabled:cursor-default ${
                                  showResult && isCorrect
                                    ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-500 text-emerald-900 dark:text-emerald-200'
                                    : showResult && isSelected && !isCorrect
                                    ? 'bg-rose-50 dark:bg-rose-950/45 border-rose-400 text-rose-900 dark:text-rose-200'
                                    : 'bg-white dark:bg-[#131c2e] hover:bg-teal-50 dark:hover:bg-teal-950/60 border-slate-200 dark:border-slate-700/80 hover:border-teal-400 text-slate-900 dark:text-slate-100'
                                }`}
                              >
                                <span>{opt}</span>
                                {showResult && isCorrect && (
                                  <Check className="w-5 h-5 text-emerald-600 shrink-0" />
                                )}
                                {showResult && isSelected && !isCorrect && (
                                  <XCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0" />
                                )}
                              </button>
                            );
                          })}
                        </div>

                        {selectedChoice !== null &&
                          selectedChoice !== clozePromptData.correctToken &&
                          selectedChoice !== recallTargetText && (
                            <div className="pt-1 flex flex-col items-center gap-2">
                              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-800 dark:text-rose-300">
                                <AlertTriangle className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
                                <span>
                                  {isEn
                                    ? `Marked Hard · Next review in ${autoGradedInfo?.intervalLabel || intervals.hard}`
                                    : `Đã tính mức Khó · Ôn lại sau ${autoGradedInfo?.intervalLabel || intervals.hard}`}
                                </span>
                              </span>
                              <button
                                type="button"
                                onClick={() => setIsFlipped(true)}
                                className="px-4 py-2 text-xs font-bold text-white bg-teal-700 hover:bg-teal-800 rounded-xl inline-flex items-center gap-1.5 cursor-pointer"
                              >
                                <Eye className="w-3.5 h-3.5" />
                                <span>{isEn ? 'Show answer details' : 'Mở mặt sau xem chi tiết'}</span>
                              </button>
                            </div>
                          )}
                      </div>
                    ) : currentCard.direction === 'reverse' ? (
                      <div className="text-center space-y-4 my-auto px-4 max-w-2xl mx-auto">
                        <div className="space-y-2">
                          <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                            {currentCard.cardType === 'kanji'
                              ? isEn
                                ? 'Meaning · Kanji'
                                : 'Nghĩa tiếng Việt · Chữ Kanji'
                              : isEn
                              ? `Meaning · ${Array.from(currentCard.word || currentCard.kanji).length}-char Compound`
                              : `Nghĩa tiếng Việt · Từ ghép ${Array.from(currentCard.word || currentCard.kanji).length} chữ`}
                          </div>
                          <div className="text-2xl sm:text-4xl lg:text-5xl font-extrabold text-slate-900 dark:text-slate-100 leading-snug text-balance">
                            {currentCard.cardType === 'kanji'
                              ? isEn
                                ? getEnglishMeaningsSync(currentCard.kanji).join(', ') || '—'
                                : currentCard.meanings.length > 0
                                ? currentCard.meanings.join(', ')
                                : currentCard.hanViet || 'Chưa cập nhật nghĩa'
                              : isEn
                              ? currentCard.reading || currentCard.word || '—'
                              : currentCard.wordMeaning || 'Chưa cập nhật nghĩa'}
                          </div>
                        </div>

                        {((currentCard.cardType === 'kanji' &&
                          ((!isEn && currentCard.hanViet) || currentCard.strokeCount)) ||
                          (currentCard.cardType === 'compound' &&
                            ((!isEn && currentCard.wordHanViet) || currentCard.reading))) && (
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
                                  ? isEn
                                    ? 'Hide hint'
                                    : 'Ẩn gợi ý'
                                  : isEn
                                  ? 'Show hint'
                                  : 'Hiện gợi ý'}
                              </span>
                            </button>
                            {showReverseHint && (
                              <div className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 flex flex-wrap items-center justify-center gap-x-2 gap-y-1">
                                {currentCard.cardType === 'kanji' ? (
                                  <>
                                    {!isEn && currentCard.hanViet && (
                                      <span className="font-bold text-teal-800 dark:text-teal-300 uppercase">
                                        Hán-Việt: {currentCard.hanViet}
                                      </span>
                                    )}
                                    {!isEn && currentCard.hanViet && currentCard.strokeCount && (
                                      <span aria-hidden="true">·</span>
                                    )}
                                    {currentCard.strokeCount && (
                                      <span className="font-semibold text-slate-700 dark:text-slate-200 tabular-nums">
                                        {currentCard.strokeCount}{' '}
                                        {isEn ? 'strokes' : 'nét'}
                                      </span>
                                    )}
                                  </>
                                ) : (
                                  <>
                                    {!isEn && currentCard.wordHanViet && (
                                      <span className="font-bold text-teal-800 dark:text-teal-300 uppercase">
                                        Hán-Việt: {currentCard.wordHanViet}
                                      </span>
                                    )}
                                    {!isEn && currentCard.wordHanViet && currentCard.reading && (
                                      <span aria-hidden="true">·</span>
                                    )}
                                    {currentCard.reading && (
                                      <span className="font-mono font-semibold text-slate-700 dark:text-slate-200">
                                        {isEn ? 'Reading:' : 'Cách đọc:'} {currentCard.reading}
                                      </span>
                                    )}
                                  </>
                                )}
                              </div>
                            )}
                          </div>
                        )}

                        <p className="text-xs sm:text-sm text-slate-400 select-none">
                          {currentCard.cardType === 'kanji'
                            ? isEn
                              ? 'Recall the kanji · Tap card or press Space to flip'
                              : 'Hãy nhớ mặt chữ Kanji · Chạm vào thẻ hoặc nhấn Space để lật'
                            : isEn
                            ? 'Recall the compound · Tap card or press Space to flip'
                            : 'Hãy nhớ từ ghép tiếng Nhật · Chạm vào thẻ hoặc nhấn Space để lật'}
                        </p>
                      </div>
                    ) : (
                      <div className="text-center space-y-4 my-auto px-4">
                        <div
                          className={`font-kanji font-black text-slate-900 dark:text-slate-100 tracking-wide leading-tight ${
                            currentCard.cardType === 'kanji'
                              ? 'text-8xl sm:text-9xl lg:text-[148px]'
                              : getFrontWordSizeClass(currentCard.word || currentCard.kanji)
                          }`}
                        >
                          {currentCard.cardType === 'kanji'
                            ? currentCard.kanji
                            : currentCard.word}
                        </div>
                        <p className="text-xs sm:text-sm text-slate-400 select-none">
                          {isEn
                            ? 'Tap card or press Space to flip'
                            : 'Chạm vào thẻ hoặc nhấn Space để lật'}
                        </p>
                      </div>
                    )
                  ) : (
                    <div className="w-full sm:h-full sm:min-h-0 animate-in fade-in duration-150">
                      {currentCard.cardType === 'kanji' ? (
                        <div className="w-full sm:h-full sm:min-h-0 grid grid-cols-1 sm:grid-cols-[2fr_3fr] gap-4 sm:gap-0 items-stretch">
                          {/* Left Column (40%): Fixed & Vertically Centered Kanji + Reading + Stroke Lookup */}
                          <div className="sm:h-full sm:min-h-0 sm:overflow-y-auto sm:border-r sm:border-slate-100 dark:sm:border-slate-800 sm:pr-6 flex flex-col">
                            <div className="my-auto flex sm:flex-col items-center justify-center gap-4 sm:gap-3 py-2 text-center w-full">
                              <span
                                role="button"
                                tabIndex={0}
                                onPointerDown={kanjiPointer.onPointerDown}
                                onPointerCancel={kanjiPointer.onPointerCancel}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (kanjiPointer.shouldSuppressClick(e)) return;
                                  handleInspectKanjiChar(currentCard.kanji);
                                }}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter' || e.key === ' ') {
                                    e.preventDefault();
                                    e.stopPropagation();
                                    handleInspectKanjiChar(currentCard.kanji);
                                  }
                                }}
                                className="inline-block select-text font-kanji font-black text-7xl sm:text-8xl lg:text-[112px] text-teal-900 dark:text-teal-200 hover:text-teal-700 dark:hover:text-teal-300 leading-none shrink-0 rounded-2xl px-3 py-1.5 hover:bg-teal-50/70 dark:hover:bg-teal-950/60 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500"
                                title={
                                  isEn
                                    ? `Click to inspect ${currentCard.kanji}`
                                    : `Nhấp để tra cứu chi tiết chữ ${currentCard.kanji}`
                                }
                                aria-label={
                                  isEn
                                    ? `Inspect kanji ${currentCard.kanji}`
                                    : `Tra cứu chữ Kanji ${currentCard.kanji}`
                                }
                              >
                                {currentCard.kanji}
                              </span>
                              <div className="flex flex-col items-start sm:items-center gap-2 min-w-0">
                                {!isEn && (
                                  <div className="text-base sm:text-lg lg:text-xl font-bold text-slate-900 dark:text-slate-100 break-words">
                                    {currentCard.hanViet || 'Chưa có Hán-Việt'}
                                  </div>
                                )}
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleInspectKanjiChar(currentCard.kanji);
                                  }}
                                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-teal-800 dark:text-teal-300 hover:bg-teal-50 dark:hover:bg-teal-950/60 border border-teal-200 dark:border-teal-800/70 rounded-xl transition-colors cursor-pointer w-fit whitespace-nowrap"
                                >
                                  <PenTool className="w-3.5 h-3.5" />
                                  <span>
                                    {isEn ? 'Stroke order & details' : 'Xem nét viết & Chi tiết'}
                                  </span>
                                </button>
                              </div>
                            </div>
                          </div>

                          {/* Right Column (60%): On/Kun + Meaning + Example Sentences */}
                          <div
                            ref={answerDetailsRef}
                            className="sm:h-full sm:min-h-0 sm:overflow-y-auto overscroll-contain sm:pl-6 sm:pr-2 flex flex-col"
                          >
                            <div className="sm:my-auto py-1 sm:py-3 space-y-3 sm:space-y-3.5 w-full max-w-3xl mx-auto">
                              <div className="grid grid-cols-2 gap-2.5 sm:gap-3 text-xs">
                                <div className="p-3 sm:p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-100 dark:border-slate-800">
                                  <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block mb-0.5">
                                    {isEn ? "On'yomi" : 'Âm On'}
                                  </span>
                                  <span className="font-mono font-bold text-slate-900 dark:text-slate-100 text-xs sm:text-sm lg:text-base break-words">
                                    {currentCard.onReadings.length > 0
                                      ? currentCard.onReadings.slice(0, 3).join(', ')
                                      : '—'}
                                  </span>
                                </div>
                                <div className="p-3 sm:p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-100 dark:border-slate-800">
                                  <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block mb-0.5">
                                    {isEn ? "Kun'yomi" : 'Âm Kun'}
                                  </span>
                                  <span className="font-mono font-bold text-slate-900 dark:text-slate-100 text-xs sm:text-sm lg:text-base break-words">
                                    {currentCard.kunReadings.length > 0
                                      ? currentCard.kunReadings.slice(0, 3).join(', ')
                                      : '—'}
                                  </span>
                                </div>
                              </div>

                              <div className="p-3.5 sm:p-4 rounded-xl bg-teal-50/60 dark:bg-teal-950/60 border border-teal-100 dark:border-teal-800/70">
                                <span className="text-[11px] font-semibold text-teal-800 dark:text-teal-300 block mb-1">
                                  {isEn ? 'Meaning' : 'Ý nghĩa'}
                                </span>
                                <p className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100 leading-snug">
                                  {isEn
                                    ? getEnglishMeaningsSync(currentCard.kanji).join(', ') || '—'
                                    : currentCard.meanings.length > 0
                                    ? currentCard.meanings.join(', ')
                                    : 'Chưa cập nhật nghĩa'}
                                </p>
                              </div>

                              {resolvedExamples.length > 0 && (
                                <div className="rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700/80 divide-y divide-slate-200/70 dark:divide-slate-700/80">
                                  {resolvedExamples.map((ex) => (
                                    <div
                                      key={ex.id}
                                      className="p-3 sm:p-3.5 flex items-start gap-3"
                                    >
                                      <button
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          speakJapanese(ex.jp);
                                        }}
                                        className="w-9 h-9 flex items-center justify-center text-slate-500 dark:text-slate-400 hover:text-teal-700 dark:hover:text-teal-300 bg-white dark:bg-[#131c2e] hover:bg-teal-50 dark:hover:bg-teal-950/60 border border-slate-200 dark:border-slate-700/80 rounded-lg cursor-pointer shrink-0 shadow-2xs transition-colors"
                                        title={isEn ? 'Listen to example' : 'Nghe câu ví dụ'}
                                        aria-label={isEn ? 'Listen to example' : 'Nghe câu ví dụ'}
                                      >
                                        <Volume2 className="w-4 h-4" />
                                      </button>
                                      <div className="space-y-1 min-w-0 flex-1">
                                        <p className="font-kanji text-sm sm:text-base font-medium text-slate-900 dark:text-slate-100 leading-snug break-words">
                                          {renderHighlightedSentence(ex.jp, highlightTargets)}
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
                                  ))}
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="w-full sm:h-full sm:min-h-0 grid grid-cols-1 sm:grid-cols-[2fr_3fr] gap-4 sm:gap-0 items-stretch">
                          {/* Left Column (40%): Compound Word + Reading + Constituent Kanji Chips */}
                          <div className="sm:h-full sm:min-h-0 sm:overflow-y-auto sm:border-r sm:border-slate-100 dark:sm:border-slate-800 sm:pr-6 flex flex-col">
                            <div className="my-auto text-center space-y-2.5 py-2 w-full">
                              <div
                                className={`font-kanji font-black text-teal-900 dark:text-teal-200 leading-tight text-center select-text ${getBackCompoundWordSizeClass(
                                  currentCard.word || ''
                                )}`}
                              >
                                {Array.from(currentCard.word || '').map((ch, idx) =>
                                  isHanChar(ch) ? (
                                    <span
                                      key={`${ch}-${idx}`}
                                      role="button"
                                      tabIndex={0}
                                      onPointerDown={kanjiPointer.onPointerDown}
                                      onPointerCancel={kanjiPointer.onPointerCancel}
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        if (kanjiPointer.shouldSuppressClick(e)) return;
                                        handleInspectKanjiChar(ch);
                                      }}
                                      onKeyDown={(e) => {
                                        if (e.key === 'Enter' || e.key === ' ') {
                                          e.preventDefault();
                                          e.stopPropagation();
                                          handleInspectKanjiChar(ch);
                                        }
                                      }}
                                      className={`inline select-text font-kanji font-black leading-tight ${getBackCompoundTextSizeClass(
                                        currentCard.word || ''
                                      )} hover:text-teal-700 hover:bg-teal-50 dark:hover:bg-teal-950/60 rounded-lg px-0.5 transition-colors cursor-pointer underline decoration-teal-300/70 decoration-2 underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500`}
                                      title={
                                        isEn
                                          ? `Click to inspect ${ch}`
                                          : `Nhấp để tra cứu chữ ${ch}`
                                      }
                                      aria-label={
                                        isEn ? `Inspect kanji ${ch}` : `Tra cứu chữ Kanji ${ch}`
                                      }
                                    >
                                      {ch}
                                    </span>
                                  ) : (
                                    <span key={`${ch}-${idx}`}>{ch}</span>
                                  )
                                )}
                              </div>

                              {currentCard.reading && (
                                <div className="font-mono text-sm sm:text-base lg:text-lg font-bold text-slate-700 dark:text-slate-200">
                                  {currentCard.reading}
                                </div>
                              )}

                              {!isEn && currentCard.wordHanViet && (
                                <div className="text-sm sm:text-base font-bold text-teal-700 dark:text-teal-400">
                                  {currentCard.wordHanViet}
                                </div>
                              )}

                              {constituentKanji.length > 0 && (
                                <div className="pt-1.5 flex flex-col items-center gap-1.5">
                                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                                    {isEn
                                      ? 'Tap a kanji to inspect:'
                                      : 'Nhấp chữ Kanji để tra cứu:'}
                                  </span>
                                  <div className="flex flex-wrap items-center justify-center gap-1.5">
                                    {constituentKanji.map((k) => (
                                      <button
                                        key={k.char}
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          handleInspectKanjiChar(k.char);
                                        }}
                                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 hover:bg-teal-50 dark:hover:bg-teal-950/60 border border-slate-200 dark:border-slate-700/80 hover:border-teal-300 dark:hover:border-teal-700 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:text-teal-900 dark:hover:text-teal-200 transition-colors cursor-pointer"
                                        title={
                                          isEn
                                            ? `Inspect details & stroke order for ${k.char}`
                                            : `Xem chi tiết & nét viết chữ ${k.char}`
                                        }
                                      >
                                        <span className="font-kanji font-black text-sm text-teal-800 dark:text-teal-300">
                                          {k.char}
                                        </span>
                                        {!isEn && k.hanViet && (
                                          <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
                                            {k.hanViet}
                                          </span>
                                        )}
                                      </button>
                                    ))}
                                  </div>
                                </div>
                              )}
                            </div>
                          </div>

                          {/* Right Column (60%): Meaning + Practical Example Sentences */}
                          <div
                            ref={answerDetailsRef}
                            className="sm:h-full sm:min-h-0 sm:overflow-y-auto overscroll-contain sm:pl-6 sm:pr-2 flex flex-col"
                          >
                            <div className="sm:my-auto py-1 sm:py-3 space-y-3 sm:space-y-3.5 w-full max-w-3xl mx-auto">
                              {!isEn && (
                                <div className="p-3.5 sm:p-4 rounded-xl bg-teal-50/60 dark:bg-teal-950/60 border border-teal-100 dark:border-teal-800/70 text-center sm:text-left">
                                  <span className="text-[11px] font-semibold text-teal-800 dark:text-teal-300 block mb-1">
                                    Nghĩa tiếng Việt
                                  </span>
                                  <p className="text-base sm:text-lg lg:text-xl font-bold text-slate-900 dark:text-slate-100 leading-snug">
                                    {currentCard.wordMeaning}
                                  </p>
                                </div>
                              )}

                              {resolvedExamples.length > 0 && (
                                <div className="space-y-2 text-left">
                                  <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                                    {isEn
                                      ? `Examples (${resolvedExamples.length})`
                                      : `Ví dụ áp dụng (${resolvedExamples.length})`}
                                  </div>
                                  <div className="rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700/80 divide-y divide-slate-200/70 dark:divide-slate-700/80">
                                    {resolvedExamples.map((ex) => (
                                      <div
                                        key={ex.id}
                                        className="p-3 sm:p-3.5 flex items-start gap-3"
                                      >
                                        <button
                                          type="button"
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            speakJapanese(ex.jp);
                                          }}
                                          className="w-9 h-9 flex items-center justify-center text-slate-500 dark:text-slate-400 hover:text-teal-700 dark:hover:text-teal-300 bg-white dark:bg-[#131c2e] hover:bg-teal-50 dark:hover:bg-teal-950/60 border border-slate-200 dark:border-slate-700/80 rounded-lg cursor-pointer shrink-0 shadow-2xs transition-colors"
                                          title={isEn ? 'Listen to example' : 'Nghe câu ví dụ'}
                                          aria-label={isEn ? 'Listen to example' : 'Nghe câu ví dụ'}
                                        >
                                          <Volume2 className="w-4 h-4" />
                                        </button>
                                        <div className="space-y-1 min-w-0 flex-1">
                                          <p className="font-kanji text-sm sm:text-base font-medium text-slate-900 dark:text-slate-100 leading-snug break-words">
                                            {renderHighlightedSentence(
                                              ex.jp,
                                              highlightTargets
                                            )}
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
                                    ))}
                                  </div>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Card Footer Hint */}
                <div className="flex items-center justify-center text-[11px] text-slate-400 shrink-0 pt-1.5 border-t border-slate-100/80 dark:border-slate-800 select-none">
                  {isFlipped ? (
                    autoGradedInfo?.cardId === currentCard.cardId ? (
                      <span>
                        {isEn
                          ? 'Press Enter/Space for next · Keys 1, 2, 3 to change rating'
                          : 'Nhấn Enter/Space sang thẻ tiếp theo · Phím 1, 2, 3 để đổi mức'}
                      </span>
                    ) : (
                      <span>
                        {isEn
                          ? 'Rate your recall below (1 · 2 · 3)'
                          : 'Chọn mức đánh giá bên dưới (1 · 2 · 3)'}
                      </span>
                    )
                  ) : (
                    <span className="flex items-center gap-1">
                      <RotateCw className="w-3 h-3" />
                      <span>{isEn ? 'Flip card' : 'Lật thẻ'}</span>
                    </span>
                  )}
                </div>
              </div>

              {/* Desktop Right Arrow */}
              <button
                type="button"
                onClick={handleNextCard}
                disabled={
                  !(autoGradedInfo && autoGradedInfo.cardId === currentCard.cardId) &&
                  currentIndex >= queue.length - 1
                }
                className="hidden sm:flex self-center w-10 h-10 rounded-full bg-white dark:bg-[#131c2e] border border-slate-200 dark:border-slate-700/80 hover:border-teal-300 dark:hover:border-teal-700 hover:bg-teal-50 dark:hover:bg-teal-950/60 text-slate-600 dark:text-slate-300 hover:text-teal-800 dark:hover:text-teal-300 disabled:opacity-30 disabled:pointer-events-none items-center justify-center shadow-2xs transition-all cursor-pointer shrink-0"
                title={isEn ? 'Next card (→)' : 'Thẻ tiếp theo (→)'}
                aria-label={isEn ? 'Next card' : 'Thẻ tiếp theo'}
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>

            {/* 3. Bottom Thumb-Zone Action Bar */}
            {!isFlipped ? (
              <div className="w-full flex sm:hidden items-center justify-between gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handlePrevCard}
                  disabled={currentIndex <= 0}
                  className="flex-1 h-10 rounded-xl bg-white dark:bg-[#131c2e] border border-slate-200 dark:border-slate-700/80 text-xs font-semibold text-slate-600 dark:text-slate-300 disabled:opacity-30 flex items-center justify-center gap-1"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span>{isEn ? 'Prev' : 'Thẻ trước'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleNextCard}
                  disabled={
                    !(autoGradedInfo && autoGradedInfo.cardId === currentCard.cardId) &&
                    currentIndex >= queue.length - 1
                  }
                  className="flex-1 h-10 rounded-xl bg-white dark:bg-[#131c2e] border border-slate-200 dark:border-slate-700/80 text-xs font-semibold text-slate-600 dark:text-slate-300 disabled:opacity-30 flex items-center justify-center gap-1"
                >
                  <span>{isEn ? 'Next' : 'Thẻ sau'}</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            ) : autoGradedInfo && autoGradedInfo.cardId === currentCard.cardId ? (
              <div className="w-full space-y-2 shrink-0">
                <div
                  className={`rounded-2xl border p-2.5 sm:px-4 sm:py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 ${
                    autoGradedInfo.rating === 'hard'
                      ? 'bg-rose-50/90 dark:bg-rose-950/45 border-rose-200 dark:border-rose-800/70 text-rose-950 dark:text-rose-200'
                      : 'bg-emerald-50/90 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800/70 text-emerald-950 dark:text-emerald-200'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between sm:justify-start gap-2.5 min-w-0">
                    <div className="flex items-center gap-2 text-xs sm:text-[13px] font-bold">
                      {autoGradedInfo.rating === 'hard' ? (
                        <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
                      ) : (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      )}
                      <span className="tabular-nums">
                        {isEn
                          ? autoGradedInfo.rating === 'hard'
                            ? `Marked Hard · Next review in ${autoGradedInfo.intervalLabel}`
                            : autoGradedInfo.rating === 'easy'
                            ? `Switched to Easy · Next review in ${autoGradedInfo.intervalLabel}`
                            : `Auto-rated Good · Next review in ${autoGradedInfo.intervalLabel}`
                          : `${
                              autoGradedInfo.rating === 'hard'
                                ? 'Đã tính mức Khó'
                                : autoGradedInfo.rating === 'easy'
                                ? 'Đã đổi sang mức Dễ'
                                : 'Đã tự tính mức Tốt'
                            } · Ôn lại sau ${autoGradedInfo.intervalLabel}`}
                      </span>
                    </div>

                    <div className="flex items-center gap-1 text-[11px]">
                      <span className="text-slate-500 dark:text-slate-400 mr-0.5">
                        {isEn ? 'Change:' : 'Đổi mức:'}
                      </span>
                      {(
                        [
                          { id: 'hard' as SrsRating, label: isEn ? 'Hard' : 'Khó' },
                          { id: 'good' as SrsRating, label: isEn ? 'Good' : 'Tốt' },
                          { id: 'easy' as SrsRating, label: isEn ? 'Easy' : 'Dễ' },
                        ] as const
                      ).map((opt) => {
                        const active = autoGradedInfo.rating === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => handleOverrideAutoGrade(opt.id)}
                            className={`px-2 py-1 rounded-lg font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                              active
                                ? opt.id === 'hard'
                                  ? 'bg-rose-600 text-white border-rose-700'
                                  : opt.id === 'easy'
                                  ? 'bg-emerald-700 text-white border-emerald-800'
                                  : 'bg-teal-700 text-white border-teal-800'
                                : 'bg-white/90 dark:bg-[#131c2e] hover:bg-white dark:hover:bg-[#131c2e] text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700/80'
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleAdvanceAutoGraded}
                    className="w-full sm:w-auto min-h-[42px] px-5 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs sm:text-[13px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 shadow-xs"
                  >
                    <span>{isEn ? 'Next card' : 'Thẻ tiếp theo'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ) : (
              <div className="w-full space-y-2 shrink-0">
                  <div className="grid grid-cols-3 gap-2 sm:gap-3">
                    <button
                      type="button"
                      onClick={() => handleRate('hard')}
                      className="min-h-[48px] py-2 px-2 rounded-xl border border-rose-200 dark:border-rose-800/70 bg-rose-50 dark:bg-rose-950/45 hover:bg-rose-100 text-rose-900 dark:text-rose-200 transition-colors cursor-pointer flex flex-col items-center justify-center"
                    >
                      <span className="flex items-center gap-1 text-xs sm:text-[13px] font-bold">
                        <AlertTriangle className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
                        <span>{isEn ? '1. Hard' : '1. Khó'}</span>
                      </span>
                      <span className="text-[10px] sm:text-[11px] font-mono tabular-nums text-rose-700 dark:text-rose-400">
                        {intervals.hard}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleRate('good')}
                      className="min-h-[48px] py-2 px-2 rounded-xl border border-sky-200 dark:border-sky-800/70 bg-sky-50 dark:bg-sky-950/45 hover:bg-sky-100 text-sky-900 dark:text-sky-200 transition-colors cursor-pointer flex flex-col items-center justify-center"
                    >
                      <span className="flex items-center gap-1 text-xs sm:text-[13px] font-bold">
                        <ThumbsUp className="w-3.5 h-3.5 text-sky-600" />
                        <span>{isEn ? '2. Good' : '2. Tốt'}</span>
                      </span>
                      <span className="text-[10px] sm:text-[11px] font-mono tabular-nums text-sky-700 dark:text-sky-300">
                        {intervals.good}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleRate('easy')}
                      className="min-h-[48px] py-2 px-2 rounded-xl border border-emerald-200 dark:border-emerald-800/70 bg-emerald-50 dark:bg-emerald-950/50 hover:bg-emerald-100 text-emerald-900 dark:text-emerald-200 transition-colors cursor-pointer flex flex-col items-center justify-center"
                    >
                      <span className="flex items-center gap-1 text-xs sm:text-[13px] font-bold">
                        <Zap className="w-3.5 h-3.5 text-emerald-600" />
                        <span>{isEn ? '3. Easy' : '3. Dễ'}</span>
                      </span>
                      <span className="text-[10px] sm:text-[11px] font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                        {intervals.easy}
                      </span>
                    </button>
                  </div>

                  {/* Mobile Prev/Next strip when flipped */}
                  <div className="flex sm:hidden items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={handlePrevCard}
                      disabled={currentIndex <= 0}
                      className="flex-1 h-10 rounded-xl bg-white dark:bg-[#131c2e] border border-slate-200 dark:border-slate-700/80 text-xs font-semibold text-slate-600 dark:text-slate-300 disabled:opacity-30 flex items-center justify-center gap-1"
                    >
                      <ChevronLeft className="w-4 h-4" />
                      <span>{isEn ? 'Prev' : 'Thẻ trước'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleNextCard}
                      disabled={currentIndex >= queue.length - 1}
                      className="flex-1 h-10 rounded-xl bg-white dark:bg-[#131c2e] border border-slate-200 dark:border-slate-700/80 text-xs font-semibold text-slate-600 dark:text-slate-300 disabled:opacity-30 flex items-center justify-center gap-1"
                    >
                      <span>{isEn ? 'Next' : 'Thẻ sau'}</span>
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
