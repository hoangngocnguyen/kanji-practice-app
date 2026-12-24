import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Trans, useTranslation } from 'react-i18next';
import {
  CheckCircle2,
  XCircle,
  Volume2,
  ArrowRight,
  RotateCcw,
  FolderPlus,
  Award,
  PenTool,
  Flame,
  Keyboard,
  MousePointerClick,
  CheckSquare,
  Square,
} from 'lucide-react';
import { QuizTileIcon } from './icons/QuizTileIcon';
import { KanjiDetail } from '../types/kanji';
import {
  KanjiCatalogEntry,
  KanjiExampleSentence,
  catalogEntryToKanjiDetail,
  getStaticSentencesForKanji,
  loadKanjiSentencesStatic,
} from '../services/kanjiLevelService';
import { getEnglishMeaningsSync, preloadEnglishMeanings } from '../services/kanjiEnService';
import { useLocale } from '../context/LocaleContext';
import { speakJapanese } from '../utils/speech';
import {
  recordKanjiMistake,
  recordKanjiSuccess,
} from '../services/mistakeBankService';
import { SrsMatchGradeResult, useDecks } from '../context/DeckContext';

export type QuizModeType =
  | 'kanji-to-meaning'
  | 'meaning-to-kanji'
  | 'reading'
  | 'sentence-cloze'
  | 'mixed';

type ConcreteQuizMode = Exclude<QuizModeType, 'mixed'>;
type QuizScopeType = 'displayed' | 'level' | 'selected';

interface QuizQuestion {
  id: string;
  mode: ConcreteQuizMode;
  target: KanjiCatalogEntry;
  promptPrimary: string;
  promptSub?: string;
  sentenceObj?: KanjiExampleSentence;
  options: Array<{
    id: string;
    label: string;
    subLabel?: string;
    kanjiChar: string;
    isCorrect: boolean;
  }>;
  correctOptionId: string;
}

interface KanjiLevelQuizProps {
  levelLabel: string;
  levelPool: KanjiCatalogEntry[];
  displayedPool: KanjiCatalogEntry[];
  selectedPool: KanjiCatalogEntry[];
  onInspectChar: (char: string) => void;
  onExportWrongKanji: (details: KanjiDetail[]) => void;
  onExitQuiz?: () => void;
}

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function formatReadingsPair(entry: KanjiCatalogEntry): string {
  const on = entry.on.slice(0, 2).join('・');
  const kun = entry.kun.slice(0, 2).join('・');
  if (on && kun) return `On: ${on} · Kun: ${kun}`;
  if (on) return `On: ${on}`;
  if (kun) return `Kun: ${kun}`;
  return entry.hv;
}

function maskSentenceWithBlank(sentence: string, targetChar: string): string {
  return sentence.split(targetChar).join('【 ＿ 】');
}

const ALL_CONCRETE_MODES: ConcreteQuizMode[] = [
  'kanji-to-meaning',
  'meaning-to-kanji',
  'reading',
  'sentence-cloze',
];

