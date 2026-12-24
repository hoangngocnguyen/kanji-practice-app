import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Clock,
  Flag,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Lock,
  Play,
  BookOpen,
  EyeOff,
  Save,
  SlidersHorizontal,
  Download,
  LayoutGrid,
  FileText,
  X,
} from 'lucide-react';
import { Trans, useTranslation } from 'react-i18next';
import { useLocale } from '../context/LocaleContext';
import { JLPT_LEVEL_SPECS } from '../data/jlptExamTemplates';
import {
  fetchJlptExamDetail,
  fetchMergedJlptAttempts,
  persistJlptAttempt,
} from '../services/jlptExamService';
import {
  clearJlptDraft,
  downloadExamPackageOffline,
  getJlptDraft,
  getOfflineExamPackage,
  saveJlptDraft,
} from '../services/jlptOfflineDb';
import { evaluateJlptAttempt } from '../services/jlptScoringService';
import {
  JlptAttemptRecord,
  JlptDraftState,
  JlptExamPackage,
  JlptExamRunMode,
  JlptQuestion,
  JlptScoringCategory,
} from '../types/jlptExam';
import { JlptAudioPlayer } from '../components/jlpt/JlptAudioPlayer';
import { JlptScratchpad } from '../components/jlpt/JlptScratchpad';
import { JlptSpeakerImage } from '../components/jlpt/JlptSpeakerImage';
import { JlptResultReviewView } from '../components/jlpt/JlptResultReviewView';
import { JlptRichText } from '../components/jlpt/JlptRichText';

