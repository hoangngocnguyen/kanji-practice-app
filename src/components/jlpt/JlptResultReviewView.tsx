import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Flag,
  RotateCcw,
  ArrowLeft,
  Volume2,
  Lightbulb,
  BookOpen,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useLocale } from '../../context/LocaleContext';
import { JlptAttemptRecord, JlptExamPackage, JlptQuestion } from '../../types/jlptExam';
import { JlptAudioPlayer } from './JlptAudioPlayer';
import { JlptSpeakerImage } from './JlptSpeakerImage';
import { JlptRichText } from './JlptRichText';

interface JlptResultReviewViewProps {
  exam: JlptExamPackage;
  attempt: JlptAttemptRecord;
  onRetake: () => void;
  onBackToLibrary: () => void;
}

type ReviewFilter = 'all' | 'wrong' | 'unanswered' | 'flagged';

export const JlptResultReviewView: React.FC<JlptResultReviewViewProps> = ({
  exam,
  attempt,
  onRetake,
  onBackToLibrary,
}) => {
  const { t } = useTranslation('jlpt');
  const { isEn } = useLocale();
  const [filter, setFilter] = useState<ReviewFilter>('all');
  const [activeSessionTab, setActiveSessionTab] = useState<number | 'all'>('all');
  const [showFurigana, setShowFurigana] = useState(true);

  const { scoring, answers, flaggedQuestionIds } = attempt;
  const flaggedSet = useMemo(() => new Set(flaggedQuestionIds || []), [flaggedQuestionIds]);

  const mondaiMap = useMemo(() => {
    const map = new Map<string, (typeof exam.mondaiList)[number]>();
    for (const m of exam.mondaiList) map.set(m.id, m);
    return map;
  }, [exam.mondaiList]);

  const getExamDisplayTitle = () =>
    exam.id === 'jlpt-n3-sample-official-01' ? t('sampleExam.title', exam.title) : exam.title;

  const getMondaiDisplayTitle = (mondaiId: string, fallbackVi: string) => {
    const def = mondaiMap.get(mondaiId);
    if (!isEn) return fallbackVi;
    if (def?.titleJa) {
      return t(`mondaiTypes.${def.titleJa}`, fallbackVi);
    }
    return fallbackVi;
  };

  const localizedVerdictReason = useMemo(() => {
    if (!isEn) return scoring.verdictReasonVi;
    const hasAny = scoring.sections.some((s) => s.rawTotal > 0);
    if (!hasAny) return t('review.verdictReason.noQuestions');
    if (scoring.verdict === 'failed_by_sectional_cutoff') {
      const failedNames = scoring.sections
        .filter((s) => s.rawTotal > 0 && !s.passedCutoff)
        .map((s) => {
          const secTitle = t(`sections.${s.id}`, s.titleVi);
          return `${secTitle} (${s.scaledScore}/${s.maxScore} < ${s.cutoffScore})`;
        })
        .join(', ');
      return t('review.verdictReason.failedCutoff', { sections: failedNames });
    }
    if (scoring.verdict === 'failed_by_total') {
      return t('review.verdictReason.failedTotal', {
        level: exam.level,
        total: scoring.totalScaledScore,
        pass: scoring.totalPassScore,
      });
    }
    return t('review.verdictReason.passed', {
      level: exam.level,
      total: scoring.totalScaledScore,
    });
  }, [isEn, scoring, exam.level, t]);

  const targetQuestions = useMemo(() => {
    return exam.questions.filter((q) => {
      if (activeSessionTab !== 'all' && q.sessionIndex !== activeSessionTab) return false;
      const chosen = answers[q.id];
      const isAnswered = chosen !== undefined && chosen !== null;
      const isCorrect = chosen === q.correctIndex;
      if (filter === 'wrong') return isAnswered && !isCorrect;
      if (filter === 'unanswered') return !isAnswered;
      if (filter === 'flagged') return flaggedSet.has(q.id);
      return true;
    });
  }, [exam.questions, activeSessionTab, filter, answers, flaggedSet]);

  const formatDuration = (sec: number) => {
    const mins = Math.floor(sec / 60);
    const rem = sec % 60;
    return t('review.durationFmt', { mins, secs: rem });
  };

  const modeDisplayLabel =
    attempt.runMode === 'real_exam'
      ? t('review.realExamMode')
      : attempt.practiceScopeLabel || t('review.practiceFallback');

  return (
    <div className="w-full space-y-6 pb-12">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBackToLibrary}
          className="px-3.5 py-2 rounded-xl bg-white dark:bg-[#131c2e] hover:bg-slate-50 dark:hover:bg-slate-800/70 border border-slate-200 dark:border-slate-700/80 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{t('review.backToLibrary')}</span>
        </button>

        <button
          type="button"
          onClick={onRetake}
          className="px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap shadow-xs"
        >
          <RotateCcw className="w-4 h-4" />
          <span>{t('review.retake')}</span>
        </button>
      </div>

      {/* Verdict & Score Summary Card */}
      <section className="bg-white dark:bg-[#131c2e] rounded-3xl border border-slate-200 dark:border-slate-700/80 p-6 sm:p-8 space-y-6 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-6">
          <div className="space-y-1.5">
            <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              {t('review.metaLine', {
                level: exam.level,
                mode: modeDisplayLabel,
                duration: formatDuration(attempt.durationSpentSec),
              })}
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-slate-100">{getExamDisplayTitle()}</h1>
            <p className="text-sm text-slate-600 dark:text-slate-300">{localizedVerdictReason}</p>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <div
              className={`px-4 py-3 rounded-2xl border flex items-center gap-2.5 ${
                scoring.passed
                  ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800/70 text-emerald-800 dark:text-emerald-300'
                  : 'bg-rose-50 dark:bg-rose-950/45 border-rose-200 dark:border-rose-800/70 text-rose-800 dark:text-rose-300'
              }`}
            >
              {scoring.passed ? (
                <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0" />
              ) : scoring.verdict === 'failed_by_sectional_cutoff' ? (
                <AlertTriangle className="w-6 h-6 text-rose-600 dark:text-rose-400 shrink-0" />
              ) : (
                <XCircle className="w-6 h-6 text-rose-600 dark:text-rose-400 shrink-0" />
              )}
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider">
                  {scoring.passed
                    ? t('review.verdictPassed')
                    : scoring.verdict === 'failed_by_sectional_cutoff'
                    ? t('review.verdictFailedCutoff')
                    : t('review.verdictFailed')}
                </div>
                <div className="text-xl font-black tabular-nums">
                  {scoring.totalScaledScore} / {scoring.totalMaxScore}{t('review.scoreUnit')}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Official Sectional Scores (2 columns for N5-N4, 3 columns for N3-N1) */}
        <div
          className={`grid grid-cols-1 gap-4 ${
            scoring.sections.length === 2 ? 'md:grid-cols-2' : 'md:grid-cols-3'
          }`}
        >
          {scoring.sections.map((sec) => {
            const pct = Math.min(100, Math.round((sec.scaledScore / sec.maxScore) * 100));
            const cutoffPct = Math.round((sec.cutoffScore / sec.maxScore) * 100);
            const hasQuestions = sec.rawTotal > 0;

            return (
              <div
                key={sec.id}
                className="rounded-2xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/60 dark:bg-slate-900 p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold text-slate-800 dark:text-slate-100">
                      {t(`sections.${sec.id}`, sec.titleVi)}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">{sec.titleJa}</div>
                  </div>
                  {hasQuestions ? (
                    <span
                      className={`inline-flex items-center gap-1 text-[11px] font-bold shrink-0 ${
                        sec.passedCutoff ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-700 dark:text-rose-400'
                      }`}
                    >
                      {sec.passedCutoff ? (
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      ) : (
                        <AlertTriangle className="w-3.5 h-3.5" />
                      )}
                      <span>
                        {sec.passedCutoff
                          ? t('review.passedCutoff')
                          : t('review.belowCutoff', { score: sec.cutoffScore })}
                      </span>
                    </span>
                  ) : (
                    <span className="text-[11px] text-slate-400">{t('review.notTested')}</span>
                  )}
                </div>

                <div className="flex items-baseline justify-between">
                  <span className="text-2xl font-black text-slate-900 dark:text-slate-100 tabular-nums">
                    {sec.scaledScore}
                    <span className="text-sm font-semibold text-slate-500 dark:text-slate-400">
                      /{sec.maxScore}{t('review.scoreUnit')}
                    </span>
                  </span>
                  <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 tabular-nums">
                    {t('review.correctCount', { correct: sec.rawCorrect, total: sec.rawTotal })}
                  </span>
                </div>

                {/* Progress bar with explicit cutoff marker */}
                <div className="relative w-full h-2.5 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${
                      !hasQuestions
                        ? 'bg-slate-300'
                        : sec.passedCutoff
                        ? 'bg-teal-700'
                        : 'bg-rose-500'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                  <div
                    title={t('review.cutoffTitle', { score: sec.cutoffScore })}
                    style={{ left: `${cutoffPct}%` }}
                    className="absolute top-0 bottom-0 w-0.5 bg-slate-700/80"
                  />
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                  {t('review.passCutoffRule', { score: sec.cutoffScore, max: sec.maxScore })}
                </div>
              </div>
            );
          })}
        </div>

        {/* Per-Mondai Breakdown */}
        {scoring.mondaiBreakdown.length > 0 && (
          <div className="space-y-2.5 pt-2">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {t('review.mondaiBreakdown')}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {scoring.mondaiBreakdown.map((m) => (
                <div
                  key={m.mondaiId}
                  className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#131c2e] text-xs"
                >
                  <div className="min-w-0">
                    <div className="font-bold text-slate-800 dark:text-slate-100 truncate">
                      {t('review.mondaiRow', {
                        session: m.sessionIndex,
                        code: m.mondaiCode,
                        title: getMondaiDisplayTitle(m.mondaiId, m.titleVi),
                      })}
                    </div>
                  </div>
                  <div className="shrink-0 font-bold tabular-nums text-teal-800 dark:text-teal-300">
                    {m.correctCount}/{m.totalCount} ({m.accuracyPercent}%)
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Detailed Explanations & Script / Trap Review */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200 dark:border-slate-700/80 p-4">
          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { id: 'all', label: t('review.filterAll', { count: exam.questions.length }) },
              { id: 'wrong', label: t('review.filterWrong') },
              { id: 'unanswered', label: t('review.filterUnanswered') },
              { id: 'flagged', label: t('review.filterFlagged', { count: flaggedSet.size }) },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id as ReviewFilter)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap ${
                  filter === tab.id
                    ? 'bg-teal-700 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setActiveSessionTab('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap ${
                activeSessionTab === 'all'
                  ? 'bg-teal-700 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {t('review.allSessions')}
            </button>
            {exam.sessions.map((s) => (
              <button
                key={s.index}
                type="button"
                onClick={() => setActiveSessionTab(s.index)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap ${
                  activeSessionTab === s.index
                    ? 'bg-teal-700 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                {t('review.sessionTab', { index: s.index })}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setShowFurigana((v) => !v)}
              className={`px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer whitespace-nowrap ${
                showFurigana
                  ? 'bg-teal-50 dark:bg-teal-950/60 border-teal-300 dark:border-teal-700/80 text-teal-800 dark:text-teal-300'
                  : 'bg-white dark:bg-[#131c2e] border-slate-200 dark:border-slate-700/80 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/70'
              }`}
            >
              {t('review.furiganaToggle', {
                state: showFurigana ? t('runner.on') : t('runner.off'),
              })}
            </button>
          </div>
        </div>

        {targetQuestions.length === 0 ? (
          <div className="bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200 dark:border-slate-700/80 p-10 text-center text-sm text-slate-500 dark:text-slate-400">
            {t('review.noMatchingQuestions')}
          </div>
        ) : (
          <div className="space-y-4">
            {targetQuestions.map((q: JlptQuestion) => {
              const chosen = answers[q.id];
              const isAnswered = chosen !== undefined && chosen !== null;
              const isCorrect = chosen === q.correctIndex;
              const isFlagged = flaggedSet.has(q.id);

              return (
                <article
                  key={q.id}
                  className="bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200 dark:border-slate-700/80 p-5 sm:p-6 space-y-4 shadow-2xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                        {t('review.questionNumber', { num: q.orderInExam })}
                      </span>
                      <span>·</span>
                      <span className="font-semibold text-teal-800 dark:text-teal-300">
                        {t('review.questionMeta', { session: q.sessionIndex, code: q.mondaiCode })}
                      </span>
                      {isFlagged && (
                        <>
                          <span>·</span>
                          <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-300 font-semibold">
                            <Flag className="w-3.5 h-3.5" />
                            <span>{t('review.flaggedBadge')}</span>
                          </span>
                        </>
                      )}
                    </div>

                    <div
                      className={`inline-flex items-center gap-1.5 text-xs font-bold ${
                        isCorrect
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : isAnswered
                          ? 'text-rose-700 dark:text-rose-400'
                          : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {isCorrect ? (
                        <CheckCircle2 className="w-4 h-4" />
                      ) : (
                        <XCircle className="w-4 h-4" />
                      )}
                      <span>
                        {isCorrect
                          ? t('review.statusCorrect')
                          : isAnswered
                          ? t('review.statusWrong')
                          : t('review.statusSkipped')}
                      </span>
                    </div>
                  </div>

                  {q.passageText && (
                    <div className="rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-900 p-4 space-y-1.5">
                      <div className="text-xs font-bold text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
                        <BookOpen className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
                        <JlptRichText
                          text={q.passageTitle || t('review.readingPassageFallback')}
                          showFurigana={showFurigana}
                        />
                      </div>
                      <div className="text-sm text-slate-800 dark:text-slate-100 whitespace-pre-line leading-loose">
                        <JlptRichText text={q.passageText} showFurigana={showFurigana} />
                      </div>
                    </div>
                  )}

                  {(q.audioUrl || q.script) && (
                    <JlptAudioPlayer
                      question={q}
                      runMode="practice"
                      playCount={0}
                      onIncrementPlayCount={() => {}}
                    />
                  )}

                  {q.imageUrl && (
                    <JlptSpeakerImage
                      imageUrl={q.imageUrl}
                      speakerArrow={q.speakerArrow}
                    />
                  )}

                  <div className="space-y-1">
                    <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 whitespace-pre-line leading-relaxed">
                      <JlptRichText text={q.prompt} showFurigana={showFurigana} />
                    </h3>
                    {q.promptSub && (
                      <p className="text-xs text-slate-500 dark:text-slate-400">{q.promptSub}</p>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {q.options.map((opt, idx) => {
                      const isTargetCorrect = idx === q.correctIndex;
                      const isUserChoice = idx === chosen;
                      let stateStyle = 'border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#131c2e] text-slate-700 dark:text-slate-200';
                      if (isTargetCorrect) {
                        stateStyle = 'border-emerald-400 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-900 dark:text-emerald-200 font-semibold';
                      } else if (isUserChoice && !isTargetCorrect) {
                        stateStyle = 'border-rose-300 dark:border-rose-700/80 bg-rose-50 dark:bg-rose-950/45 text-rose-900 dark:text-rose-200';
                      }

                      return (
                        <div
                          key={idx}
                          className={`px-3.5 py-2.5 rounded-xl border text-sm flex items-center justify-between gap-2 ${stateStyle}`}
                        >
                          <div className="flex items-start gap-2.5">
                            <span className="font-bold tabular-nums shrink-0">{idx + 1}.</span>
                            <JlptRichText text={opt} showFurigana={showFurigana} />
                          </div>
                          {isTargetCorrect && (
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                          )}
                          {isUserChoice && !isTargetCorrect && (
                            <XCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* Listening Script, Trap Analysis & Explanation */}
                  {(q.script || (!isEn && (q.trapNote || q.explanation))) && (
                    <div className="space-y-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                      {q.script && (
                        <div className="rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50 dark:bg-slate-900 p-3.5 space-y-1">
                          <div className="text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                            <Volume2 className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
                            <span>{t('review.script')}</span>
                          </div>
                          <div className="text-sm text-slate-800 dark:text-slate-100 whitespace-pre-line leading-relaxed">
                            <JlptRichText text={q.script} showFurigana={showFurigana} />
                          </div>
                        </div>
                      )}

                      {!isEn && q.trapNote && (
                        <div className="rounded-xl border border-amber-200 dark:border-amber-800/70 bg-amber-50/80 dark:bg-amber-950/40 p-3.5 space-y-1">
                          <div className="text-xs font-bold text-amber-900 dark:text-amber-200 flex items-center gap-1.5">
                            <AlertTriangle className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400" />
                            <span>{t('review.trapNote')}</span>
                          </div>
                          <p className="text-xs sm:text-sm text-amber-950 dark:text-amber-100 leading-relaxed">
                            <JlptRichText text={q.trapNote} showFurigana={showFurigana} />
                          </p>
                        </div>
                      )}

                      {!isEn && q.explanation && (
                        <div className="rounded-xl border border-teal-200 dark:border-teal-800/70 bg-teal-50/70 dark:bg-teal-950/60 p-3.5 space-y-1">
                          <div className="text-xs font-bold text-teal-900 dark:text-teal-200 flex items-center gap-1.5">
                            <Lightbulb className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
                            <span>{t('review.explanation')}</span>
                          </div>
                          <div className="text-xs sm:text-sm text-slate-800 dark:text-slate-100 leading-relaxed whitespace-pre-line">
                            <JlptRichText text={q.explanation} showFurigana={showFurigana} />
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
