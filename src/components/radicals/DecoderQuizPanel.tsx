import React, { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  PenTool,
  Puzzle,
  RefreshCw,
  RotateCcw,
} from 'lucide-react';
import {
  DecoderQuizMode,
  DecoderQuizQuestion,
} from '../../types/kanjiDecoder';
import { JlptLevel, KanjiCatalogEntry } from '../../services/kanjiLevelService';
import { generateDecoderQuizQuestions } from '../../services/kanjiFamilyService';
import {
  recordKanjiMistake,
  recordKanjiSuccess,
} from '../../services/mistakeBankService';
import { useLocale } from '../../context/LocaleContext';

interface DecoderQuizPanelProps {
  catalog: KanjiCatalogEntry[];
  onInspectKanji?: (kanji: string) => void;
}

const QUIZ_MODES: Array<{
  id: DecoderQuizMode;
  labelKey: string;
}> = [
  { id: 'hv_to_on', labelKey: 'decoder.quizModeHvToOn' },
  { id: 'build_radical', labelKey: 'decoder.quizModeBuild' },
  { id: 'on_vs_kun', labelKey: 'decoder.quizModeOnVsKun' },
];

export const DecoderQuizPanel: React.FC<DecoderQuizPanelProps> = ({
  catalog,
  onInspectKanji,
}) => {
  const { t } = useTranslation('tools');
  const { isEn, showHanViet } = useLocale();
  const [mode, setMode] = useState<DecoderQuizMode>('hv_to_on');
  const [jlptFilter, setJlptFilter] = useState<JlptLevel | 'ALL'>('ALL');
  const [questions, setQuestions] = useState<DecoderQuizQuestion[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [wrongKanji, setWrongKanji] = useState<string[]>([]);
  const [isFinished, setIsFinished] = useState(false);

  const startNewRound = useCallback(
    (nextMode: DecoderQuizMode, nextJlpt: JlptLevel | 'ALL') => {
      const qs = generateDecoderQuizQuestions(nextMode, nextJlpt, catalog, 8);
      setQuestions(qs);
      setCurrentIdx(0);
      setSelectedOptionId(null);
      setScore(0);
      setWrongKanji([]);
      setIsFinished(false);
    },
    [catalog]
  );

  useEffect(() => {
    startNewRound(mode, jlptFilter);
  }, [mode, jlptFilter, startNewRound]);

  const currentQuestion = questions[currentIdx] || null;
  const isAnswered = selectedOptionId !== null;
  const isCorrect =
    isAnswered && currentQuestion && selectedOptionId === currentQuestion.correctOptionId;

  const handleSelectOption = (optionId: string) => {
    if (!currentQuestion || isAnswered) return;
    setSelectedOptionId(optionId);
    if (optionId === currentQuestion.correctOptionId) {
      setScore((prev) => prev + 1);
      recordKanjiSuccess(currentQuestion.targetKanji);
    } else {
      setWrongKanji((prev) =>
        prev.includes(currentQuestion.targetKanji)
          ? prev
          : [...prev, currentQuestion.targetKanji]
      );
      recordKanjiMistake(currentQuestion.targetKanji, 'quiz');
    }
  };

  const handleNext = () => {
    if (currentIdx + 1 >= questions.length) {
      setIsFinished(true);
    } else {
      setCurrentIdx((prev) => prev + 1);
      setSelectedOptionId(null);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      {/* Compact Controls Toolbar */}
      <div className="bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200 dark:border-slate-700/80 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="flex items-center gap-0.5 p-0.5 bg-slate-100 dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700/80 w-fit">
          {QUIZ_MODES.map((m) => {
            const active = mode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setMode(m.id)}
                className={`px-3 py-1.5 rounded-md text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                  active
                    ? 'bg-teal-700 text-white shadow-2xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {t(m.labelKey as any)}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center gap-1">
            {(['ALL', 'N5', 'N4', 'N3', 'N2'] as const).map((lv) => (
              <button
                key={lv}
                type="button"
                onClick={() => setJlptFilter(lv)}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                  jlptFilter === lv
                    ? 'bg-teal-700 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-teal-50 dark:hover:bg-teal-950/60 hover:text-teal-800 dark:hover:text-teal-300'
                }`}
              >
                {lv === 'ALL' ? t('decoder.quizAllLevels') : lv}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => startNewRound(mode, jlptFilter)}
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-teal-50 dark:hover:bg-teal-950/60 text-slate-700 dark:text-slate-200 hover:text-teal-800 dark:hover:text-teal-300 border border-slate-200 dark:border-slate-700/80 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>{t('decoder.quizRefresh')}</span>
          </button>
        </div>
      </div>

      {isEn && (
        <div className="rounded-xl bg-amber-50/80 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 px-3.5 py-2.5 text-xs text-amber-900 dark:text-amber-200">
          {t('decoder.quizEnNotice')}
        </div>
      )}

      {/* Main Quiz Card */}
      {isFinished ? (
        <div className="bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200 dark:border-slate-700/80 p-8 text-center space-y-5">
          <div className="w-12 h-12 rounded-2xl bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800/70 text-teal-700 dark:text-teal-400 flex items-center justify-center mx-auto">
            <Puzzle className="w-6 h-6" />
          </div>

          <div>
            <h3 className="text-2xl font-black text-slate-900 dark:text-slate-100 tabular-nums">
              {t('decoder.quizScoreSummary', { score, total: questions.length })}
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
              {score === questions.length
                ? t('decoder.quizPerfect')
                : t('decoder.quizMistakesSaved')}
            </p>
          </div>

          {wrongKanji.length > 0 && (
            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 text-left space-y-2">
              <p className="text-xs font-bold text-slate-600 dark:text-slate-300">
                {t('decoder.quizReviewTitle', { count: wrongKanji.length })}
              </p>
              <div className="flex flex-wrap gap-2">
                {wrongKanji.map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => onInspectKanji?.(k)}
                    className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 hover:bg-teal-50 dark:hover:bg-teal-950/60 border border-slate-200 dark:border-slate-700/80 hover:border-teal-300 dark:hover:border-teal-700 font-kanji text-xl font-black text-slate-900 dark:text-slate-100 cursor-pointer"
                  >
                    {k}
                  </button>
                ))}
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={() => startNewRound(mode, jlptFilter)}
            className="min-h-[42px] px-5 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-bold inline-flex items-center gap-2 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>{t('decoder.quizRetry')}</span>
          </button>
        </div>
      ) : currentQuestion ? (
        <div className="bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200 dark:border-slate-700/80 p-5 sm:p-7 space-y-5">
          {/* Clean progress metadata */}
          <div className="flex items-center justify-between text-xs font-bold text-slate-500 dark:text-slate-400 tabular-nums">
            <span>
              {t('decoder.quizCounter', { current: currentIdx + 1, total: questions.length })}
            </span>
            <span className="text-teal-700 dark:text-teal-400">
              {t('decoder.quizCorrectScore', { score })}
            </span>
          </div>

          {/* Prompt area (whitespace separated, no inner boxed card clutter) */}
          <div className="flex flex-col sm:flex-row items-center gap-5 pb-4 border-b border-slate-100 dark:border-slate-800">
            <div className="w-24 h-24 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 flex flex-col items-center justify-center shrink-0">
              {currentQuestion.mode === 'build_radical' ? (
                <>
                  <span className="text-[11px] font-bold text-slate-400">
                    ? + {currentQuestion.stemChar}
                  </span>
                  <span className="font-kanji text-4xl font-black text-sky-700 dark:text-sky-300 mt-0.5">
                    {currentQuestion.stemChar}
                  </span>
                </>
              ) : (
                <>
                  <span className="font-kanji text-5xl font-black text-slate-900 dark:text-slate-100 leading-none">
                    {currentQuestion.targetKanji}
                  </span>
                  {showHanViet && (
                    <span className="text-[11px] font-extrabold text-teal-700 dark:text-teal-400 mt-1.5">
                      {currentQuestion.hanViet}
                    </span>
                  )}
                </>
              )}
            </div>

            <div className="flex-1 text-center sm:text-left space-y-1">
              {currentQuestion.cueBadge && (
                <p className="text-xs font-bold text-teal-700 dark:text-teal-400">{currentQuestion.cueBadge}</p>
              )}
              <h3 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-slate-100 leading-snug">
                {currentQuestion.promptTitle}
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-300">{currentQuestion.promptSubtitle}</p>
            </div>
          </div>

          {/* Options Grid */}
          <div
            className={`grid gap-3 ${
              currentQuestion.options.length === 2 ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-2'
            }`}
          >
            {currentQuestion.options.map((opt) => {
              const isChosen = selectedOptionId === opt.id;
              const isRightOpt = opt.id === currentQuestion.correctOptionId;

              let cardClass =
                'bg-white dark:bg-[#131c2e] hover:bg-teal-50/40 dark:hover:bg-teal-950/60 border-slate-200 dark:border-slate-700/80 text-slate-900 dark:text-slate-100 hover:border-teal-400';
              if (isAnswered) {
                if (isRightOpt) {
                  cardClass = 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-500 text-emerald-950 dark:text-emerald-100';
                } else if (isChosen) {
                  cardClass = 'bg-rose-50 dark:bg-rose-950/45 border-rose-400 text-rose-950 dark:text-rose-100';
                } else {
                  cardClass = 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700/80 text-slate-400 opacity-70';
                }
              }

              return (
                <button
                  key={opt.id}
                  type="button"
                  disabled={isAnswered}
                  onClick={() => handleSelectOption(opt.id)}
                  className={`min-h-[58px] p-3.5 rounded-xl border text-left transition-all flex items-center justify-between gap-3 ${
                    isAnswered ? 'cursor-default' : 'cursor-pointer active:scale-[0.99]'
                  } ${cardClass}`}
                >
                  <div className="min-w-0">
                    <span className="font-kanji text-xl font-black block leading-tight">
                      {opt.label}
                    </span>
                    {opt.subLabel && (
                      <span className="text-xs font-medium opacity-80 block mt-0.5 truncate">
                        {opt.subLabel}
                      </span>
                    )}
                  </div>

                  {isAnswered && isRightOpt && (
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                  )}
                  {isAnswered && isChosen && !isRightOpt && (
                    <AlertCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0" />
                  )}
                </button>
              );
            })}
          </div>

          {/* Immediate Rule Feedback */}
          {isAnswered && (
            <div
              className={`rounded-xl border p-4 space-y-2.5 animate-in fade-in duration-150 ${
                isCorrect
                  ? 'bg-emerald-50/70 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800/70'
                  : 'bg-amber-50/70 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800/70'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span
                  className={`text-xs font-extrabold flex items-center gap-1.5 ${
                    isCorrect ? 'text-emerald-800 dark:text-emerald-300' : 'text-rose-800 dark:text-rose-300'
                  }`}
                >
                  {isCorrect ? (
                    <CheckCircle2 className="w-4 h-4" />
                  ) : (
                    <AlertCircle className="w-4 h-4" />
                  )}
                  <span>{isCorrect ? t('decoder.quizCorrectBadge') : t('decoder.quizWrongBadge')}</span>
                </span>

                <span className="font-mono text-xs font-bold text-slate-800 dark:text-slate-100 tabular-nums">
                  {currentQuestion.ruleFormula}
                </span>
              </div>

              <p className="text-sm text-slate-800 dark:text-slate-100 leading-relaxed">
                {currentQuestion.explanation}
              </p>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                {onInspectKanji ? (
                  <button
                    type="button"
                    onClick={() => onInspectKanji(currentQuestion.targetKanji)}
                    className="text-xs font-bold text-teal-800 dark:text-teal-300 hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <PenTool className="w-3.5 h-3.5" />
                    <span>{t('decoder.quizDetails')}</span>
                  </button>
                ) : (
                  <span />
                )}

                <button
                  type="button"
                  onClick={handleNext}
                  className="min-h-[38px] px-4 py-1.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <span>{currentIdx + 1 >= questions.length ? t('decoder.quizResults') : t('decoder.quizNext')}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200 dark:border-slate-700/80 p-8 text-center text-sm text-slate-500 dark:text-slate-400">
          {t('decoder.quizEmpty')}
        </div>
      )}
    </div>
  );
};