function formatCountdown(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const rem = s % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export const JlptExamRunnerPage: React.FC = () => {
  const { t } = useTranslation('jlpt');
  const { isEn, toLocalePath } = useLocale();
  const { examId } = useParams<{ examId: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [exam, setExam] = useState<JlptExamPackage | null>(null);
  const [isOfflineReady, setIsOfflineReady] = useState(false);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [phase, setPhase] = useState<'setup' | 'running' | 'review'>('setup');
  const [draft, setDraft] = useState<JlptDraftState | null>(null);
  const [submittedAttempt, setSubmittedAttempt] = useState<JlptAttemptRecord | null>(null);

  // Setup choices
  const [selectedRunMode, setSelectedRunMode] = useState<JlptExamRunMode>('real_exam');
  const [practiceCategory, setPracticeCategory] = useState<JlptScoringCategory | 'all'>('all');
  const [practiceMondaiId, setPracticeMondaiId] = useState<string | 'all'>('all');
  const [instantCheck, setInstantCheck] = useState(false);
  const [practiceFurigana, setPracticeFurigana] = useState(true);
  const [isDownloadingOffline, setIsDownloadingOffline] = useState(false);

  // Active question index within current session/practice question list
  const [currentQuestionIdx, setCurrentQuestionIdx] = useState(0);
  const [instantRevealedIds, setInstantRevealedIds] = useState<Record<string, boolean>>({});
  const [isNavigatorOpen, setIsNavigatorOpen] = useState(false);
  const [isScratchpadOpen, setIsScratchpadOpen] = useState(false);
  const [isExplanationOpen, setIsExplanationOpen] = useState(false);
  const [pendingConfirmAction, setPendingConfirmAction] = useState<
    | { type: 'advance_session'; nextSessionIndex: number; nextSessionTitle: string }
    | { type: 'submit_real' }
    | { type: 'submit_practice' }
    | { type: 'save_and_exit' }
    | null
  >(null);
  const startedTimestampRef = useRef<number>(Date.now());

  const attemptIdParam = searchParams.get('attemptId');

  // Sync fullscreen exam mode with AppLayout shell
  useEffect(() => {
    const active = phase === 'running';
    window.dispatchEvent(new CustomEvent('jlpt-exam-fullscreen-change', { detail: active }));
    return () => {
      window.dispatchEvent(new CustomEvent('jlpt-exam-fullscreen-change', { detail: false }));
    };
  }, [phase]);

  // Reset per-question overlays on question switch
  useEffect(() => {
    setIsExplanationOpen(false);
  }, [currentQuestionIdx]);

  useEffect(() => {
    if (!examId) return;
    let active = true;
    setLoading(true);
    setErrorMsg(null);

    Promise.all([
      fetchJlptExamDetail(examId),
      getJlptDraft(examId),
      getOfflineExamPackage(examId),
      attemptIdParam ? fetchMergedJlptAttempts(examId) : Promise.resolve([]),
    ])
      .then(([detailRes, existingDraft, offlinePkg, attemptList]) => {
        if (!active) return;
        setExam(detailRes.exam);
        setIsOfflineReady(Boolean(offlinePkg));

        if (attemptIdParam) {
          const foundAttempt = attemptList.find((a) => a.id === attemptIdParam);
          if (foundAttempt) {
            setSubmittedAttempt(foundAttempt);
            setPhase('review');
            return;
          }
        }

        if (existingDraft) {
          setDraft(existingDraft);
        }
      })
      .catch((err: any) => {
        if (!active) return;
        setErrorMsg(err?.message || t('runner.loadErrorDefault'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [examId, attemptIdParam, t]);

  const getExamDisplayTitle = useCallback(
    (pkg: JlptExamPackage) =>
      pkg.id === 'jlpt-n3-sample-official-01' ? t('sampleExam.title', pkg.title) : pkg.title,
    [t]
  );

  const getSessionDisplayTitle = useCallback(
    (s: { index: number; code?: string; titleVi: string }) => {
      if (!isEn) return s.titleVi;
      if (s.code) return t(`sessions.${s.code}`, { index: s.index, defaultValue: s.titleVi });
      return t('sessions.fallback', { index: s.index });
    },
    [isEn, t]
  );

  const getMondaiDisplayTitle = useCallback(
    (m: { titleJa?: string; titleVi: string }) => {
      if (!isEn) return m.titleVi;
      if (m.titleJa) return t(`mondaiTypes.${m.titleJa}`, m.titleVi);
      return m.titleVi;
    },
    [isEn, t]
  );

  // Helper to build initial session countdown map
  const createInitialRemainingTimers = useCallback((pkg: JlptExamPackage) => {
    const map: Record<number, number> = {};
    for (const s of pkg.sessions) {
      map[s.index] = s.durationMinutes * 60;
    }
    return map;
  }, []);

  const handleStartExam = useCallback(
    async (resumeExisting = false) => {
      if (!exam) return;
      startedTimestampRef.current = Date.now();

      if (resumeExisting && draft) {
        setPhase('running');
        setCurrentQuestionIdx(0);
        return;
      }

      const firstSession = exam.sessions[0]?.index || 1;
      const freshDraft: JlptDraftState = {
        examId: exam.id,
        examVersion: exam.version,
        runMode: selectedRunMode,
        practiceFilter:
          selectedRunMode === 'practice'
            ? {
                scoringCategory: practiceCategory,
                mondaiId: practiceMondaiId,
                instantCheck,
                showFurigana: practiceFurigana,
              }
            : undefined,
        currentSessionIndex: firstSession,
        lockedSessionIndices: [],
        sessionRemainingSeconds: createInitialRemainingTimers(exam),
        answers: {},
        flaggedQuestionIds: [],
        scratchpadNotes: {},
        audioPlayCounts: {},
        startedAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      setDraft(freshDraft);
      await saveJlptDraft(freshDraft);
      setInstantRevealedIds({});
      setCurrentQuestionIdx(0);
      setPhase('running');
    },
    [
      exam,
      draft,
      selectedRunMode,
      practiceCategory,
      practiceMondaiId,
      instantCheck,
      practiceFurigana,
      createInitialRemainingTimers,
    ]
  );

  // Active list of questions for current view
  const activeQuestions: JlptQuestion[] = useMemo(() => {
    if (!exam || !draft) return [];
    if (draft.runMode === 'real_exam') {
      return exam.questions.filter((q) => q.sessionIndex === draft.currentSessionIndex);
    }
    const cat = draft.practiceFilter?.scoringCategory || 'all';
    const mId = draft.practiceFilter?.mondaiId || 'all';
    return exam.questions.filter((q) => {
      if (cat !== 'all' && q.scoringCategory !== cat) return false;
      if (mId !== 'all' && q.mondaiId !== mId) return false;
      return true;
    });
  }, [exam, draft]);

  const currentQuestion = activeQuestions[currentQuestionIdx] || activeQuestions[0] || null;

  const currentMondaiDef = useMemo(() => {
    if (!exam || !currentQuestion) return null;
    return exam.mondaiList.find((m) => m.id === currentQuestion.mondaiId) || null;
  }, [exam, currentQuestion]);

  // Persist draft automatically on changes
  useEffect(() => {
    if (phase !== 'running' || !draft) return;
    const handle = window.setTimeout(() => {
      void saveJlptDraft({
        ...draft,
        updatedAt: new Date().toISOString(),
      });
    }, 350);
    return () => window.clearTimeout(handle);
  }, [phase, draft]);

  const submitExamFinal = useCallback(
    async (finalDraft: JlptDraftState) => {
      if (!exam) return;

      const evalTargetQuestions =
        finalDraft.runMode === 'practice'
          ? exam.questions.filter((q) => {
              const cat = finalDraft.practiceFilter?.scoringCategory || 'all';
              const mId = finalDraft.practiceFilter?.mondaiId || 'all';
              if (cat !== 'all' && q.scoringCategory !== cat) return false;
              if (mId !== 'all' && q.mondaiId !== mId) return false;
              return true;
            })
          : exam.questions;

      const scoring = evaluateJlptAttempt(exam, finalDraft.answers, evalTargetQuestions);

      let practiceScopeLabel: string | undefined;
      if (finalDraft.runMode === 'practice') {
        const mId = finalDraft.practiceFilter?.mondaiId;
        const cat = finalDraft.practiceFilter?.scoringCategory;
        if (mId && mId !== 'all') {
          const m = exam.mondaiList.find((item) => item.id === mId);
          practiceScopeLabel = m
            ? t('runner.scopeMondai', { code: m.code, title: getMondaiDisplayTitle(m) })
            : t('runner.scopeMondaiFallback');
        } else if (cat && cat !== 'all') {
          practiceScopeLabel = t('runner.scopeCategory', {
            category: t(`categories.${cat}`, cat),
          });
        } else {
          practiceScopeLabel = t('runner.scopeAll');
        }
      }

      const spentTotal = Math.max(
        1,
        Math.round((Date.now() - new Date(finalDraft.startedAt).getTime()) / 1000)
      );

      const attempt: JlptAttemptRecord = {
        id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        examId: exam.id,
        examTitle: getExamDisplayTitle(exam),
        level: exam.level,
        runMode: finalDraft.runMode,
        practiceScopeLabel,
        answers: finalDraft.answers,
        flaggedQuestionIds: finalDraft.flaggedQuestionIds,
        scratchpadNotes: finalDraft.scratchpadNotes,
        scoring,
        durationSpentSec: spentTotal,
        submittedAt: new Date().toISOString(),
        syncedToCloud: false,
      };

      const saved = await persistJlptAttempt(attempt);
      await clearJlptDraft(exam.id);
      setDraft(null);
      setSubmittedAttempt(saved);
      setPhase('review');
    },
    [exam, t, getExamDisplayTitle, getMondaiDisplayTitle]
  );

  const executeAdvanceSession = useCallback(
    (nextSessionIndex: number) => {
      setDraft((prev) => {
        if (!prev) return prev;
        const nextDraft: JlptDraftState = {
          ...prev,
          lockedSessionIndices: Array.from(
            new Set([...prev.lockedSessionIndices, prev.currentSessionIndex])
          ),
          currentSessionIndex: nextSessionIndex,
          updatedAt: new Date().toISOString(),
        };
        void saveJlptDraft(nextDraft);
        return nextDraft;
      });
      setCurrentQuestionIdx(0);
      setIsNavigatorOpen(false);
      setIsScratchpadOpen(false);
      setIsExplanationOpen(false);
      setPendingConfirmAction(null);
    },
    []
  );

  const handleAdvanceOrSubmitSession = useCallback(
    (confirmPrompt = true) => {
      if (!exam || !draft) return;

      if (draft.runMode === 'practice') {
        if (confirmPrompt) {
          setPendingConfirmAction({ type: 'submit_practice' });
          return;
        }
        setPendingConfirmAction(null);
        void submitExamFinal(draft);
        return;
      }

      const sessionIndices = exam.sessions.map((s) => s.index);
      const currentPos = sessionIndices.indexOf(draft.currentSessionIndex);
      const isLastSession = currentPos === -1 || currentPos >= sessionIndices.length - 1;

      if (isLastSession) {
        if (confirmPrompt) {
          setPendingConfirmAction({ type: 'submit_real' });
          return;
        }
        setPendingConfirmAction(null);
        void submitExamFinal(draft);
        return;
      }

      const nextSessionIndex = sessionIndices[currentPos + 1];
      const nextSession = exam.sessions.find((s) => s.index === nextSessionIndex);
      if (confirmPrompt) {
        setPendingConfirmAction({
          type: 'advance_session',
          nextSessionIndex,
          nextSessionTitle: nextSession
            ? getSessionDisplayTitle(nextSession)
            : t('sessions.fallback', { index: nextSessionIndex }),
        });
        return;
      }

      executeAdvanceSession(nextSessionIndex);
    },
    [exam, draft, submitExamFinal, executeAdvanceSession, getSessionDisplayTitle, t]
  );

  // Per-second countdown in Real Exam mode
  useEffect(() => {
    if (phase !== 'running' || !draft || draft.runMode !== 'real_exam') return;
    const activeSessionIdx = draft.currentSessionIndex;
    const timer = window.setInterval(() => {
      setDraft((prev) => {
        if (!prev || prev.runMode !== 'real_exam') return prev;
        const left = prev.sessionRemainingSeconds[activeSessionIdx] ?? 0;
        if (left <= 1) {
          // Time's up for current session — auto advance / submit outside setter
          window.setTimeout(() => handleAdvanceOrSubmitSession(false), 50);
          return {
            ...prev,
            sessionRemainingSeconds: {
              ...prev.sessionRemainingSeconds,
              [activeSessionIdx]: 0,
            },
          };
        }
        return {
          ...prev,
          sessionRemainingSeconds: {
            ...prev.sessionRemainingSeconds,
            [activeSessionIdx]: left - 1,
          },
        };
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [phase, draft?.runMode, draft?.currentSessionIndex, handleAdvanceOrSubmitSession]);

  const handleSelectOption = (questionId: string, optionIdx: number) => {
    setDraft((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        answers: { ...prev.answers, [questionId]: optionIdx },
      };
    });
    if (draft?.practiceFilter?.instantCheck) {
      setInstantRevealedIds((prev) => ({ ...prev, [questionId]: true }));
    }
  };

  const handleToggleFlag = (questionId: string) => {
    setDraft((prev) => {
      if (!prev) return prev;
      const set = new Set(prev.flaggedQuestionIds);
      if (set.has(questionId)) set.delete(questionId);
      else set.add(questionId);
      return {
        ...prev,
        flaggedQuestionIds: Array.from(set),
      };
    });
  };

  const handleIncrementAudioCount = (questionId: string) => {
    setDraft((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        audioPlayCounts: {
          ...prev.audioPlayCounts,
          [questionId]: (prev.audioPlayCounts[questionId] || 0) + 1,
        },
      };
    });
  };

  const handleDownloadOfflineNow = async () => {
    if (!exam) return;
    setIsDownloadingOffline(true);
    try {
      await downloadExamPackageOffline(exam);
      setIsOfflineReady(true);
    } finally {
      setIsDownloadingOffline(false);
    }
  };

  // Keyboard shortcuts during active fullscreen exam (ArrowLeft/Right + 1..4)
  useEffect(() => {
    if (phase !== 'running') return;
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === 'textarea' || tag === 'input' || tag === 'select' || target?.isContentEditable) {
        if (e.key === 'Escape') {
          setIsScratchpadOpen(false);
        }
        return;
      }

      if (e.key === 'Escape') {
        setIsNavigatorOpen(false);
        setIsScratchpadOpen(false);
        setIsExplanationOpen(false);
        setPendingConfirmAction(null);
        return;
      }

      if (isNavigatorOpen || isExplanationOpen || pendingConfirmAction) return;

      if (e.key === 'ArrowLeft') {
        setCurrentQuestionIdx((i) => Math.max(0, i - 1));
      } else if (e.key === 'ArrowRight') {
        setCurrentQuestionIdx((i) => Math.min(activeQuestions.length - 1, i + 1));
      } else if (['1', '2', '3', '4'].includes(e.key) && currentQuestion) {
        const idx = Number(e.key) - 1;
        if (idx < currentQuestion.options.length) {
          handleSelectOption(currentQuestion.id, idx);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    phase,
    isNavigatorOpen,
    isExplanationOpen,
    pendingConfirmAction,
    activeQuestions.length,
    currentQuestion,
  ]);

  if (loading) {
    return (
      <div className="w-full bg-white dark:bg-[#131c2e] rounded-3xl border border-slate-200 dark:border-slate-700/80 p-12 text-center text-sm text-slate-500 dark:text-slate-400">
        {t('runner.loadingExam')}
      </div>
    );
  }

  if (errorMsg || !exam) {
    return (
      <div className="max-w-2xl mx-auto bg-white dark:bg-[#131c2e] rounded-3xl border border-slate-200 dark:border-slate-700/80 p-8 text-center space-y-4">
        <div className="text-lg font-bold text-slate-900 dark:text-slate-100">{t('runner.loadErrorTitle')}</div>
        <p className="text-sm text-slate-600 dark:text-slate-300">{errorMsg || t('runner.notFound')}</p>
        <button
          type="button"
          onClick={() => navigate(toLocalePath('/luyen-thi'))}
          className="px-4 py-2 rounded-xl bg-teal-700 text-white text-xs font-bold cursor-pointer"
        >
          {t('runner.backToLibrary')}
        </button>
      </div>
    );
  }

  // ===================== PHASE 3: RESULT & REVIEW =====================
  if (phase === 'review' && submittedAttempt) {
    return (
      <JlptResultReviewView
        exam={exam}
        attempt={submittedAttempt}
        onRetake={() => {
          setSubmittedAttempt(null);
          setPhase('setup');
        }}
        onBackToLibrary={() => navigate(toLocalePath('/luyen-thi'))}
      />
    );
  }

  // ===================== PHASE 1: SETUP / MODE SELECTION =====================
  if (phase === 'setup') {
    const spec = JLPT_LEVEL_SPECS[exam.level];
    const filteredPracticeCount = exam.questions.filter((q) => {
      if (practiceCategory !== 'all' && q.scoringCategory !== practiceCategory) return false;
      if (practiceMondaiId !== 'all' && q.mondaiId !== practiceMondaiId) return false;
      return true;
    }).length;

    return (
      <div className="w-full space-y-3 sm:space-y-5 pb-8 sm:pb-12">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => navigate(toLocalePath('/luyen-thi'))}
            className="min-h-[36px] px-3 py-1.5 rounded-xl bg-white dark:bg-[#131c2e] hover:bg-slate-50 dark:hover:bg-slate-800/70 border border-slate-200 dark:border-slate-700/80 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" />
            <span>{t('runner.libraryBtn')}</span>
          </button>

          {!isOfflineReady && (
            <button
              type="button"
              onClick={handleDownloadOfflineNow}
              disabled={isDownloadingOffline}
              className="min-h-[36px] px-3 py-1.5 rounded-xl bg-white dark:bg-[#131c2e] hover:bg-teal-50 dark:hover:bg-teal-950/60 border border-slate-200 dark:border-slate-700/80 hover:border-teal-300 dark:hover:border-teal-700 text-xs font-semibold text-teal-800 dark:text-teal-300 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5 shrink-0" />
              <span>{isDownloadingOffline ? t('runner.downloading') : t('runner.downloadOffline')}</span>
            </button>
          )}
        </div>

        <section className="bg-white dark:bg-[#131c2e] rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-slate-700/80 p-4 sm:p-6 shadow-xs space-y-4">
          <div className="space-y-1">
            <div className="text-[11px] sm:text-xs font-bold text-teal-700 dark:text-teal-400 tabular-nums">
              {t('runner.setupStats', {
                level: exam.level,
                sessions: exam.sessions.length,
                minutes: exam.totalMinutes,
                questions: exam.questions.length,
              })}
            </div>
            <h1 className="text-lg sm:text-2xl font-extrabold text-slate-900 dark:text-slate-100 leading-snug">
              {getExamDisplayTitle(exam)}
            </h1>
          </div>

          {/* Resume banner if existing local draft */}
          {draft && (
            <div className="rounded-xl border border-teal-300 dark:border-teal-700/80 bg-teal-50/80 dark:bg-teal-950/60 px-3.5 py-2.5 flex items-center justify-between gap-2.5">
              <div className="min-w-0 text-xs text-teal-900 dark:text-teal-200 tabular-nums">
                <span className="font-bold">{t('runner.inProgressLabel')}</span>{' '}
                {draft.runMode === 'real_exam'
                  ? t('runner.draftRealSummary', {
                      session: draft.currentSessionIndex,
                      answered: Object.keys(draft.answers).length,
                      total: exam.questions.length,
                    })
                  : t('runner.draftPracticeSummary', {
                      answered: Object.keys(draft.answers).length,
                    })}
              </div>
              <button
                type="button"
                onClick={() => handleStartExam(true)}
                className="min-h-[34px] px-3 py-1.5 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Play className="w-3.5 h-3.5 shrink-0" />
                <span>{t('runner.resumeBtn')}</span>
              </button>
            </div>
          )}

          {/* Compact Horizontal Mode Selector */}
          <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
            <button
              type="button"
              onClick={() => setSelectedRunMode('real_exam')}
              className={`min-h-[40px] px-3 py-2 rounded-lg text-xs sm:text-sm font-bold transition-all cursor-pointer inline-flex items-center justify-center gap-1.5 whitespace-nowrap ${
                selectedRunMode === 'real_exam'
                  ? 'bg-white dark:bg-[#131c2e] text-teal-800 dark:text-teal-300 shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Lock className="w-3.5 h-3.5 shrink-0" />
              <span>{t('runner.modeRealExam', { count: exam.sessions.length })}</span>
            </button>

            <button
              type="button"
              onClick={() => setSelectedRunMode('practice')}
              className={`min-h-[40px] px-3 py-2 rounded-lg text-xs sm:text-sm font-bold transition-all cursor-pointer inline-flex items-center justify-center gap-1.5 whitespace-nowrap ${
                selectedRunMode === 'practice'
                  ? 'bg-white dark:bg-[#131c2e] text-teal-800 dark:text-teal-300 shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
              <span>{t('runner.modePractice')}</span>
            </button>
          </div>

          {selectedRunMode === 'real_exam' ? (
            <div className="rounded-xl border border-slate-200/90 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-900 p-3 sm:p-4 space-y-2.5">
              <div className="grid grid-cols-3 gap-2">
                {exam.sessions.map((s) => (
                  <div
                    key={s.index}
                    className="rounded-lg border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#131c2e] px-2.5 py-2 text-center sm:text-left space-y-0.5 min-w-0"
                  >
                    <div className="text-[11px] sm:text-xs font-bold text-teal-800 dark:text-teal-300 truncate">
                      <span className="sm:hidden">{t('runner.sessionShort', { index: s.index })}</span>
                      <span className="hidden sm:inline">{getSessionDisplayTitle(s)}</span>
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                      {t('runner.minutesShort', { count: s.durationMinutes })}
                    </div>
                  </div>
                ))}
              </div>
              <div className="text-[11px] sm:text-xs text-slate-600 dark:text-slate-300 tabular-nums leading-relaxed">
                <Trans
                  ns="jlpt"
                  i18nKey="runner.passRuleSummary"
                  values={{ score: exam.passScore }}
                  components={{ bold: <strong className="text-slate-800 dark:text-slate-100" /> }}
                />
                <span className="hidden sm:inline">
                  {' '}· {spec.scoringSections.map((sc) => `${t(`sections.${sc.id}`, sc.titleVi)} ≥ ${sc.cutoffScore}/${sc.maxScore}`).join(' · ')}
                </span>
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-slate-200/90 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-900 p-3 sm:p-4 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-200">{t('runner.skillLabel')}</label>
                  <select
                    value={practiceCategory}
                    onChange={(e) => {
                      setPracticeCategory(e.target.value as any);
                      setPracticeMondaiId('all');
                    }}
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#131c2e] text-xs sm:text-sm"
                  >
                    <option value="all">{t('runner.allQuestionsOption', { count: exam.questions.length })}</option>
                    <option value="vocab">{t('categories.vocab')}</option>
                    <option value="grammar">{t('categories.grammar')}</option>
                    <option value="reading">{t('categories.reading')}</option>
                    <option value="listening">{t('categories.listening')}</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-200">{t('runner.mondaiLabel')}</label>
                  <select
                    value={practiceMondaiId}
                    onChange={(e) => setPracticeMondaiId(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#131c2e] text-xs sm:text-sm"
                  >
                    <option value="all">{t('runner.allMondaiOption')}</option>
                    {exam.mondaiList
                      .filter(
                        (m) =>
                          (practiceCategory === 'all' || m.scoringCategory === practiceCategory) &&
                          exam.questions.some((q) => q.mondaiId === m.id)
                      )
                      .map((m) => (
                        <option key={m.id} value={m.id}>
                          {t('runner.sessionShort', { index: m.sessionIndex })} · {m.code} — {getMondaiDisplayTitle(m)}
                        </option>
                      ))}
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-4 pt-0.5">
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={instantCheck}
                    onChange={(e) => setInstantCheck(e.target.checked)}
                    className="rounded border-slate-300 dark:border-slate-600 text-teal-700 dark:text-teal-400 focus:ring-teal-600"
                  />
                  <span>{t('runner.instantCheck')}</span>
                </label>

                <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={practiceFurigana}
                    onChange={(e) => setPracticeFurigana(e.target.checked)}
                    className="rounded border-slate-300 dark:border-slate-600 text-teal-700 dark:text-teal-400 focus:ring-teal-600"
                  />
                  <span>{t('runner.furigana')}</span>
                </label>
              </div>
            </div>
          )}

          <div className="flex items-center justify-end pt-1">
            <button
              type="button"
              onClick={() => handleStartExam(false)}
              disabled={selectedRunMode === 'practice' && filteredPracticeCount === 0}
              className="w-full sm:w-auto justify-center min-h-[44px] px-6 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:opacity-50 text-white text-sm font-bold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap shadow-sm"
            >
              <Play className="w-4 h-4 shrink-0" />
              <span>
                {selectedRunMode === 'real_exam'
                  ? t('runner.startSession1', { minutes: exam.sessions[0]?.durationMinutes || 30 })
                  : t('runner.startPracticeCount', { count: filteredPracticeCount })}
              </span>
            </button>
          </div>
        </section>
      </div>
    );
  }

  // ===================== PHASE 2: ACTIVE EXAM ROOM =====================
  const activeSession = exam.sessions.find((s) => s.index === draft?.currentSessionIndex);
  const remainingSec =
    draft && draft.runMode === 'real_exam'
      ? draft.sessionRemainingSeconds[draft.currentSessionIndex] ?? 0
      : 0;

  const isHideStemListening =
    draft?.runMode === 'real_exam' && Boolean(currentMondaiDef?.hideStemDuringAudio);
  const isInstantRevealed =
    draft?.runMode === 'practice' &&
    Boolean(draft.practiceFilter?.instantCheck) &&
    currentQuestion &&
    instantRevealedIds[currentQuestion.id];

  const isSplitReading = Boolean(currentQuestion?.passageText && !isHideStemListening);

  const answeredInActiveCount = activeQuestions.filter(
    (q) => draft?.answers[q.id] !== undefined
  ).length;

  const showFurigana =
    draft?.runMode === 'practice'
      ? draft.practiceFilter?.showFurigana ?? true
      : true;

  const hasScratchpadNote = Boolean(
    currentQuestion && draft?.scratchpadNotes[currentQuestion.id]?.trim()
  );

  const isCorrectInstant =
    Boolean(isInstantRevealed) &&
    currentQuestion !== null &&
    draft?.answers[currentQuestion.id] === currentQuestion.correctIndex;

  const sessionPos = draft
    ? exam.sessions.findIndex((s) => s.index === draft.currentSessionIndex)
    : -1;
  const currentSessionNum =
    sessionPos >= 0 ? sessionPos + 1 : draft?.currentSessionIndex || 1;

  return (
    <div className="fixed inset-0 z-30 h-[100dvh] w-full flex flex-col bg-slate-50 dark:bg-slate-900 overflow-hidden">
      {/* 1. COMPACT FIXED TOP BAR (~52px) */}
      <header className="shrink-0 h-[52px] bg-white dark:bg-[#131c2e] border-b border-slate-200 dark:border-slate-700/80 px-3 sm:px-5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
          <span className="font-extrabold text-xs sm:text-sm text-teal-800 dark:text-teal-300 shrink-0">
            {exam.level}
          </span>

          {draft?.runMode === 'real_exam' && (
            <>
              <span className="text-slate-300 dark:text-slate-600 shrink-0">·</span>
              <span className="text-xs font-bold text-slate-700 dark:text-slate-200 tabular-nums whitespace-nowrap shrink-0">
                {t('runner.sessionHeader', { current: currentSessionNum, total: exam.sessions.length })}
              </span>
            </>
          )}

          <span className="text-slate-300 dark:text-slate-600 hidden md:inline shrink-0">·</span>
          <h1 className="hidden md:block text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100 truncate max-w-[260px] lg:max-w-sm">
            {getExamDisplayTitle(exam)}
          </h1>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {draft?.runMode === 'real_exam' && (
            <div
              className={`px-2.5 py-1.5 rounded-lg border text-xs font-black tabular-nums flex items-center gap-1.5 ${
                remainingSec <= 300
                  ? 'bg-rose-50 dark:bg-rose-950/45 border-rose-200 dark:border-rose-800/70 text-rose-700 dark:text-rose-400'
                  : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700/80 text-slate-900 dark:text-slate-100'
              }`}
            >
              <Clock className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400 shrink-0" />
              <span>{formatCountdown(remainingSec)}</span>
            </div>
          )}

          <button
            type="button"
            onClick={() => setIsNavigatorOpen(true)}
            className="min-h-[36px] px-2.5 sm:px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#131c2e] hover:bg-slate-50 dark:hover:bg-slate-800/70 text-xs font-bold text-slate-800 dark:text-slate-100 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap tabular-nums"
          >
            <LayoutGrid className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400 shrink-0" />
            <span className="hidden sm:inline">{t('runner.questionListBtn')}</span>
            <span>
              {answeredInActiveCount}/{activeQuestions.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setPendingConfirmAction({ type: 'save_and_exit' })}
            className="min-h-[36px] px-2.5 sm:px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#131c2e] hover:bg-slate-50 dark:hover:bg-slate-800/70 text-xs font-semibold text-slate-600 dark:text-slate-300 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            title={t('runner.saveAndExit')}
          >
            <Save className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden sm:inline">{t('runner.saveAndExit')}</span>
          </button>

          <button
            type="button"
            onClick={() => handleAdvanceOrSubmitSession(true)}
            className="min-h-[36px] px-3 sm:px-4 py-1.5 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold cursor-pointer whitespace-nowrap shadow-xs"
          >
            {draft?.runMode === 'real_exam' &&
            draft.currentSessionIndex < (exam.sessions[exam.sessions.length - 1]?.index || 1)
              ? t('runner.submitSession', { index: draft.currentSessionIndex })
              : t('runner.submitExam')}
          </button>
        </div>
      </header>

      {/* 2. FLEX-1 VIEWPORT-LOCKED QUESTION STAGE (NO OUTER SCROLL) */}
      <div className="flex-1 min-h-0 w-full px-3 sm:px-5 py-2 sm:py-3.5 flex flex-col overflow-hidden">
        {!currentQuestion ? (
          <div className="flex-1 bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200 dark:border-slate-700/80 p-8 flex flex-col items-center justify-center text-center space-y-3">
            <p className="text-sm text-slate-600 dark:text-slate-300">{t('runner.noQuestionsInSession')}</p>
            <button
              type="button"
              onClick={() => handleAdvanceOrSubmitSession(false)}
              className="px-4 py-2 rounded-xl bg-teal-700 text-white text-xs font-bold cursor-pointer"
            >
              {t('runner.nextStep')}
            </button>
          </div>
        ) : (
          <div className="flex-1 min-h-0 bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200 dark:border-slate-700/80 flex flex-col overflow-hidden shadow-2xs">
            {/* Question Header Strip */}
            <div className="shrink-0 px-3 sm:px-5 py-2 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 sm:gap-2 text-xs min-w-0">
                <span className="font-extrabold text-teal-800 dark:text-teal-300 tabular-nums shrink-0">
                  {t('runner.questionCounter', { current: currentQuestionIdx + 1, total: activeQuestions.length })}
                </span>
                <span className="text-slate-300 dark:text-slate-600 shrink-0">·</span>
                <span className="font-semibold text-slate-700 dark:text-slate-200 truncate">
                  {currentQuestion.mondaiCode}
                  {currentMondaiDef ? ` — ${getMondaiDisplayTitle(currentMondaiDef)}` : ''}
                </span>
                {activeSession && (
                  <>
                    <span className="text-slate-300 dark:text-slate-600 hidden md:inline shrink-0">·</span>
                    <span className="text-slate-500 dark:text-slate-400 hidden md:inline truncate">
                      {getSessionDisplayTitle(activeSession)}
                    </span>
                  </>
                )}
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {draft?.runMode === 'practice' && (
                  <button
                    type="button"
                    onClick={() =>
                      setDraft((prev) =>
                        prev
                          ? {
                              ...prev,
                              practiceFilter: {
                                ...prev.practiceFilter,
                                showFurigana: !(prev.practiceFilter?.showFurigana ?? true),
                              },
                            }
                          : prev
                      )
                    }
                    className={`min-h-[32px] px-2 sm:px-2.5 py-1 rounded-lg border text-[11px] sm:text-xs font-semibold cursor-pointer whitespace-nowrap ${
                      showFurigana
                        ? 'bg-teal-50 dark:bg-teal-950/60 border-teal-300 dark:border-teal-700/80 text-teal-800 dark:text-teal-300'
                        : 'bg-white dark:bg-[#131c2e] border-slate-200 dark:border-slate-700/80 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/70'
                    }`}
                  >
                    <span className="sm:hidden">{t('runner.rubyShort')}</span>
                    <span className="hidden sm:inline">
                      {t('runner.furiganaState', { state: showFurigana ? t('runner.on') : t('runner.off') })}
                    </span>
                  </button>
                )}

                {currentQuestion.scoringCategory === 'listening' && (
                  <button
                    type="button"
                    onClick={() => setIsScratchpadOpen((v) => !v)}
                    className={`min-h-[32px] px-2 sm:px-2.5 py-1 rounded-lg border text-[11px] sm:text-xs font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                      isScratchpadOpen || hasScratchpadNote
                        ? 'bg-teal-50 dark:bg-teal-950/60 border-teal-300 dark:border-teal-700/80 text-teal-800 dark:text-teal-300'
                        : 'bg-white dark:bg-[#131c2e] border-slate-200 dark:border-slate-700/80 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/70'
                    }`}
                  >
                    <FileText className="w-3.5 h-3.5 shrink-0" />
                    <span>{t('runner.scratchpadBtn')}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => handleToggleFlag(currentQuestion.id)}
                  className={`min-h-[32px] px-2 sm:px-2.5 py-1 rounded-lg border text-[11px] sm:text-xs font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                    draft?.flaggedQuestionIds.includes(currentQuestion.id)
                      ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-700/80 text-amber-800 dark:text-amber-300'
                      : 'bg-white dark:bg-[#131c2e] border-slate-200 dark:border-slate-700/80 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/70'
                  }`}
                >
                  <Flag className="w-3.5 h-3.5 shrink-0" />
                  <span className="hidden sm:inline">
                    {draft?.flaggedQuestionIds.includes(currentQuestion.id)
                      ? t('runner.flagged')
                      : t('runner.flag')}
                  </span>
                </button>
              </div>
            </div>

            {/* Inner Stage: Fits inside remaining height */}
            <div className="flex-1 min-h-0 flex flex-col p-3 sm:p-5 gap-2.5 sm:gap-3.5 overflow-hidden">
              {currentQuestion.scoringCategory === 'listening' && (
                <div className="shrink-0">
                  <JlptAudioPlayer
                    question={currentQuestion}
                    runMode={draft?.runMode || 'real_exam'}
                    playCount={draft?.audioPlayCounts[currentQuestion.id] || 0}
                    onIncrementPlayCount={handleIncrementAudioCount}
                    compact
                  />
                </div>
              )}

              <div
                className={
                  isSplitReading
                    ? 'flex-1 min-h-0 flex flex-col lg:grid lg:grid-cols-12 gap-2.5 sm:gap-5 overflow-hidden'
                    : 'flex-1 min-h-0 flex flex-col justify-between gap-2 sm:gap-3 overflow-hidden'
                }
              >
                {/* READING PASSAGE PANE (Only this area scrolls internally) */}
                {isSplitReading && (
                  <div className="lg:col-span-6 h-[35%] min-h-[100px] lg:h-full rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/80 dark:bg-slate-900 p-3 sm:p-4 overflow-y-auto overscroll-contain space-y-1.5 shrink-0 lg:shrink">
                    <div className="text-xs font-bold text-teal-800 dark:text-teal-300 flex items-center gap-1.5 sticky top-0 bg-slate-50/95 dark:bg-slate-900 pb-1">
                      <BookOpen className="w-3.5 h-3.5 shrink-0" />
                      <JlptRichText
                        text={currentQuestion.passageTitle || t('runner.readingPassageFallback')}
                        showFurigana={showFurigana}
                      />
                    </div>
                    <div className="text-[13px] sm:text-sm text-slate-800 dark:text-slate-100 whitespace-pre-line leading-relaxed sm:leading-loose">
                      <JlptRichText
                        text={currentQuestion.passageText}
                        showFurigana={showFurigana}
                      />
                    </div>
                  </div>
                )}

                {/* QUESTION STEM + OPTIONS COLUMN */}
                <div
                  className={
                    isSplitReading
                      ? 'lg:col-span-6 flex-1 min-h-0 lg:h-full flex flex-col justify-between gap-2 sm:gap-3 overflow-y-auto overscroll-contain'
                      : 'flex-1 min-h-0 flex flex-col justify-between gap-2 sm:gap-3 overflow-y-auto overscroll-contain'
                  }
                >
                  {/* Illustration + Stem */}
                  <div className="shrink-0 space-y-1.5 sm:space-y-2">
                    {currentQuestion.imageUrl && (
                      <JlptSpeakerImage
                        imageUrl={currentQuestion.imageUrl}
                        speakerArrow={currentQuestion.speakerArrow}
                        maxHeightClass="max-h-[16dvh] sm:max-h-[25dvh]"
                        enableZoom
                      />
                    )}

                    {isHideStemListening ? (
                      <div className="rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50 dark:bg-slate-900 px-3 py-2 flex items-center justify-between gap-2">
                        <div className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-200">
                          <EyeOff className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400 shrink-0" />
                          <span>{t('runner.listenAndChoose', { code: currentQuestion.mondaiCode })}</span>
                        </div>
                        <span className="text-[11px] text-slate-500 dark:text-slate-400">
                          {t('runner.chooseRange', { count: currentQuestion.options.length })}
                        </span>
                      </div>
                    ) : (
                      <div className="space-y-0.5">
                        <div className="text-sm sm:text-lg font-bold text-slate-900 dark:text-slate-100 whitespace-pre-line leading-snug sm:leading-relaxed">
                          <JlptRichText
                            text={currentQuestion.prompt}
                            showFurigana={showFurigana}
                          />
                        </div>
                        {currentQuestion.promptSub && (
                          <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400">
                            {currentQuestion.promptSub}
                          </p>
                        )}
                      </div>
                    )}
                  </div>

                  {/* All 3/4 Options Always Visible in Single Frame */}
                  <div className="flex-1 min-h-0 flex flex-col justify-center gap-1.5 sm:gap-2.5">
                    {currentQuestion.options.map((optText, idx) => {
                      const isSelected = draft?.answers[currentQuestion.id] === idx;
                      const isCorrectOpt = idx === currentQuestion.correctIndex;

                      let btnStyle =
                        'border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#131c2e] hover:border-teal-400 hover:bg-teal-50/30 dark:hover:bg-teal-950/60 text-slate-800 dark:text-slate-100';
                      if (isInstantRevealed) {
                        if (isCorrectOpt) {
                          btnStyle = 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-900 dark:text-emerald-200 font-bold';
                        } else if (isSelected && !isCorrectOpt) {
                          btnStyle = 'border-rose-400 bg-rose-50 dark:bg-rose-950/45 text-rose-900 dark:text-rose-200';
                        }
                      } else if (isSelected) {
                        btnStyle =
                          'border-teal-700 bg-teal-50 dark:bg-teal-950/60 text-teal-950 dark:text-teal-100 font-bold ring-1 ring-teal-700/20';
                      }

                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => handleSelectOption(currentQuestion.id, idx)}
                          className={`w-full min-h-[42px] sm:min-h-[48px] text-left px-3 sm:px-4 py-2 sm:py-2.5 rounded-xl border transition-colors cursor-pointer flex items-center justify-between gap-2.5 ${btnStyle}`}
                        >
                          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                            <span
                              className={`w-6 h-6 sm:w-7 sm:h-7 rounded-lg flex items-center justify-center text-xs font-extrabold tabular-nums shrink-0 ${
                                isSelected
                                  ? 'bg-teal-700 text-white'
                                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
                              }`}
                            >
                              {idx + 1}
                            </span>
                            <span className="text-[13px] sm:text-[15px] leading-snug">
                              {isHideStemListening ? (
                                t('runner.optionLabel', { num: idx + 1 })
                              ) : (
                                <JlptRichText text={optText} showFurigana={showFurigana} />
                              )}
                            </span>
                          </div>
                          {isSelected && (
                            <CheckCircle2 className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0" />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {/* Compact Instant Check Bar (Practice Mode only — never expands page height) */}
                  {isInstantRevealed && (
                    <div
                      className={`shrink-0 rounded-xl border px-3 py-2 flex items-center justify-between gap-2 text-xs ${
                        isCorrectInstant
                          ? 'border-emerald-200 dark:border-emerald-800/70 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-900 dark:text-emerald-200'
                          : 'border-rose-200 dark:border-rose-800/70 bg-rose-50 dark:bg-rose-950/45 text-rose-900 dark:text-rose-200'
                      }`}
                    >
                      <span className="font-bold truncate">
                        {isCorrectInstant
                          ? t('runner.correct')
                          : t('runner.incorrectWithAnswer', { answer: currentQuestion.correctIndex + 1 })}
                      </span>
                      {((!isEn && (currentQuestion.explanation || currentQuestion.trapNote)) ||
                        currentQuestion.script) && (
                        <button
                          type="button"
                          onClick={() => setIsExplanationOpen(true)}
                          className="px-2.5 py-1 rounded-lg bg-white dark:bg-[#131c2e] border border-slate-200 dark:border-slate-700/80 text-slate-800 dark:text-slate-100 font-semibold hover:bg-slate-50 dark:hover:bg-slate-800/70 cursor-pointer whitespace-nowrap shrink-0"
                        >
                          {isEn && currentQuestion.script
                            ? t('runner.viewScript')
                            : t('runner.viewExplanation')}
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 3. FIXED BOTTOM NAVIGATION BAR (~54px) */}
      <footer className="shrink-0 h-[54px] bg-white dark:bg-[#131c2e] border-t border-slate-200 dark:border-slate-700/80 px-3 sm:px-6 flex items-center justify-between gap-3">
        <button
          type="button"
          disabled={currentQuestionIdx <= 0}
          onClick={() => setCurrentQuestionIdx((i) => Math.max(0, i - 1))}
          className="min-h-[40px] px-3.5 sm:px-4 rounded-xl border border-slate-200 dark:border-slate-700/80 hover:bg-slate-50 dark:hover:bg-slate-800/70 disabled:opacity-40 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>{t('runner.prevQuestion')}</span>
        </button>

        <span className="text-xs font-bold text-slate-600 dark:text-slate-300 tabular-nums">
          {activeQuestions.length > 0
            ? `${currentQuestionIdx + 1} / ${activeQuestions.length}`
            : '0 / 0'}
        </span>

        <button
          type="button"
          disabled={currentQuestionIdx >= activeQuestions.length - 1}
          onClick={() =>
            setCurrentQuestionIdx((i) => Math.min(activeQuestions.length - 1, i + 1))
          }
          className="min-h-[40px] px-3.5 sm:px-4 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:opacity-40 text-white text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
        >
          <span>{t('runner.nextQuestion')}</span>
          <ChevronRight className="w-4 h-4" />
        </button>
      </footer>

      {/* FLOATING SCRATCHPAD OVERLAY */}
      {isScratchpadOpen && currentQuestion?.scoringCategory === 'listening' && (
        <div className="fixed z-40 bottom-[62px] left-2.5 right-2.5 sm:left-auto sm:right-6 sm:w-[400px]">
          <JlptScratchpad
            value={draft?.scratchpadNotes[currentQuestion.id] || ''}
            onChange={(txt) =>
              setDraft((prev) =>
                prev
                  ? {
                      ...prev,
                      scratchpadNotes: {
                        ...prev.scratchpadNotes,
                        [currentQuestion.id]: txt,
                      },
                    }
                  : prev
              )
            }
            onClose={() => setIsScratchpadOpen(false)}
          />
        </div>
      )}

      {/* QUESTION NAVIGATOR SLIDE-OVER DRAWER */}
      {isNavigatorOpen && (
        <div
          onClick={() => setIsNavigatorOpen(false)}
          className="fixed inset-0 z-40 bg-slate-900/35 backdrop-blur-[1px] flex justify-end"
        >
          <aside
            onClick={(e) => e.stopPropagation()}
            className="h-full w-full max-w-xs sm:max-w-sm bg-white dark:bg-[#131c2e] border-l border-slate-200 dark:border-slate-700/80 shadow-2xl flex flex-col"
          >
            <div className="px-4 py-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">{t('runner.navigatorTitle')}</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  {t('runner.navigatorSub', {
                    label:
                      draft?.runMode === 'real_exam' && activeSession
                        ? getSessionDisplayTitle(activeSession)
                        : t('runner.practiceLabel'),
                    answered: answeredInActiveCount,
                    total: activeQuestions.length,
                  })}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsNavigatorOpen(false)}
                className="w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-700/80 hover:bg-slate-50 dark:hover:bg-slate-800/70 text-slate-600 dark:text-slate-300 flex items-center justify-center cursor-pointer"
                aria-label={t('runner.closeNavigatorAria')}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4">
              <div className="grid grid-cols-5 gap-2">
                {activeQuestions.map((q, idx) => {
                  const isCurrent = idx === currentQuestionIdx;
                  const isAnswered = draft?.answers[q.id] !== undefined;
                  const isFlagged = draft?.flaggedQuestionIds.includes(q.id);

                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => {
                        setCurrentQuestionIdx(idx);
                        setIsNavigatorOpen(false);
                      }}
                      className={`relative h-10 rounded-xl border text-xs font-bold tabular-nums transition-colors cursor-pointer ${
                        isCurrent
                          ? 'bg-teal-700 text-white border-teal-700 ring-2 ring-teal-700/20'
                          : isAnswered
                          ? 'bg-teal-50 dark:bg-teal-950/60 border-teal-300 dark:border-teal-700/80 text-teal-900 dark:text-teal-200'
                          : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700/80 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      {idx + 1}
                      {isFlagged && (
                        <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-amber-500 border border-white" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="px-4 py-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-4 text-xs text-slate-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-teal-700 inline-block" /> {t('runner.legendCurrent')}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-teal-50 dark:bg-teal-950/60 border border-teal-300 dark:border-teal-700/80 inline-block" />{' '}
                {t('runner.legendAnswered')}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500 inline-block" /> {t('runner.legendFlagged')}
              </span>
            </div>
          </aside>
        </div>
      )}

      {/* PRACTICE EXPLANATION MODAL */}
      {isExplanationOpen && isInstantRevealed && currentQuestion && (
        <div
          onClick={() => setIsExplanationOpen(false)}
          className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-[1px] flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-lg max-h-[80dvh] bg-white dark:bg-[#131c2e] rounded-t-2xl sm:rounded-2xl border border-slate-200 dark:border-slate-700/80 shadow-2xl flex flex-col overflow-hidden"
          >
            <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
                {isEn
                  ? t('runner.scriptTitle', { answer: currentQuestion.correctIndex + 1 })
                  : t('runner.explanationTitle', { answer: currentQuestion.correctIndex + 1 })}
              </span>
              <button
                type="button"
                onClick={() => setIsExplanationOpen(false)}
                className="w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-700/80 hover:bg-slate-50 dark:hover:bg-slate-800/70 text-slate-600 dark:text-slate-300 flex items-center justify-center cursor-pointer"
                aria-label={t('runner.closeExplanationAria')}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-3 text-xs sm:text-sm">
              {!isEn && currentQuestion.trapNote && (
                <p className="text-amber-900 dark:text-amber-200 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 rounded-xl p-3">
                  <strong>{t('runner.trapLabel')}</strong>{' '}
                  <JlptRichText text={currentQuestion.trapNote} showFurigana={showFurigana} />
                </p>
              )}
              {!isEn && currentQuestion.explanation && (
                <div className="text-slate-800 dark:text-slate-100 whitespace-pre-line leading-relaxed">
                  <JlptRichText text={currentQuestion.explanation} showFurigana={showFurigana} />
                </div>
              )}
              {currentQuestion.script && (
                <div className="text-slate-700 dark:text-slate-200 whitespace-pre-line pt-2 border-t border-slate-100 dark:border-slate-800 leading-relaxed">
                  <strong>{t('runner.scriptLabel')}</strong>
                  {'\n'}
                  <JlptRichText text={currentQuestion.script} showFurigana={showFurigana} />
                </div>
              )}
            </div>
          </div>
        </div>
      )}
      {/* IN-APP SESSION ADVANCE / SUBMIT CONFIRMATION MODAL */}
      {pendingConfirmAction && (
        <div
          onClick={() => setPendingConfirmAction(null)}
          className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-[1px] flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200 dark:border-slate-700/80 p-5 shadow-2xl space-y-4"
          >
            <div className="space-y-1.5">
              <h3 className="text-base font-extrabold text-slate-900 dark:text-slate-100">
                {pendingConfirmAction.type === 'advance_session'
                  ? t('runner.confirmAdvanceTitle', { index: pendingConfirmAction.nextSessionIndex })
                  : pendingConfirmAction.type === 'save_and_exit'
                  ? t('runner.confirmSaveTitle')
                  : t('runner.confirmSubmitTitle')}
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {pendingConfirmAction.type === 'advance_session'
                  ? t('runner.confirmAdvanceBody', {
                      answered: answeredInActiveCount,
                      total: activeQuestions.length,
                      current: currentSessionNum,
                      nextTitle: pendingConfirmAction.nextSessionTitle,
                    })
                  : pendingConfirmAction.type === 'save_and_exit'
                  ? t('runner.confirmSaveBody')
                  : t('runner.confirmSubmitBody', {
                      answered: answeredInActiveCount,
                      total: activeQuestions.length,
                    })}
              </p>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setPendingConfirmAction(null)}
                className="min-h-[40px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#131c2e] hover:bg-slate-50 dark:hover:bg-slate-800/70 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 cursor-pointer whitespace-nowrap"
              >
                {t('runner.keepWorking')}
              </button>
              <button
                type="button"
                onClick={async () => {
                  if (pendingConfirmAction.type === 'advance_session') {
                    executeAdvanceSession(pendingConfirmAction.nextSessionIndex);
                  } else if (pendingConfirmAction.type === 'save_and_exit') {
                    if (draft) {
                      await saveJlptDraft({
                        ...draft,
                        updatedAt: new Date().toISOString(),
                      });
                    }
                    setPendingConfirmAction(null);
                    navigate(toLocalePath('/luyen-thi'));
                  } else if (draft) {
                    setPendingConfirmAction(null);
                    void submitExamFinal(draft);
                  }
                }}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs sm:text-sm font-bold cursor-pointer whitespace-nowrap shadow-xs"
              >
                {pendingConfirmAction.type === 'advance_session'
                  ? t('runner.proceedSessionBtn', { index: pendingConfirmAction.nextSessionIndex })
                  : pendingConfirmAction.type === 'save_and_exit'
                  ? t('runner.saveAndExit')
                  : t('runner.submitExam')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