export const KanjiLevelQuiz: React.FC<KanjiLevelQuizProps> = ({
  levelLabel,
  levelPool,
  displayedPool,
  selectedPool,
  onInspectChar,
  onExportWrongKanji,
  onExitQuiz,
}) => {
  const { t } = useTranslation('tools');
  const { isEn, showHanViet } = useLocale();
  const { gradeKanjiCharSrs } = useDecks();
  const [, setEnLoadedTick] = useState(0);
  const [selectedModes, setSelectedModes] = useState<ConcreteQuizMode[]>([
    'kanji-to-meaning',
  ]);
  const [scope, setScope] = useState<QuizScopeType>(
    selectedPool.length >= 4 ? 'selected' : 'displayed'
  );
  const [questionCount, setQuestionCount] = useState<number>(10);
  const [clozeInputStyle, setClozeInputStyle] = useState<'choice' | 'type'>('choice');
  const [typedKanjiAnswer, setTypedKanjiAnswer] = useState<string>('');

  const [sessionState, setSessionState] = useState<'setup' | 'active' | 'summary'>('setup');
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [currentIdx, setCurrentIdx] = useState<number>(0);
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [answeredCorrect, setAnsweredCorrect] = useState<boolean | null>(null);
  const [questionSrsInfo, setQuestionSrsInfo] = useState<SrsMatchGradeResult | null>(null);
  const [srsSessionCounts, setSrsSessionCounts] = useState<{ good: number; hard: number }>({
    good: 0,
    hard: 0,
  });
  const [score, setScore] = useState<number>(0);
  const [streak, setStreak] = useState<number>(0);
  const [bestStreak, setBestStreak] = useState<number>(0);
  const [wrongEntries, setWrongEntries] = useState<KanjiCatalogEntry[]>([]);

  // Ensure static sentence dictionary is loaded in background (no-op if already loaded on /levels)
  useEffect(() => {
    void loadKanjiSentencesStatic();
    if (isEn) {
      let active = true;
      preloadEnglishMeanings().then(() => {
        if (active) setEnLoadedTick((n) => n + 1);
      });
      return () => {
        active = false;
      };
    }
  }, [isEn]);

  const getEntryMeanings = useCallback(
    (entry: KanjiCatalogEntry): string[] => {
      if (isEn) {
        const en = getEnglishMeaningsSync(entry.c);
        if (en && en.length > 0) return en;
        return [];
      }
      return entry.vi;
    },
    [isEn]
  );

  // Keep scope valid if selectedPool empties
  useEffect(() => {
    if (scope === 'selected' && selectedPool.length === 0) {
      setScope('displayed');
    }
  }, [scope, selectedPool.length]);

  const activeSourcePool = useMemo(() => {
    if (scope === 'selected' && selectedPool.length > 0) return selectedPool;
    if (scope === 'level') return levelPool;
    return displayedPool.length > 0 ? displayedPool : levelPool;
  }, [scope, selectedPool, levelPool, displayedPool]);

  const distractorPool = useMemo(() => {
    return levelPool.length >= 10 ? levelPool : activeSourcePool;
  }, [levelPool, activeSourcePool]);

  const toggleQuizMode = useCallback((mode: ConcreteQuizMode) => {
    setSelectedModes((prev) => {
      if (prev.includes(mode)) {
        // Always keep at least 1 mode selected
        if (prev.length === 1) return prev;
        return prev.filter((m) => m !== mode);
      }
      return [...prev, mode];
    });
  }, []);

  const selectAllModes = useCallback(() => {
    setSelectedModes(ALL_CONCRETE_MODES);
  }, []);

  const isAllModesSelected = selectedModes.length === ALL_CONCRETE_MODES.length;

  const buildQuestions = useCallback(
    (
      pool: KanjiCatalogEntry[],
      desiredModes: ConcreteQuizMode[],
      count: number
    ): QuizQuestion[] => {
      const modesToUse: ConcreteQuizMode[] =
        desiredModes.length > 0 ? desiredModes : ['kanji-to-meaning'];
      const onlyClozeSelected =
        modesToUse.length === 1 && modesToUse[0] === 'sentence-cloze';

      // If only sentence-cloze is selected, prefer items that have static sentences containing the target character
      const candidatePool = onlyClozeSelected
        ? (() => {
            const withSent = pool.filter((e) =>
              getStaticSentencesForKanji(e.c, 2).some((s) => s.jp.includes(e.c))
            );
            return withSent.length > 0 ? withSent : pool;
          })()
        : pool;

      const shuffledTargets = shuffleArray(candidatePool).slice(
        0,
        count === -1 ? candidatePool.length : Math.min(count, candidatePool.length)
      );

      const built: QuizQuestion[] = [];

      for (let i = 0; i < shuffledTargets.length; i++) {
        const target = shuffledTargets[i];
        let mode: ConcreteQuizMode = modesToUse[i % modesToUse.length];

        const staticSentences = getStaticSentencesForKanji(target.c, 2).filter((s) =>
          s.jp.includes(target.c)
        );
        const hasReading = target.on.length > 0 || target.kun.length > 0;

        const isCompatible = (m: ConcreteQuizMode) => {
          if (m === 'sentence-cloze') return staticSentences.length > 0;
          if (m === 'reading') return hasReading;
          return true;
        };

        if (!isCompatible(mode)) {
          const fallbackSelected = modesToUse.find((m) => isCompatible(m));
          mode = fallbackSelected || 'kanji-to-meaning';
        }

        // Select 3 distractors that do not collide visually, by primary answer, or by Hán-Việt
        const targetMeanings = getEntryMeanings(target);
        const targetPrimaryMeaning = (targetMeanings[0] || (showHanViet ? target.hv : formatReadingsPair(target)))
          .trim()
          .toLowerCase();
        const targetReadingStr = formatReadingsPair(target);
        const targetHv = target.hv ? target.hv.trim().toLowerCase() : '';

        const distractors: KanjiCatalogEntry[] = [];
        const seenChars = new Set<string>([target.c]);
        const seenMeanings = new Set<string>(targetPrimaryMeaning ? [targetPrimaryMeaning] : []);
        const seenReadings = new Set<string>(targetReadingStr ? [targetReadingStr] : []);
        const seenHvs = new Set<string>(targetHv ? [targetHv] : []);

        const collectDistractors = (poolSrc: KanjiCatalogEntry[], strict: boolean) => {
          for (const cand of shuffleArray(poolSrc)) {
            if (distractors.length >= 3) break;
            if (seenChars.has(cand.c)) continue;

            const candMeanings = getEntryMeanings(cand);
            const candMeaning = (candMeanings[0] || (showHanViet ? cand.hv : formatReadingsPair(cand)))
              .trim()
              .toLowerCase();
            const candReading = formatReadingsPair(cand);
            const candHv = cand.hv ? cand.hv.trim().toLowerCase() : '';

            if (mode === 'reading' && cand.on.length === 0 && cand.kun.length === 0) {
              continue;
            }
            if (mode === 'kanji-to-meaning' && candMeaning && seenMeanings.has(candMeaning)) {
              continue;
            }
            if (mode === 'reading' && candReading && seenReadings.has(candReading)) {
              continue;
            }

            if (strict) {
              if (candMeaning && seenMeanings.has(candMeaning)) continue;
              if (
                (mode === 'meaning-to-kanji' || mode === 'sentence-cloze') &&
                candHv &&
                seenHvs.has(candHv)
              ) {
                continue;
              }
            }

            seenChars.add(cand.c);
            if (candMeaning) seenMeanings.add(candMeaning);
            if (candReading) seenReadings.add(candReading);
            if (candHv) seenHvs.add(candHv);
            distractors.push(cand);
          }
        };

        collectDistractors(distractorPool, true);
        if (distractors.length < 3) {
          collectDistractors(levelPool, true);
        }
        if (distractors.length < 3) {
          collectDistractors(distractorPool, false);
        }

        const allChoices = shuffleArray([target, ...distractors]);

        if (mode === 'kanji-to-meaning') {
          const correctOptId = `opt-${i}-${target.c}`;
          built.push({
            id: `q-${i}-${target.c}`,
            mode,
            target,
            promptPrimary: target.c,
            promptSub: showHanViet
              ? t('levelQuiz.hvPrefix', { hv: target.hv })
              : formatReadingsPair(target),
            options: allChoices.map((ch) => {
              const mList = getEntryMeanings(ch);
              return {
                id: `opt-${i}-${ch.c}`,
                label: mList.slice(0, 2).join(', ') || (showHanViet ? ch.hv : formatReadingsPair(ch)),
                subLabel: showHanViet && ch.hv ? t('levelQuiz.hvPrefix', { hv: ch.hv }) : formatReadingsPair(ch),
                kanjiChar: ch.c,
                isCorrect: ch.c === target.c,
              };
            }),
            correctOptionId: correctOptId,
          });
        } else if (mode === 'meaning-to-kanji') {
          const correctOptId = `opt-${i}-${target.c}`;
          built.push({
            id: `q-${i}-${target.c}`,
            mode,
            target,
            promptPrimary: targetMeanings.slice(0, 2).join(' · ') || (showHanViet ? target.hv : formatReadingsPair(target)),
            promptSub: showHanViet ? t('levelQuiz.hvAltPrefix', { hv: target.hv }) : formatReadingsPair(target),
            options: allChoices.map((ch) => ({
              id: `opt-${i}-${ch.c}`,
              label: ch.c,
              subLabel: showHanViet ? ch.hv || undefined : getEntryMeanings(ch).slice(0, 1).join('') || undefined,
              kanjiChar: ch.c,
              isCorrect: ch.c === target.c,
            })),
            correctOptionId: correctOptId,
          });
        } else if (mode === 'reading') {
          const correctOptId = `opt-${i}-${target.c}`;
          const targetMeaningLabel = targetMeanings[0] || (showHanViet ? target.hv : formatReadingsPair(target));
          built.push({
            id: `q-${i}-${target.c}`,
            mode,
            target,
            promptPrimary: target.c,
            promptSub: t('levelQuiz.meaningPrefix', { meaning: targetMeaningLabel }),
            options: allChoices.map((ch) => ({
              id: `opt-${i}-${ch.c}`,
              label: formatReadingsPair(ch),
              subLabel: showHanViet && ch.hv
                ? t('levelQuiz.hvPrefix', { hv: ch.hv })
                : getEntryMeanings(ch).slice(0, 1).join('') || undefined,
              kanjiChar: ch.c,
              isCorrect: ch.c === target.c,
            })),
            correctOptionId: correctOptId,
          });
        } else {
          // sentence-cloze (0ms static corpus)
          const sent = staticSentences[0];
          const correctOptId = `opt-${i}-${target.c}`;
          built.push({
            id: `q-${i}-${target.c}`,
            mode: 'sentence-cloze',
            target,
            promptPrimary: maskSentenceWithBlank(sent.jp, target.c),
            promptSub: isEn ? undefined : sent.vi,
            sentenceObj: sent,
            options: allChoices.map((ch) => ({
              id: `opt-${i}-${ch.c}`,
              label: ch.c,
              subLabel: showHanViet ? ch.hv : getEntryMeanings(ch).slice(0, 1).join('') || undefined,
              kanjiChar: ch.c,
              isCorrect: ch.c === target.c,
            })),
            correctOptionId: correctOptId,
          });
        }
      }

      return shuffleArray(built);
    },
    [distractorPool, levelPool, getEntryMeanings, isEn, showHanViet, t]
  );

  const startQuiz = useCallback(
    (customPool?: KanjiCatalogEntry[]) => {
      const pool = customPool && customPool.length > 0 ? customPool : activeSourcePool;
      if (pool.length === 0) return;

      const actualCount =
        questionCount === -1 ? Math.min(pool.length, 200) : Math.min(questionCount, pool.length);

      const generated = buildQuestions(pool, selectedModes, actualCount);
      setQuestions(generated);
      setCurrentIdx(0);
      setSelectedOptionId(null);
      setAnsweredCorrect(null);
      setQuestionSrsInfo(null);
      setSrsSessionCounts({ good: 0, hard: 0 });
      setTypedKanjiAnswer('');
      setScore(0);
      setStreak(0);
      setBestStreak(0);
      setWrongEntries([]);
      setSessionState('active');
    },
    [activeSourcePool, questionCount, selectedModes, buildQuestions]
  );

  const currentQuestion = questions[currentIdx] || null;
  const isAnswered = selectedOptionId !== null || answeredCorrect !== null;

  const handleSelectOption = useCallback(
    (optionId: string) => {
      if (!currentQuestion || isAnswered) return;
      const opt = currentQuestion.options.find((o) => o.id === optionId);
      if (!opt) return;

      setSelectedOptionId(optionId);
      const isRight = opt.isCorrect;
      setAnsweredCorrect(isRight);

      const srsRes = gradeKanjiCharSrs(
        currentQuestion.target.c,
        isRight ? 'good' : 'hard',
        { skipMistakeBank: true }
      );
      setQuestionSrsInfo(srsRes);
      if (srsRes.updatedCount > 0) {
        setSrsSessionCounts((prev) => ({
          good: prev.good + (isRight ? 1 : 0),
          hard: prev.hard + (isRight ? 0 : 1),
        }));
      }

      if (isRight) {
        recordKanjiSuccess(currentQuestion.target.c);
        setScore((s) => s + 1);
        setStreak((st) => {
          const next = st + 1;
          setBestStreak((b) => Math.max(b, next));
          return next;
        });
      } else {
        recordKanjiMistake(currentQuestion.target.c, 'quiz');
        setStreak(0);
        setWrongEntries((prev) =>
          prev.some((x) => x.c === currentQuestion.target.c)
            ? prev
            : [...prev, currentQuestion.target]
        );
      }
    },
    [currentQuestion, isAnswered, gradeKanjiCharSrs]
  );

  const handleSubmitTypedCloze = useCallback(
    (e?: React.FormEvent) => {
      e?.preventDefault();
      if (!currentQuestion || isAnswered) return;
      const cleaned = typedKanjiAnswer.trim();
      if (!cleaned) return;

      const isRight =
        cleaned === currentQuestion.target.c ||
        cleaned.includes(currentQuestion.target.c);
      setAnsweredCorrect(isRight);

      const srsRes = gradeKanjiCharSrs(
        currentQuestion.target.c,
        isRight ? 'good' : 'hard',
        { skipMistakeBank: true }
      );
      setQuestionSrsInfo(srsRes);
      if (srsRes.updatedCount > 0) {
        setSrsSessionCounts((prev) => ({
          good: prev.good + (isRight ? 1 : 0),
          hard: prev.hard + (isRight ? 0 : 1),
        }));
      }

      if (isRight) {
        recordKanjiSuccess(currentQuestion.target.c);
        setSelectedOptionId(currentQuestion.correctOptionId);
        setScore((s) => s + 1);
        setStreak((st) => {
          const next = st + 1;
          setBestStreak((b) => Math.max(b, next));
          return next;
        });
      } else {
        recordKanjiMistake(currentQuestion.target.c, 'quiz');
        setSelectedOptionId('typed-wrong');
        setStreak(0);
        setWrongEntries((prev) =>
          prev.some((x) => x.c === currentQuestion.target.c)
            ? prev
            : [...prev, currentQuestion.target]
        );
      }
    },
    [currentQuestion, isAnswered, typedKanjiAnswer, gradeKanjiCharSrs]
  );

  const handleNextQuestion = useCallback(() => {
    if (currentIdx + 1 >= questions.length) {
      setSessionState('summary');
    } else {
      setCurrentIdx((idx) => idx + 1);
      setSelectedOptionId(null);
      setAnsweredCorrect(null);
      setQuestionSrsInfo(null);
      setTypedKanjiAnswer('');
    }
  }, [currentIdx, questions.length]);

  // Keyboard shortcuts: 1-4 to pick options, Enter to advance
  useEffect(() => {
    if (sessionState !== 'active' || !currentQuestion) return;

    const handleKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') {
        if (e.key === 'Enter' && isAnswered) {
          e.preventDefault();
          handleNextQuestion();
        }
        return;
      }

      if (!isAnswered) {
        if (['1', '2', '3', '4'].includes(e.key)) {
          const optIdx = Number(e.key) - 1;
          const opt = currentQuestion.options[optIdx];
          if (opt) {
            e.preventDefault();
            handleSelectOption(opt.id);
          }
        }
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handleNextQuestion();
      }
    };

    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [sessionState, currentQuestion, isAnswered, handleSelectOption, handleNextQuestion]);

  const modeCards: Array<{
    key: ConcreteQuizMode;
    title: string;
    desc: string;
  }> = [
    {
      key: 'kanji-to-meaning',
      title: t('levelQuiz.modes.kanjiToMeaning.title'),
      desc: t('levelQuiz.modes.kanjiToMeaning.desc'),
    },
    {
      key: 'meaning-to-kanji',
      title: t('levelQuiz.modes.meaningToKanji.title'),
      desc: t('levelQuiz.modes.meaningToKanji.desc'),
    },
    {
      key: 'reading',
      title: t('levelQuiz.modes.reading.title'),
      desc: t('levelQuiz.modes.reading.desc'),
    },
    {
      key: 'sentence-cloze',
      title: t('levelQuiz.modes.sentenceCloze.title'),
      desc: t('levelQuiz.modes.sentenceCloze.desc'),
    },
  ];

  // 1. SETUP VIEW
  if (sessionState === 'setup') {
    return (
      <div className="bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200/90 dark:border-slate-700/80 shadow-xs p-5 sm:p-7 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
          <div>
            <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
              {t('levelQuiz.setupTitle', { level: levelLabel })}
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-0.5">
              {t('levelQuiz.setupSubtitle')}
            </p>
          </div>
          {onExitQuiz && (
            <button
              type="button"
              onClick={onExitQuiz}
              className="px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl cursor-pointer self-start sm:self-auto"
            >
              {t('levelQuiz.backToList')}
            </button>
          )}
        </div>

        {/* Mode selection (1, multiple, or all) */}
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {t('levelQuiz.step1Title')}{' '}
              <span className="normal-case font-semibold text-teal-700 dark:text-teal-400">
                {t('levelQuiz.selectedModesCount', { selected: selectedModes.length, total: ALL_CONCRETE_MODES.length })}
              </span>
            </div>
            <button
              type="button"
              onClick={() =>
                isAllModesSelected
                  ? setSelectedModes(['kanji-to-meaning'])
                  : selectAllModes()
              }
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${
                isAllModesSelected
                  ? 'bg-teal-700 text-white border-teal-800'
                  : 'bg-slate-50 dark:bg-slate-900 hover:bg-teal-50 dark:hover:bg-teal-950/60 text-teal-800 dark:text-teal-300 border-slate-200 dark:border-slate-700/80 hover:border-teal-300 dark:hover:border-teal-700'
              }`}
            >
              {isAllModesSelected ? t('levelQuiz.all4Selected') : t('levelQuiz.selectAllModes')}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {modeCards.map((mc) => {
              const active = selectedModes.includes(mc.key);
              return (
                <button
                  key={mc.key}
                  type="button"
                  onClick={() => toggleQuizMode(mc.key)}
                  aria-pressed={active}
                  className={`p-4 rounded-xl border text-left transition-all cursor-pointer flex items-start justify-between gap-3 ${
                    active
                      ? 'bg-teal-50/80 dark:bg-teal-950/60 border-teal-600 ring-1 ring-teal-500/30'
                      : 'bg-white dark:bg-[#131c2e] border-slate-200 dark:border-slate-700/80 hover:border-slate-300 dark:hover:border-slate-600 hover:bg-slate-50/70 dark:hover:bg-slate-800/70'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="font-bold text-sm text-slate-900 dark:text-slate-100">{mc.title}</div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">{mc.desc}</p>
                  </div>
                  <span
                    className={`shrink-0 mt-0.5 ${
                      active ? 'text-teal-700 dark:text-teal-400' : 'text-slate-300 dark:text-slate-600'
                    }`}
                  >
                    {active ? (
                      <CheckSquare className="w-4 h-4" />
                    ) : (
                      <Square className="w-4 h-4" />
                    )}
                  </span>
                </button>
              );
            })}

            {/* Select All / Mixed shortcut card */}
            <button
              type="button"
              onClick={selectAllModes}
              aria-pressed={isAllModesSelected}
              className={`p-4 rounded-xl border text-left transition-all cursor-pointer flex items-start justify-between gap-3 ${
                isAllModesSelected
                  ? 'bg-teal-50/80 dark:bg-teal-950/60 border-teal-600 ring-1 ring-teal-500/30'
                  : 'bg-white dark:bg-[#131c2e] border-slate-200 dark:border-slate-700/80 hover:border-slate-300 dark:hover:border-slate-600 hover:bg-slate-50/70 dark:hover:bg-slate-800/70'
              }`}
            >
              <div className="min-w-0">
                <div className="font-bold text-sm text-slate-900 dark:text-slate-100">{t('levelQuiz.all4CardTitle')}</div>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                  {t('levelQuiz.all4CardDesc')}
                </p>
              </div>
              <span
                className={`shrink-0 mt-0.5 ${
                  isAllModesSelected ? 'text-teal-700 dark:text-teal-400' : 'text-slate-300 dark:text-slate-600'
                }`}
              >
                {isAllModesSelected ? (
                  <CheckSquare className="w-4 h-4" />
                ) : (
                  <Square className="w-4 h-4" />
                )}
              </span>
            </button>
          </div>
        </div>

        {/* Scope & Count row */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
          <div className="space-y-2">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {t('levelQuiz.step2Title')}
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setScope('displayed')}
                className={`px-3 py-2 rounded-xl text-xs font-semibold border cursor-pointer tabular-nums ${
                  scope === 'displayed'
                    ? 'bg-teal-700 text-white border-teal-800'
                    : 'bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700/80 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {t('levelQuiz.scopeDisplayed', { count: displayedPool.length })}
              </button>
              <button
                type="button"
                onClick={() => setScope('level')}
                className={`px-3 py-2 rounded-xl text-xs font-semibold border cursor-pointer tabular-nums ${
                  scope === 'level'
                    ? 'bg-teal-700 text-white border-teal-800'
                    : 'bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700/80 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {t('levelQuiz.scopeLevel', { level: levelLabel, count: levelPool.length })}
              </button>
              {selectedPool.length > 0 && (
                <button
                  type="button"
                  onClick={() => setScope('selected')}
                  className={`px-3 py-2 rounded-xl text-xs font-semibold border cursor-pointer tabular-nums ${
                    scope === 'selected'
                      ? 'bg-teal-700 text-white border-teal-800'
                      : 'bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 border-amber-200 dark:border-amber-800/70 hover:bg-amber-100'
                  }`}
                >
                  {t('levelQuiz.scopeSelected', { count: selectedPool.length })}
                </button>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {t('levelQuiz.step3Title')}
            </div>
            <div className="flex flex-wrap gap-2">
              {[
                { val: 10, label: t('levelQuiz.countLabel', { count: 10 }) },
                { val: 20, label: t('levelQuiz.countLabel', { count: 20 }) },
                { val: 30, label: t('levelQuiz.countLabel', { count: 30 }) },
                { val: -1, label: t('levelQuiz.countAllLabel', { count: Math.min(activeSourcePool.length, 200) }) },
              ].map((opt) => (
                <button
                  key={opt.val}
                  type="button"
                  onClick={() => setQuestionCount(opt.val)}
                  className={`px-3 py-2 rounded-xl text-xs font-semibold border cursor-pointer tabular-nums ${
                    questionCount === opt.val
                      ? 'bg-teal-700 text-white border-teal-800'
                      : 'bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700/80 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Start Button */}
        <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
          <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            <Trans
              ns="tools"
              i18nKey="levelQuiz.availableCount"
              values={{ count: activeSourcePool.length }}
              components={{
                bold: <strong className="text-slate-800 dark:text-slate-100" />,
              }}
            />
          </div>
          <button
            type="button"
            disabled={activeSourcePool.length === 0}
            onClick={() => startQuiz()}
            className="px-6 py-2.5 min-h-[42px] bg-teal-700 hover:bg-teal-800 disabled:bg-slate-200 dark:disabled:bg-slate-800 disabled:text-slate-400 dark:disabled:text-slate-500 text-white font-bold text-xs sm:text-[13px] rounded-xl shadow-xs cursor-pointer flex items-center gap-2 transition-all active:scale-95"
          >
            <QuizTileIcon className="w-[18px] h-[18px]" />
            <span>{t('levelQuiz.startBtn')}</span>
          </button>
        </div>
      </div>
    );
  }

  // 2. SUMMARY VIEW
  if (sessionState === 'summary') {
    const accuracy = questions.length > 0 ? Math.round((score / questions.length) * 100) : 0;
    const wrongDetails = wrongEntries.map(catalogEntryToKanjiDetail);

    return (
      <div className="bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200/90 dark:border-slate-700/80 shadow-xs p-5 sm:p-8 max-w-3xl mx-auto space-y-6">
        <div className="text-center space-y-2">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800/70 flex items-center justify-center text-teal-700 dark:text-teal-400">
            <Award className="w-7 h-7" />
          </div>
          <h3 className="text-xl font-bold text-slate-900 dark:text-slate-100">{t('levelQuiz.summaryTitle')}</h3>
          <p className="text-sm text-slate-600 dark:text-slate-300 tabular-nums">
            <Trans
              ns="tools"
              i18nKey="levelQuiz.summaryResult"
              values={{ score, total: questions.length, accuracy, streak: bestStreak }}
              components={{
                teal: <strong className="text-teal-700 dark:text-teal-400" />,
                bold: <strong />,
              }}
            />
          </p>
          {srsSessionCounts.good + srsSessionCounts.hard > 0 && (
            <p className="text-xs font-semibold text-teal-800 dark:text-teal-300 tabular-nums">
              {t('levelQuiz.summarySrs', { good: srsSessionCounts.good, hard: srsSessionCounts.hard })}
            </p>
          )}
        </div>

        {/* Summary Stats */}
        <div className="grid grid-cols-3 gap-3 text-center">
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700/80">
            <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">{t('levelQuiz.statAccuracy')}</div>
            <div className="text-2xl font-black text-teal-700 dark:text-teal-400 tabular-nums mt-0.5">{accuracy}%</div>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700/80">
            <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">{t('levelQuiz.statCorrect')}</div>
            <div className="text-2xl font-black text-emerald-700 dark:text-emerald-400 tabular-nums mt-0.5">{score}</div>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700/80">
            <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">{t('levelQuiz.statWrong')}</div>
            <div className="text-2xl font-black text-rose-600 dark:text-rose-400 tabular-nums mt-0.5">{wrongEntries.length}</div>
          </div>
        </div>

        {/* Wrong characters list */}
        {wrongEntries.length > 0 ? (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                {t('levelQuiz.wrongListTitle', { count: wrongEntries.length })}
              </h4>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => startQuiz(wrongEntries)}
                  className="px-3 py-1.5 text-xs font-bold text-teal-800 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/50 border border-teal-200 dark:border-teal-800/70 rounded-xl cursor-pointer flex items-center gap-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{t('levelQuiz.retryWrongBtn')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onExportWrongKanji(wrongDetails)}
                  className="px-3 py-1.5 text-xs font-bold text-white bg-teal-700 hover:bg-teal-800 rounded-xl cursor-pointer flex items-center gap-1.5"
                >
                  <FolderPlus className="w-3.5 h-3.5" />
                  <span>{t('levelQuiz.exportWrongBtn')}</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {wrongEntries.map((entry) => {
                const meanings = getEntryMeanings(entry);
                return (
                  <div
                    key={entry.c}
                    className="p-3 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-900 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <button
                        type="button"
                        onClick={() => onInspectChar(entry.c)}
                        className="w-11 h-11 rounded-xl bg-white dark:bg-[#131c2e] border border-slate-200 dark:border-slate-700/80 hover:border-teal-500 font-kanji text-2xl font-bold text-slate-900 dark:text-slate-100 flex items-center justify-center shrink-0 cursor-pointer"
                        title={t('levelQuiz.inspectWrongTitle')}
                      >
                        {entry.c}
                      </button>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                          {showHanViet ? `${entry.hv} · ` : null}
                          <span className="text-slate-600 dark:text-slate-300 font-normal">
                            {meanings.join(', ') || formatReadingsPair(entry)}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono truncate mt-0.5">
                          {formatReadingsPair(entry)}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onInspectChar(entry.c)}
                      className="p-2 text-slate-400 hover:text-teal-700 dark:hover:text-teal-300 hover:bg-white dark:hover:bg-[#131c2e] rounded-lg cursor-pointer shrink-0"
                      title={t('levelQuiz.practiceWrongTitle')}
                    >
                      <PenTool className="w-4 h-4" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800/70 text-center text-sm font-semibold text-emerald-800 dark:text-emerald-300">
            {t('levelQuiz.perfectMessage')}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
          <button
            type="button"
            onClick={() => setSessionState('setup')}
            className="px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl cursor-pointer"
          >
            {t('levelQuiz.changeModeBtn')}
          </button>
          <button
            type="button"
            onClick={() => startQuiz()}
            className="px-5 py-2 text-xs font-bold text-white bg-teal-700 hover:bg-teal-800 rounded-xl cursor-pointer flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{t('levelQuiz.newQuizBtn')}</span>
          </button>
        </div>
      </div>
    );
  }

  // 4. ACTIVE QUIZ QUESTION VIEW
  if (!currentQuestion) return null;

  const progressPct = Math.round(((currentIdx + (isAnswered ? 1 : 0)) / questions.length) * 100);
  const isCloze = currentQuestion.mode === 'sentence-cloze';
  const isKanjiOptions =
    currentQuestion.mode === 'meaning-to-kanji' || isCloze;

  return (
    <div className="bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200/90 dark:border-slate-700/80 shadow-xs p-4 sm:p-7 max-w-3xl mx-auto space-y-5">
      {/* Progress & Top Controls */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 font-semibold text-slate-600 dark:text-slate-300 tabular-nums">
            <span>
              <Trans
                ns="tools"
                i18nKey="levelQuiz.questionCounter"
                values={{ current: currentIdx + 1, total: questions.length }}
                components={{
                  bold: <strong className="text-slate-900 dark:text-slate-100" />,
                }}
              />
            </span>
            <span>·</span>
            <span className="text-teal-700 dark:text-teal-400 font-bold">{t('levelQuiz.scoreLabel', { score })}</span>
            {streak >= 2 && (
              <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-300 font-bold">
                <span>·</span>
                <Flame className="w-3.5 h-3.5" />
                <span>{streak}</span>
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {isCloze && (
              <div className="inline-flex p-0.5 bg-slate-100 dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700/80 text-[11px] font-semibold">
                <button
                  type="button"
                  onClick={() => setClozeInputStyle('choice')}
                  className={`px-2 py-1 rounded-md flex items-center gap-1 cursor-pointer ${
                    clozeInputStyle === 'choice' ? 'bg-white dark:bg-[#131c2e] text-teal-800 dark:text-teal-300 shadow-2xs' : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <MousePointerClick className="w-3 h-3" />
                  <span>{t('levelQuiz.clozeChoiceBtn')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setClozeInputStyle('type')}
                  className={`px-2 py-1 rounded-md flex items-center gap-1 cursor-pointer ${
                    clozeInputStyle === 'type' ? 'bg-white dark:bg-[#131c2e] text-teal-800 dark:text-teal-300 shadow-2xs' : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <Keyboard className="w-3 h-3" />
                  <span>{t('levelQuiz.clozeTypeBtn')}</span>
                </button>
              </div>
            )}
            <button
              type="button"
              onClick={() => setSessionState('setup')}
              className="text-xs font-semibold text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-100 px-2.5 py-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              {t('levelQuiz.exitQuizBtn')}
            </button>
          </div>
        </div>

        <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
          <div
            className="h-full bg-teal-700 transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {/* Question Prompt Card */}
      <div className="py-5 px-4 sm:px-6 rounded-2xl bg-slate-50/80 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700/80 text-center space-y-2.5">
        <div className="text-[11px] font-bold uppercase tracking-wider text-teal-800 dark:text-teal-300">
          {currentQuestion.mode === 'kanji-to-meaning' && t('levelQuiz.promptKanjiToMeaning')}
          {currentQuestion.mode === 'meaning-to-kanji' && t('levelQuiz.promptMeaningToKanji')}
          {currentQuestion.mode === 'reading' && t('levelQuiz.promptReading')}
          {currentQuestion.mode === 'sentence-cloze' && t('levelQuiz.promptCloze')}
        </div>

        {currentQuestion.mode === 'kanji-to-meaning' || currentQuestion.mode === 'reading' ? (
          <div className="space-y-1.5">
            <div className="flex items-center justify-center gap-3">
              <span className="font-kanji font-black text-6xl sm:text-7xl text-slate-900 dark:text-slate-100 leading-none select-none">
                {currentQuestion.promptPrimary}
              </span>
              {(currentQuestion.mode === 'kanji-to-meaning' || isAnswered) && (
                <button
                  type="button"
                  onClick={() => speakJapanese(currentQuestion.target.c)}
                  className="p-2.5 rounded-xl bg-white dark:bg-[#131c2e] border border-slate-200 dark:border-slate-700/80 text-slate-500 dark:text-slate-400 hover:text-teal-700 dark:hover:text-teal-300 hover:border-teal-300 dark:hover:border-teal-700 cursor-pointer"
                  title={t('levelQuiz.listenJpTitle')}
                >
                  <Volume2 className="w-4 h-4" />
                </button>
              )}
            </div>
            {isAnswered && (
              <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">{currentQuestion.promptSub}</p>
            )}
          </div>
        ) : currentQuestion.mode === 'meaning-to-kanji' ? (
          <div className="space-y-1.5">
            <div className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 leading-snug">
              {currentQuestion.promptPrimary}
            </div>
            <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              {currentQuestion.promptSub}
            </p>
            {isAnswered && (
              <button
                type="button"
                onClick={() => speakJapanese(currentQuestion.target.c)}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-white dark:bg-[#131c2e] border border-slate-200 dark:border-slate-700/80 text-xs font-semibold text-teal-700 dark:text-teal-400 hover:bg-teal-50 dark:hover:bg-teal-950/60 cursor-pointer"
              >
                <Volume2 className="w-3.5 h-3.5" />
                <span>{t('levelQuiz.listenCharBtn', { char: currentQuestion.target.c })}</span>
              </button>
            )}
          </div>
        ) : (
          // sentence-cloze prompt
          <div className="space-y-2">
            <div className="font-kanji text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 leading-relaxed break-words">
              {isAnswered && currentQuestion.sentenceObj
                ? currentQuestion.sentenceObj.jp
                    .split(currentQuestion.target.c)
                    .map((seg, i, arr) => (
                      <React.Fragment key={i}>
                        {seg}
                        {i < arr.length - 1 && (
                          <span className="px-1.5 py-0.5 mx-0.5 rounded-lg bg-teal-700 text-white font-black">
                            {currentQuestion.target.c}
                          </span>
                        )}
                      </React.Fragment>
                    ))
                : currentQuestion.promptPrimary}
            </div>
            {currentQuestion.promptSub && (
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                {t('levelQuiz.sentenceMeaningPrefix')} <strong className="text-slate-800 dark:text-slate-100 font-medium">{currentQuestion.promptSub}</strong>
              </p>
            )}
            {isAnswered && currentQuestion.sentenceObj && (
              <button
                type="button"
                onClick={() => speakJapanese(currentQuestion.sentenceObj!.jp)}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-white dark:bg-[#131c2e] border border-slate-200 dark:border-slate-700/80 text-xs font-semibold text-teal-700 dark:text-teal-400 hover:bg-teal-50 dark:hover:bg-teal-950/60 cursor-pointer"
              >
                <Volume2 className="w-3.5 h-3.5" />
                <span>{t('levelQuiz.listenSentenceBtn')}</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* Answer Interaction Area */}
      {isCloze && clozeInputStyle === 'type' ? (
        <form onSubmit={handleSubmitTypedCloze} className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            value={typedKanjiAnswer}
            disabled={isAnswered}
            onChange={(e) => setTypedKanjiAnswer(e.target.value)}
            placeholder={t('levelQuiz.typeClozePlaceholder')}
            autoFocus
            className="flex-1 px-4 py-3 text-base font-kanji text-center bg-slate-50 dark:bg-slate-900 focus:bg-white dark:focus:bg-slate-900 rounded-xl border border-slate-300 dark:border-slate-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-700"
          />
          <button
            type="submit"
            disabled={isAnswered || !typedKanjiAnswer.trim()}
            className="px-5 py-3 text-xs sm:text-[13px] font-bold text-white bg-teal-700 hover:bg-teal-800 disabled:bg-slate-200 dark:disabled:bg-slate-800 disabled:text-slate-400 dark:disabled:text-slate-500 rounded-xl cursor-pointer"
          >
            {t('levelQuiz.checkBtn')}
          </button>
        </form>
      ) : (
        <div
          className={`grid gap-3 ${
            isKanjiOptions ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-1 sm:grid-cols-2'
          }`}
        >
          {currentQuestion.options.map((opt, idx) => {
            const isSelected = selectedOptionId === opt.id;
            let cardClass =
              'bg-white dark:bg-[#131c2e] border-slate-200 dark:border-slate-700/80 hover:border-teal-500 hover:bg-teal-50/40 dark:hover:bg-teal-950/60 text-slate-800 dark:text-slate-100';

            if (isAnswered) {
              if (opt.isCorrect) {
                cardClass =
                  'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-500 text-emerald-950 dark:text-emerald-100 ring-1 ring-emerald-400';
              } else if (isSelected && !opt.isCorrect) {
                cardClass = 'bg-rose-50 dark:bg-rose-950/45 border-rose-500 text-rose-950 dark:text-rose-100 ring-1 ring-rose-400';
              } else {
                cardClass = 'bg-slate-50/70 dark:bg-slate-900 border-slate-200/70 dark:border-slate-700/80 text-slate-400 opacity-75';
              }
            }

            return (
              <button
                key={opt.id}
                type="button"
                disabled={isAnswered}
                onClick={() => handleSelectOption(opt.id)}
                className={`relative p-3.5 sm:p-4 rounded-xl border-2 text-left transition-all cursor-pointer disabled:cursor-default flex ${
                  isKanjiOptions
                    ? 'flex-col items-center justify-center text-center min-h-[104px]'
                    : 'items-center justify-between gap-3 min-h-[60px]'
                } ${cardClass}`}
              >
                <span className="absolute top-2 left-2.5 text-[10px] font-mono font-bold text-slate-400">
                  {idx + 1}
                </span>

                {isKanjiOptions ? (
                  <>
                    <span className="font-kanji font-black text-4xl leading-none">
                      {opt.label}
                    </span>
                    {isAnswered && opt.subLabel && (
                      <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 mt-1.5">
                        {opt.subLabel}
                      </span>
                    )}
                  </>
                ) : (
                  <div className="pl-5 space-y-0.5 text-left">
                    <div className="font-semibold text-sm leading-snug">{opt.label}</div>
                    {isAnswered && opt.subLabel && (
                      <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">{opt.subLabel}</div>
                    )}
                  </div>
                )}

                {isAnswered && opt.isCorrect && (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 absolute top-2 right-2" />
                )}
                {isAnswered && isSelected && !opt.isCorrect && (
                  <XCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 absolute top-2 right-2" />
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* Dual-coded Answer Feedback + Next CTA */}
      {isAnswered && (
        <div
          className={`p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-in fade-in duration-150 ${
            answeredCorrect
              ? 'bg-emerald-50/80 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800/70 text-emerald-950 dark:text-emerald-100'
              : 'bg-rose-50/80 dark:bg-rose-950/45 border-rose-200 dark:border-rose-800/70 text-rose-950 dark:text-rose-100'
          }`}
        >
          <div className="space-y-0.5 min-w-0">
            <div className="flex items-center gap-1.5 text-sm font-bold">
              {answeredCorrect ? (
                <>
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{t('levelQuiz.correctBadge')}</span>
                </>
              ) : (
                <>
                  <XCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
                  <span>
                    {t('levelQuiz.wrongPrefix')}{' '}
                    <span className="font-kanji text-base underline">{currentQuestion.target.c}</span>
                  </span>
                </>
              )}
            </div>
            <p className="text-xs opacity-90">
              <strong>{currentQuestion.target.c}</strong>
              {showHanViet ? ` (${currentQuestion.target.hv})` : ''} ·{' '}
              {formatReadingsPair(currentQuestion.target)} · {t('levelQuiz.meaningJoinLabel')}{' '}
              {getEntryMeanings(currentQuestion.target).join(', ')}
            </p>
            {questionSrsInfo && questionSrsInfo.updatedCount > 0 && (
              <p
                className={`text-[11px] font-bold tabular-nums pt-0.5 ${
                  questionSrsInfo.rating === 'hard' ? 'text-rose-800 dark:text-rose-300' : 'text-emerald-800 dark:text-emerald-300'
                }`}
              >
                {questionSrsInfo.rating === 'hard'
                  ? t('levelQuiz.srsHard')
                  : t('levelQuiz.srsGood')}{' '}
                · {t('levelQuiz.srsInterval', { label: questionSrsInfo.nextIntervalLabel })}
              </p>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onInspectChar(currentQuestion.target.c)}
              className="px-3 py-2 text-xs font-semibold bg-white dark:bg-[#131c2e] hover:bg-slate-50 dark:hover:bg-slate-800/70 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700/80 rounded-xl cursor-pointer flex items-center gap-1"
            >
              <PenTool className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
              <span>{t('levelQuiz.viewStrokesBtn')}</span>
            </button>
            <button
              type="button"
              onClick={handleNextQuestion}
              className="px-4 py-2 text-xs font-bold bg-teal-700 hover:bg-teal-800 text-white rounded-xl cursor-pointer flex items-center gap-1.5"
            >
              <span>{currentIdx + 1 >= questions.length ? t('levelQuiz.viewSummaryBtn') : t('levelQuiz.nextQuestionBtn')}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
