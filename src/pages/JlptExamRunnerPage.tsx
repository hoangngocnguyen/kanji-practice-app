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
} from 'lucide-react';
import { JLPT_LEVEL_SPECS, getScoringCategoryLabelVi } from '../data/jlptExamTemplates';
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
  const { examId } = useParams<{ examId: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [exam, setExam] = useState<JlptExamPackage | null>(null);
  const [dataSource, setDataSource] = useState<'server' | 'offline' | 'builtin'>('builtin');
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
  const startedTimestampRef = useRef<number>(Date.now());

  const attemptIdParam = searchParams.get('attemptId');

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
        setDataSource(detailRes.source);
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
        setErrorMsg(err?.message || 'Không thể tải dữ liệu đề thi.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [examId, attemptIdParam]);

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
          practiceScopeLabel = m ? `Luyện ${m.code} (${m.titleVi})` : 'Luyện theo Mondai';
        } else if (cat && cat !== 'all') {
          practiceScopeLabel = `Luyện kỹ năng: ${getScoringCategoryLabelVi(cat)}`;
        } else {
          practiceScopeLabel = 'Luyện tập tự do (Tất cả)';
        }
      }

      const spentTotal = Math.max(
        1,
        Math.round((Date.now() - new Date(finalDraft.startedAt).getTime()) / 1000)
      );

      const attempt: JlptAttemptRecord = {
        id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        examId: exam.id,
        examTitle: exam.title,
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
    [exam]
  );

  const handleAdvanceOrSubmitSession = useCallback(
    (confirmPrompt = true) => {
      if (!exam || !draft) return;

      if (draft.runMode === 'practice') {
        if (
          confirmPrompt &&
          !window.confirm('Bạn muốn nộp bài và xem bảng điểm + giải thích ngay bây giờ?')
        ) {
          return;
        }
        void submitExamFinal(draft);
        return;
      }

      const sessionIndices = exam.sessions.map((s) => s.index);
      const currentPos = sessionIndices.indexOf(draft.currentSessionIndex);
      const isLastSession = currentPos === -1 || currentPos >= sessionIndices.length - 1;

      if (isLastSession) {
        if (
          confirmPrompt &&
          !window.confirm(
            'Đây là Ca thi cuối cùng. Nộp bài để chấm điểm chuẩn JLPT và mở đáp án chi tiết?'
          )
        ) {
          return;
        }
        void submitExamFinal(draft);
        return;
      }

      const nextSessionIndex = sessionIndices[currentPos + 1];
      const nextSession = exam.sessions.find((s) => s.index === nextSessionIndex);
      if (
        confirmPrompt &&
        !window.confirm(
          `Chốt Ca ${draft.currentSessionIndex} và chuyển sang "${nextSession?.titleVi}"? (Sau khi chuyển ca, không thể quay lại sửa Ca trước theo đúng quy chế JLPT).`
        )
      ) {
        return;
      }

      setDraft((prev) =>
        prev
          ? {
              ...prev,
              lockedSessionIndices: Array.from(
                new Set([...prev.lockedSessionIndices, prev.currentSessionIndex])
              ),
              currentSessionIndex: nextSessionIndex,
            }
          : prev
      );
      setCurrentQuestionIdx(0);
    },
    [exam, draft, submitExamFinal]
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

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto bg-white rounded-3xl border border-slate-200 p-12 text-center text-sm text-slate-500">
        Đang chuẩn bị phòng thi JLPT...
      </div>
    );
  }

  if (errorMsg || !exam) {
    return (
      <div className="max-w-2xl mx-auto bg-white rounded-3xl border border-slate-200 p-8 text-center space-y-4">
        <div className="text-lg font-bold text-slate-900">Không tải được đề thi</div>
        <p className="text-sm text-slate-600">{errorMsg || 'Đề thi không tồn tại.'}</p>
        <button
          type="button"
          onClick={() => navigate('/luyen-thi')}
          className="px-4 py-2 rounded-xl bg-teal-700 text-white text-xs font-bold cursor-pointer"
        >
          Quay về thư viện đề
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
        onBackToLibrary={() => navigate('/luyen-thi')}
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
      <div className="max-w-5xl mx-auto space-y-6 pb-12">
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => navigate('/luyen-thi')}
            className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-xs sm:text-sm font-semibold text-slate-700 inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Thư viện đề thi</span>
          </button>

          {!isOfflineReady && (
            <button
              type="button"
              onClick={handleDownloadOfflineNow}
              disabled={isDownloadingOffline}
              className="px-3.5 py-2 rounded-xl bg-white hover:bg-teal-50 border border-slate-200 hover:border-teal-300 text-xs font-semibold text-teal-800 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Download className="w-4 h-4" />
              <span>{isDownloadingOffline ? 'Đang tải về máy...' : 'Tải gói đề về máy (Offline)'}</span>
            </button>
          )}
        </div>

        <section className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-xs space-y-6">
          <div className="space-y-2 border-b border-slate-100 pb-5">
            <div className="text-xs font-bold text-teal-700">
              {exam.level} · {exam.sessions.length} ca thi · {exam.totalMinutes} phút · {exam.questions.length} câu hỏi · Nguồn: {dataSource === 'offline' ? 'Đã lưu Offline' : dataSource === 'builtin' ? 'Đề mẫu chuẩn' : 'Máy chủ'}
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">{exam.title}</h1>
            {exam.subtitle && <p className="text-sm text-slate-600">{exam.subtitle}</p>}
          </div>

          {/* Resume banner if existing local draft */}
          {draft && (
            <div className="rounded-2xl border border-teal-300 bg-teal-50/80 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-0.5">
                <div className="text-sm font-bold text-teal-900">
                  Bạn có bài làm đang dở trên thiết bị này
                </div>
                <div className="text-xs text-teal-800 tabular-nums">
                  {draft.runMode === 'real_exam'
                    ? `Đang ở Ca ${draft.currentSessionIndex} · Đã trả lời ${Object.keys(draft.answers).length}/${exam.questions.length} câu`
                    : `Chế độ luyện tập · Đã trả lời ${Object.keys(draft.answers).length} câu`}
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleStartExam(true)}
                className="px-4 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
              >
                <Play className="w-4 h-4" />
                <span>Tiếp tục bài làm dở</span>
              </button>
            </div>
          )}

          {/* Mode Selection */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <button
              type="button"
              onClick={() => setSelectedRunMode('real_exam')}
              className={`text-left p-5 rounded-2xl border transition-all cursor-pointer space-y-2.5 ${
                selectedRunMode === 'real_exam'
                  ? 'border-teal-600 bg-teal-50/50 ring-2 ring-teal-600/15'
                  : 'border-slate-200 bg-white hover:border-slate-300'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-base font-extrabold text-slate-900">
                  Thi thật chuẩn theo Ca ({exam.sessions.length} ca)
                </span>
                <Lock className="w-4 h-4 text-teal-700 shrink-0" />
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Đếm ngược đúng từng Ca thi ({exam.sessions.map((s) => `${s.durationMinutes}p`).join(' + ')}). Khóa Ca trước khi chuyển Ca, băng Nghe hiểu chỉ phát 1 lượt và ẩn đề ở Mondai 3 / Ứng đáp nhanh.
              </p>
            </button>

            <button
              type="button"
              onClick={() => setSelectedRunMode('practice')}
              className={`text-left p-5 rounded-2xl border transition-all cursor-pointer space-y-2.5 ${
                selectedRunMode === 'practice'
                  ? 'border-teal-600 bg-teal-50/50 ring-2 ring-teal-600/15'
                  : 'border-slate-200 bg-white hover:border-slate-300'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-base font-extrabold text-slate-900">
                  Luyện tập linh hoạt theo Kỹ năng / Mondai
                </span>
                <SlidersHorizontal className="w-4 h-4 text-teal-700 shrink-0" />
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Chọn riêng Từ vựng, Ngữ pháp, Đọc hiểu hoặc từng Mondai Nghe hiểu; tự do tua lại audio và xem đáp án ngay từng câu.
              </p>
            </button>
          </div>

          {selectedRunMode === 'real_exam' ? (
            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Cấu trúc Ca thi &amp; Đầu điểm chấm chính thức JLPT {exam.level}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {exam.sessions.map((s) => (
                  <div key={s.index} className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-1">
                    <div className="text-xs font-bold text-teal-800">{s.titleVi}</div>
                    <div className="text-xs text-slate-500 tabular-nums">{s.durationMinutes} phút</div>
                    <div className="text-[11px] text-slate-500 leading-relaxed">{s.description}</div>
                  </div>
                ))}
              </div>
              <div className="text-xs text-slate-600">
                Quy chuẩn chấm điểm {exam.level}:{' '}
                {spec.scoringSections.map((sc) => `${sc.titleVi} (${sc.maxScore}đ · liệt <${sc.cutoffScore}đ)`).join(' · ')}. Tổng đỗ ≥ {exam.passScore}/180đ.
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700">Chọn kỹ năng luyện</label>
                  <select
                    value={practiceCategory}
                    onChange={(e) => {
                      setPracticeCategory(e.target.value as any);
                      setPracticeMondaiId('all');
                    }}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm"
                  >
                    <option value="all">Tất cả kỹ năng ({exam.questions.length} câu)</option>
                    <option value="vocab">Từ vựng</option>
                    <option value="grammar">Ngữ pháp</option>
                    <option value="reading">Đọc hiểu</option>
                    <option value="listening">Nghe hiểu</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700">Lọc riêng Mondai</label>
                  <select
                    value={practiceMondaiId}
                    onChange={(e) => setPracticeMondaiId(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm"
                  >
                    <option value="all">Mọi Mondai trong kỹ năng đã chọn</option>
                    {exam.mondaiList
                      .filter(
                        (m) =>
                          (practiceCategory === 'all' || m.scoringCategory === practiceCategory) &&
                          exam.questions.some((q) => q.mondaiId === m.id)
                      )
                      .map((m) => (
                        <option key={m.id} value={m.id}>
                          Ca {m.sessionIndex} · {m.code} — {m.titleVi}
                        </option>
                      ))}
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-5">
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={instantCheck}
                    onChange={(e) => setInstantCheck(e.target.checked)}
                    className="rounded border-slate-300 text-teal-700 focus:ring-teal-600"
                  />
                  <span>Kiểm tra đáp án &amp; giải thích ngay sau khi chọn</span>
                </label>

                <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={practiceFurigana}
                    onChange={(e) => setPracticeFurigana(e.target.checked)}
                    className="rounded border-slate-300 text-teal-700 focus:ring-teal-600"
                  />
                  <span>Hiển thị Furigana (nếu câu có sẵn)</span>
                </label>
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => handleStartExam(false)}
              disabled={selectedRunMode === 'practice' && filteredPracticeCount === 0}
              className="min-h-[46px] px-6 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:opacity-50 text-white text-sm font-bold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap shadow-sm"
            >
              <Play className="w-4 h-4" />
              <span>
                {selectedRunMode === 'real_exam'
                  ? `Bắt đầu Ca 1 (${exam.sessions[0]?.durationMinutes || 30} phút)`
                  : `Bắt đầu luyện (${filteredPracticeCount} câu)`}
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

  return (
    <div className="max-w-7xl mx-auto space-y-4 pb-12">
      {/* Top Exam Control Strip */}
      <header className="bg-white rounded-2xl border border-slate-200 px-4 py-3 flex flex-col lg:flex-row lg:items-center justify-between gap-3 shadow-2xs">
        <div className="flex flex-wrap items-center gap-2.5 min-w-0">
          <span className="font-extrabold text-sm text-teal-800 shrink-0">{exam.level}</span>
          <span className="text-slate-300">·</span>
          <h1 className="text-sm font-bold text-slate-900 truncate max-w-md">{exam.title}</h1>
        </div>

        {/* Session Stepper in Real Exam Mode */}
        {draft?.runMode === 'real_exam' && (
          <div className="flex items-center gap-1.5 overflow-x-auto">
            {exam.sessions.map((s) => {
              const isCurrent = s.index === draft.currentSessionIndex;
              const isLocked = draft.lockedSessionIndices.includes(s.index);
              return (
                <div
                  key={s.index}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold whitespace-nowrap flex items-center gap-1.5 border ${
                    isCurrent
                      ? 'bg-teal-700 text-white border-teal-700'
                      : isLocked
                      ? 'bg-slate-100 text-slate-400 border-slate-200'
                      : 'bg-white text-slate-600 border-slate-200'
                  }`}
                >
                  {isLocked && <Lock className="w-3 h-3" />}
                  <span>Ca {s.index}</span>
                </div>
              );
            })}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between lg:justify-end gap-2.5 shrink-0">
          {draft?.runMode === 'real_exam' && (
            <div
              className={`px-3 py-1.5 rounded-xl border text-xs sm:text-sm font-black tabular-nums flex items-center gap-1.5 ${
                remainingSec <= 300
                  ? 'bg-rose-50 border-rose-200 text-rose-700'
                  : 'bg-slate-50 border-slate-200 text-slate-900'
              }`}
            >
              <Clock className="w-4 h-4 text-teal-700" />
              <span>{formatCountdown(remainingSec)}</span>
            </div>
          )}

          <button
            type="button"
            onClick={() => navigate('/luyen-thi')}
            className="px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-600 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Lưu nháp &amp; Thoát</span>
          </button>

          <button
            type="button"
            onClick={() => handleAdvanceOrSubmitSession(true)}
            className="px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs sm:text-sm font-bold cursor-pointer whitespace-nowrap shadow-xs"
          >
            {draft?.runMode === 'real_exam' &&
            draft.currentSessionIndex < (exam.sessions[exam.sessions.length - 1]?.index || 1)
              ? `Nộp Ca ${draft.currentSessionIndex} & Sang Ca sau`
              : 'Nộp bài & Chấm điểm'}
          </button>
        </div>
      </header>

      {/* Main 65% / 35% Workspace */}
      {!currentQuestion ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-10 text-center space-y-3">
          <p className="text-sm text-slate-600">
            Ca thi này chưa có câu hỏi nào. Bạn có thể chuyển sang Ca tiếp theo hoặc nộp bài.
          </p>
          <button
            type="button"
            onClick={() => handleAdvanceOrSubmitSession(false)}
            className="px-4 py-2 rounded-xl bg-teal-700 text-white text-xs font-bold cursor-pointer"
          >
            Chuyển tiếp
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* LEFT STAGE (~68%) */}
          <div className="lg:col-span-8 space-y-4">
            <div className="bg-white rounded-3xl border border-slate-200 p-5 sm:p-6 space-y-5 shadow-2xs">
              {/* Question Header */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3.5">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-extrabold text-teal-800 tabular-nums">
                    Câu {currentQuestionIdx + 1}/{activeQuestions.length}
                  </span>
                  <span className="text-slate-300">·</span>
                  <span className="font-bold text-slate-800">
                    {currentQuestion.mondaiCode} — {currentMondaiDef?.titleVi || ''}
                  </span>
                  {activeSession && (
                    <>
                      <span className="text-slate-300">·</span>
                      <span className="text-slate-500">{activeSession.titleVi}</span>
                    </>
                  )}
                </div>

                <div className="flex items-center gap-2">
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
                      className={`px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer whitespace-nowrap ${
                        showFurigana
                          ? 'bg-teal-50 border-teal-300 text-teal-800'
                          : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      Furigana: {showFurigana ? 'Bật' : 'Tắt'}
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => handleToggleFlag(currentQuestion.id)}
                    className={`px-3 py-1.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                      draft?.flaggedQuestionIds.includes(currentQuestion.id)
                        ? 'bg-amber-50 border-amber-300 text-amber-800'
                        : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <Flag className="w-3.5 h-3.5" />
                    <span>
                      {draft?.flaggedQuestionIds.includes(currentQuestion.id)
                        ? 'Đã gắn cờ'
                        : 'Đánh dấu xem lại'}
                    </span>
                  </button>
                </div>
              </div>

              {/* Audio Player for Listening Questions */}
              {currentQuestion.scoringCategory === 'listening' && (
                <JlptAudioPlayer
                  question={currentQuestion}
                  runMode={draft?.runMode || 'real_exam'}
                  playCount={draft?.audioPlayCounts[currentQuestion.id] || 0}
                  onIncrementPlayCount={handleIncrementAudioCount}
                />
              )}

              {/* Split-pane Reading OR Standard Question Stage */}
              <div
                className={
                  isSplitReading ? 'grid grid-cols-1 md:grid-cols-2 gap-5 items-start' : 'space-y-5'
                }
              >
                {isSplitReading && (
                  <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 max-h-[540px] overflow-y-auto space-y-2">
                    <div className="text-xs font-bold text-teal-800 flex items-center gap-1.5">
                      <BookOpen className="w-4 h-4" />
                      <JlptRichText
                        text={currentQuestion.passageTitle || 'Đoạn văn Đọc hiểu'}
                        showFurigana={showFurigana}
                      />
                    </div>
                    <div className="text-sm text-slate-800 whitespace-pre-line leading-loose">
                      <JlptRichText
                        text={currentQuestion.passageText}
                        showFurigana={showFurigana}
                      />
                    </div>
                  </div>
                )}

                <div className="space-y-4">
                  {/* Illustration + Speaker Arrow (Mondai 1 Q1 / Mondai 4) */}
                  {currentQuestion.imageUrl && (
                    <JlptSpeakerImage
                      imageUrl={currentQuestion.imageUrl}
                      speakerArrow={currentQuestion.speakerArrow}
                    />
                  )}

                  {/* Question Stem or Hidden-Stem Listening Notice */}
                  {isHideStemListening ? (
                    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5 space-y-2 text-center">
                      <div className="inline-flex items-center gap-2 text-xs font-bold text-slate-700">
                        <EyeOff className="w-4 h-4 text-teal-700" />
                        <span>
                          Dạng {currentQuestion.mondaiCode} ẩn chữ khi thi thật
                        </span>
                      </div>
                      <p className="text-xs text-slate-500">
                        Nghe audio, ghi chú nhanh vào Giấy nháp bên dưới và chọn 1 / 2 / 3{currentQuestion.options.length === 4 ? ' / 4' : ''}.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      <div className="text-base sm:text-lg font-bold text-slate-900 whitespace-pre-line leading-relaxed">
                        <JlptRichText
                          text={currentQuestion.prompt}
                          showFurigana={showFurigana}
                        />
                      </div>
                      {currentQuestion.promptSub && (
                        <p className="text-xs text-slate-500">{currentQuestion.promptSub}</p>
                      )}
                    </div>
                  )}

                  {/* Answer Choices (Hidden labels during hidden-stem real exam, crisp 1..3/4 cards otherwise) */}
                  <div className="space-y-2.5">
                    {currentQuestion.options.map((optText, idx) => {
                      const isSelected = draft?.answers[currentQuestion.id] === idx;
                      const isCorrectOpt = idx === currentQuestion.correctIndex;

                      let btnStyle =
                        'border-slate-200 bg-white hover:border-teal-400 hover:bg-teal-50/30 text-slate-800';
                      if (isInstantRevealed) {
                        if (isCorrectOpt) {
                          btnStyle = 'border-emerald-500 bg-emerald-50 text-emerald-900 font-bold';
                        } else if (isSelected && !isCorrectOpt) {
                          btnStyle = 'border-rose-400 bg-rose-50 text-rose-900';
                        }
                      } else if (isSelected) {
                        btnStyle = 'border-teal-700 bg-teal-50 text-teal-950 font-bold ring-2 ring-teal-700/15';
                      }

                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => handleSelectOption(currentQuestion.id, idx)}
                          className={`w-full text-left px-4 py-3.5 rounded-2xl border transition-all cursor-pointer flex items-center justify-between gap-3 ${btnStyle}`}
                        >
                          <div className="flex items-start gap-3">
                            <span
                              className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-extrabold tabular-nums shrink-0 ${
                                isSelected
                                  ? 'bg-teal-700 text-white'
                                  : 'bg-slate-100 text-slate-700'
                              }`}
                            >
                              {idx + 1}
                            </span>
                            <span className="text-sm sm:text-base leading-relaxed pt-0.5">
                              {isHideStemListening ? (
                                `Lựa chọn ${idx + 1} (Nghe trên băng)`
                              ) : (
                                <JlptRichText text={optText} showFurigana={showFurigana} />
                              )}
                            </span>
                          </div>
                          {isSelected && <CheckCircle2 className="w-4 h-4 text-teal-700 shrink-0" />}
                        </button>
                      );
                    })}
                  </div>

                  {/* Instant Check Explanation Panel (Practice Mode only) */}
                  {isInstantRevealed && (
                    <div className="rounded-2xl border border-teal-200 bg-teal-50/70 p-4 space-y-2 text-xs sm:text-sm">
                      <div className="font-bold text-teal-900">
                        Đáp án đúng: Lựa chọn {currentQuestion.correctIndex + 1}
                      </div>
                      {currentQuestion.trapNote && (
                        <p className="text-amber-900">
                          <strong>Bẫy cần chú ý:</strong>{' '}
                          <JlptRichText
                            text={currentQuestion.trapNote}
                            showFurigana={showFurigana}
                          />
                        </p>
                      )}
                      {currentQuestion.explanation && (
                        <div className="text-slate-800 whitespace-pre-line">
                          <JlptRichText
                            text={currentQuestion.explanation}
                            showFurigana={showFurigana}
                          />
                        </div>
                      )}
                      {currentQuestion.script && (
                        <div className="text-slate-700 whitespace-pre-line pt-1 border-t border-teal-200/70">
                          <strong>Script:</strong> {'\n'}
                          <JlptRichText
                            text={currentQuestion.script}
                            showFurigana={showFurigana}
                          />
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Scratchpad for Hidden-Stem or Listening */}
              {currentQuestion.scoringCategory === 'listening' && (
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
                />
              )}

              {/* Bottom Prev / Next Controls */}
              <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                <button
                  type="button"
                  disabled={currentQuestionIdx <= 0}
                  onClick={() => setCurrentQuestionIdx((i) => Math.max(0, i - 1))}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 disabled:opacity-40 text-xs sm:text-sm font-semibold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span>Câu trước</span>
                </button>

                <button
                  type="button"
                  disabled={currentQuestionIdx >= activeQuestions.length - 1}
                  onClick={() =>
                    setCurrentQuestionIdx((i) => Math.min(activeQuestions.length - 1, i + 1))
                  }
                  className="px-4 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:opacity-40 text-white text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <span>Câu tiếp theo</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {/* RIGHT NAVIGATOR RAIL (~32%) */}
          <aside className="lg:col-span-4 space-y-4">
            <div className="bg-white rounded-3xl border border-slate-200 p-5 space-y-4 shadow-2xs lg:sticky lg:top-6">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <h2 className="text-sm font-bold text-slate-900">Bảng câu hỏi</h2>
                  <p className="text-xs text-slate-500">
                    {draft?.runMode === 'real_exam'
                      ? activeSession?.titleVi
                      : 'Danh sách câu luyện tập'}
                  </p>
                </div>
                <span className="text-xs font-extrabold text-teal-800 tabular-nums">
                  {answeredInActiveCount}/{activeQuestions.length} đã chọn
                </span>
              </div>

              <div className="grid grid-cols-5 gap-2">
                {activeQuestions.map((q, idx) => {
                  const isCurrent = idx === currentQuestionIdx;
                  const isAnswered = draft?.answers[q.id] !== undefined;
                  const isFlagged = draft?.flaggedQuestionIds.includes(q.id);

                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => setCurrentQuestionIdx(idx)}
                      className={`relative h-10 rounded-xl border text-xs font-bold tabular-nums transition-all cursor-pointer ${
                        isCurrent
                          ? 'bg-teal-700 text-white border-teal-700 ring-2 ring-teal-700/20'
                          : isAnswered
                          ? 'bg-teal-50 border-teal-300 text-teal-900'
                          : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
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

              <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center gap-3 text-[11px] text-slate-500">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded bg-teal-700 inline-block" /> Đang làm
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded bg-teal-50 border border-teal-300 inline-block" /> Đã chọn
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-500 inline-block" /> Gắn cờ
                </span>
              </div>

              {currentMondaiDef?.characteristicNote && (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-1">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Lưu ý dạng bài {currentMondaiDef.code}
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {currentMondaiDef.characteristicNote}
                  </p>
                </div>
              )}
            </div>
          </aside>
        </div>
      )}
    </div>
  );
};
