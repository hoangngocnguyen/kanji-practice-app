import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Plus,
  Save,
  Trash2,
  Upload,
  // [DISABLED] Wand2,
  // [DISABLED] Volume2,
  Copy,
  Check,
  Image as ImageIcon,
  AlertCircle,
  CheckCircle2,
  FileJson,
  X,
  Send,
  Eye,
  Pencil,
  BookOpen,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  createExamScaffoldFromLevel,
  getJlptScopedPromptTemplate,
  JLPT_LEVEL_SPECS,
  JlptImportScope,
  JlptPromptMode,
  parseJlptScopedBulkImport,
} from '../data/jlptExamTemplates';
import {
  deleteJlptExamAdmin,
  fetchJlptExamDetail,
  fetchJlptExamList,
  saveJlptExamAdmin,
} from '../services/jlptExamService';
import { getSupabaseAccessToken } from '../utils/supabaseClient';
import {
  JlptArrowDirection,
  JlptExamPackage,
  JlptExamSummary,
  JlptLevel,
  JlptQuestion,
} from '../types/jlptExam';
import { JlptSpeakerImage } from '../components/jlpt/JlptSpeakerImage';
import { JlptRichText } from '../components/jlpt/JlptRichText';

const LEVELS: JlptLevel[] = ['N5', 'N4', 'N3', 'N2', 'N1'];

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Không đọc được tệp đã chọn.'));
    reader.readAsDataURL(file);
  });
}

export const JlptAdminPage: React.FC = () => {
  const navigate = useNavigate();
  const { user, profile, openAuthModal } = useAuth();

  const [examList, setExamList] = useState<JlptExamSummary[]>([]);
  const [serverIsAdmin, setServerIsAdmin] = useState(false);
  const [loadingList, setLoadingList] = useState(true);

  const [editingExam, setEditingExam] = useState<JlptExamPackage | null>(null);
  const [isNewExam, setIsNewExam] = useState(false);
  const [workbenchMode, setWorkbenchMode] = useState<'editor' | 'preview'>('editor');
  const [selectedMondaiId, setSelectedMondaiId] = useState<string>('');
  const [selectedQuestionId, setSelectedQuestionId] = useState<string>('');

  // Admin Preview & Inline Quick Edit states
  const [previewSessionFilter, setPreviewSessionFilter] = useState<number | 'all'>('all');
  const [previewFurigana, setPreviewFurigana] = useState(true);
  const [quickEditQuestionId, setQuickEditQuestionId] = useState<string | null>(null);

  const [newLevelChoice, setNewLevelChoice] = useState<JlptLevel>('N3');
  const [saving, setSaving] = useState(false);
  const [statusBanner, setStatusBanner] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  // Unified Import + Prompt modal
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [importScope, setImportScope] = useState<JlptImportScope>('mondai');
  const [importSessionIdx, setImportSessionIdx] = useState<number>(1);
  const [promptMode, setPromptMode] = useState<JlptPromptMode>('extract');
  const [importReplaceExisting, setImportReplaceExisting] = useState(false);
  const [importText, setImportText] = useState('');
  const [copiedPrompt, setCopiedPrompt] = useState(false);

  // Media upload / AI Draft states
  const [aiBusy, setAiBusy] = useState<string | null>(null);
  // [DISABLED] const [aiTopicHint, setAiTopicHint] = useState('');
  // [DISABLED] const [aiDraftCount, setAiDraftCount] = useState(3);

  const isAdmin =
    serverIsAdmin ||
    profile?.role === 'admin' ||
    Boolean(user?.email && user.email.toLowerCase().includes('admin'));

  const refreshExams = useCallback(async () => {
    setLoadingList(true);
    try {
      const res = await fetchJlptExamList();
      setExamList(res.exams);
      setServerIsAdmin(res.isAdmin);
    } finally {
      setLoadingList(false);
    }
  }, []);

  useEffect(() => {
    void refreshExams();
  }, [refreshExams, user?.id]);

  const showToast = (type: 'success' | 'error', text: string) => {
    setStatusBanner({ type, text });
    window.setTimeout(() => setStatusBanner(null), 4500);
  };

  const handleCreateFromLevel = (level: JlptLevel) => {
    const scaffold = createExamScaffoldFromLevel(level);
    setEditingExam(scaffold);
    setIsNewExam(true);
    setWorkbenchMode('editor');
    setSelectedMondaiId(scaffold.mondaiList[0]?.id || '');
    setSelectedQuestionId('');
  };

  const handleOpenExamEditor = async (examId: string) => {
    try {
      const { exam } = await fetchJlptExamDetail(examId);
      const clone: JlptExamPackage = JSON.parse(JSON.stringify(exam));
      if (clone.isBuiltinSample) {
        clone.id = `jlpt-${clone.level.toLowerCase()}-${Date.now()}`;
        clone.title = `${clone.title} (Bản sao)`;
        clone.isBuiltinSample = false;
        clone.status = 'draft';
        setIsNewExam(true);
      } else {
        setIsNewExam(false);
      }
      setEditingExam(clone);
      setWorkbenchMode('editor');
      setSelectedMondaiId(clone.mondaiList[0]?.id || '');
      setSelectedQuestionId(clone.questions[0]?.id || '');
    } catch (err: any) {
      showToast('error', err?.message || 'Không thể mở đề thi.');
    }
  };

  const activeMondai = useMemo(() => {
    if (!editingExam) return null;
    return (
      editingExam.mondaiList.find((m) => m.id === selectedMondaiId) ||
      editingExam.mondaiList[0] ||
      null
    );
  }, [editingExam, selectedMondaiId]);

  const questionsInActiveMondai = useMemo(() => {
    if (!editingExam || !activeMondai) return [];
    return editingExam.questions.filter((q) => q.mondaiId === activeMondai.id);
  }, [editingExam, activeMondai]);

  const activeQuestion = useMemo(() => {
    if (!editingExam) return null;
    return (
      editingExam.questions.find((q) => q.id === selectedQuestionId) ||
      questionsInActiveMondai[0] ||
      null
    );
  }, [editingExam, selectedQuestionId, questionsInActiveMondai]);

  const updateQuestionField = (
    questionId: string,
    updater: (q: JlptQuestion) => JlptQuestion
  ) => {
    setEditingExam((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        questions: prev.questions.map((q) => (q.id === questionId ? updater(q) : q)),
      };
    });
  };

  const handleAddEmptyQuestion = () => {
    if (!editingExam || !activeMondai) return;
    const newId = `q-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const newQ: JlptQuestion = {
      id: newId,
      sessionIndex: activeMondai.sessionIndex,
      mondaiId: activeMondai.id,
      mondaiCode: activeMondai.code,
      orderInExam: editingExam.questions.length + 1,
      scoringCategory: activeMondai.scoringCategory,
      prompt: '',
      preReadSeconds: activeMondai.preReadSeconds,
      options: Array.from({ length: activeMondai.choiceCount }, (_, i) => `Lựa chọn ${i + 1}`),
      correctIndex: 0,
      weight: activeMondai.defaultWeight || 1,
    };
    setEditingExam((prev) =>
      prev ? { ...prev, questions: [...prev.questions, newQ] } : prev
    );
    setSelectedQuestionId(newId);
  };

  const handleDeleteQuestion = (questionId: string) => {
    if (!editingExam) return;
    setEditingExam((prev) => {
      if (!prev) return prev;
      const filtered = prev.questions
        .filter((q) => q.id !== questionId)
        .map((q, idx) => ({ ...q, orderInExam: idx + 1 }));
      return { ...prev, questions: filtered };
    });
    if (selectedQuestionId === questionId) {
      setSelectedQuestionId('');
    }
    if (quickEditQuestionId === questionId) {
      setQuickEditQuestionId(null);
    }
  };

  const openUnifiedImport = (scope: JlptImportScope) => {
    setImportScope(scope);
    if (activeMondai) {
      setImportSessionIdx(activeMondai.sessionIndex);
    }
    setCopiedPrompt(false);
    setIsImportOpen(true);
  };

  const generatedPromptPreview = useMemo(() => {
    if (!editingExam) return '';
    return getJlptScopedPromptTemplate({
      level: editingExam.level,
      scope: importScope,
      mode: promptMode,
      mondai: activeMondai,
      sessionIndex: importSessionIdx,
      count: activeMondai?.defaultQuestionCount || 5,
    });
  }, [editingExam, importScope, promptMode, activeMondai, importSessionIdx]);

  const importPreview = useMemo(() => {
    if (!editingExam || !importText.trim()) return null;
    return parseJlptScopedBulkImport(
      importText,
      editingExam,
      importScope,
      activeMondai,
      importSessionIdx,
      (editingExam.questions.length || 0) + 1
    );
  }, [importText, editingExam, importScope, activeMondai, importSessionIdx]);

  const handleConfirmImport = () => {
    if (!editingExam || !importPreview || importPreview.questions.length === 0) return;

    setEditingExam((prev) => {
      if (!prev) return prev;
      let baseQuestions = prev.questions;

      if (importReplaceExisting) {
        if (importScope === 'mondai' && activeMondai) {
          baseQuestions = prev.questions.filter((q) => q.mondaiId !== activeMondai.id);
        } else if (importScope === 'session') {
          baseQuestions = prev.questions.filter((q) => q.sessionIndex !== importSessionIdx);
        } else if (importScope === 'exam') {
          baseQuestions = [];
        }
      }

      const combined = [...baseQuestions, ...importPreview.questions].map((q, idx) => ({
        ...q,
        orderInExam: idx + 1,
      }));
      return { ...prev, questions: combined };
    });

    const firstImported = importPreview.questions[0];
    if (firstImported) {
      setSelectedMondaiId(firstImported.mondaiId);
      setSelectedQuestionId(firstImported.id);
    }
    setIsImportOpen(false);
    setImportText('');
    setWorkbenchMode('preview');
    setPreviewSessionFilter(importScope === 'session' ? importSessionIdx : 'all');
    showToast(
      'success',
      `Đã nạp ${importPreview.questions.length} câu hỏi. Bạn có thể kiểm tra và sửa nhanh ngay bên dưới.`
    );
  };

  const handleCopyPromptTemplate = async () => {
    if (!generatedPromptPreview) return;
    await navigator.clipboard.writeText(generatedPromptPreview).catch(() => {});
    setCopiedPrompt(true);
    window.setTimeout(() => setCopiedPrompt(false), 2200);
  };

  const handleSaveExam = async (publishNow?: boolean) => {
    if (!editingExam) return;
    setSaving(true);
    try {
      const payload: JlptExamPackage = {
        ...editingExam,
        status:
          publishNow === true
            ? 'published'
            : publishNow === false
            ? 'draft'
            : editingExam.status,
        questions: editingExam.questions.map((q, idx) => ({
          ...q,
          orderInExam: idx + 1,
        })),
      };
      const saved = await saveJlptExamAdmin(payload, isNewExam);
      setEditingExam(saved);
      setIsNewExam(false);
      await refreshExams();
      showToast(
        'success',
        saved.status === 'published'
          ? 'Đã xuất bản đề thi JLPT lên máy chủ!'
          : 'Đã lưu bản nháp đề thi.'
      );
    } catch (err: any) {
      showToast('error', err?.message || 'Không thể lưu đề thi.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteExam = async (examId: string) => {
    if (!window.confirm('Bạn có chắc chắn muốn xóa đề thi này khỏi máy chủ?')) return;
    try {
      await deleteJlptExamAdmin(examId);
      if (editingExam?.id === examId) setEditingExam(null);
      await refreshExams();
      showToast('success', 'Đã xóa đề thi.');
    } catch (err: any) {
      showToast('error', err?.message || 'Không thể xóa đề thi.');
    }
  };

  const handleUploadMedia = async (
    questionId: string,
    file: File,
    kind: 'image' | 'audio'
  ) => {
    const token = await getSupabaseAccessToken();
    if (!token) {
      showToast('error', 'Vui lòng đăng nhập lại tài khoản Admin.');
      return;
    }
    setAiBusy(`upload-${kind}`);
    try {
      const dataBase64 = await fileToBase64(file);
      const res = await fetch('/api/jlpt-media', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          fileName: file.name,
          mimeType: file.type,
          dataBase64,
          folder: editingExam?.id || 'general',
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.url) {
        throw new Error(data?.error || 'Không thể tải tệp lên kho lưu trữ.');
      }
      updateQuestionField(questionId, (q) => ({
        ...q,
        ...(kind === 'image' ? { imageUrl: data.url } : { audioUrl: data.url }),
      }));
      showToast('success', kind === 'image' ? 'Đã tải ảnh lên Storage.' : 'Đã tải audio lên Storage.');
    } catch (err: any) {
      showToast('error', err?.message || 'Tải tệp thất bại.');
    } finally {
      setAiBusy(null);
    }
  };

  /* [DISABLED FOR VERCEL HOBBY <= 12 FUNCTIONS] Server route moved to api/_disabled/jlpt-ai.ts
  const handleAiGenerateQuestions = async () => {
    if (!editingExam || !activeMondai) return;
    const token = await getSupabaseAccessToken();
    if (!token) return;

    setAiBusy('questions');
    try {
      const res = await fetch('/api/jlpt-ai', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          action: 'generate_questions',
          level: editingExam.level,
          mondaiCode: activeMondai.code,
          mondaiTitleVi: activeMondai.titleVi,
          characteristicNote: activeMondai.characteristicNote,
          scoringCategory: activeMondai.scoringCategory,
          choiceCount: activeMondai.choiceCount,
          count: aiDraftCount,
          topicHint: aiTopicHint,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !Array.isArray(data.questions)) {
        throw new Error(data?.error || 'AI không tạo được câu hỏi.');
      }
      const created: JlptQuestion[] = data.questions.map((item: any, idx: number) => ({
        id: `q-ai-${Date.now()}-${idx}`,
        sessionIndex: activeMondai.sessionIndex,
        mondaiId: activeMondai.id,
        mondaiCode: activeMondai.code,
        orderInExam: editingExam.questions.length + idx + 1,
        scoringCategory: activeMondai.scoringCategory,
        prompt: item.prompt,
        promptSub: item.promptSub,
        passageTitle: item.passageTitle,
        passageText: item.passageText,
        preReadSeconds: activeMondai.preReadSeconds,
        options: item.options,
        correctIndex: item.correctIndex,
        weight: activeMondai.defaultWeight || 1,
        script: item.script,
        trapNote: item.trapNote,
        explanation: item.explanation,
      }));
      setEditingExam((prev) =>
        prev ? { ...prev, questions: [...prev.questions, ...created] } : prev
      );
      if (created[0]) setSelectedQuestionId(created[0].id);
      showToast('success', `Đã tạo ${created.length} câu hỏi chuẩn ${activeMondai.code}.`);
    } catch (err: any) {
      showToast('error', err?.message || 'Lỗi tạo câu hỏi AI.');
    } finally {
      setAiBusy(null);
    }
  };

  const handleAiGenerateExplanation = async (q: JlptQuestion) => {
    if (!editingExam) return;
    const token = await getSupabaseAccessToken();
    if (!token) return;

    setAiBusy('explain');
    try {
      const res = await fetch('/api/jlpt-ai', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          action: 'generate_explanation',
          level: editingExam.level,
          mondaiCode: q.mondaiCode,
          question: q,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || 'Không tạo được lời giải.');
      updateQuestionField(q.id, (prev) => ({
        ...prev,
        trapNote: data.trapNote || prev.trapNote,
        explanation: data.explanation || prev.explanation,
      }));
      showToast('success', 'Đã viết xong phân tích bẫy và lời giải thích.');
    } catch (err: any) {
      showToast('error', err?.message || 'Lỗi tạo lời giải AI.');
    } finally {
      setAiBusy(null);
    }
  };

  const handleAiGenerateAudio = async (q: JlptQuestion) => {
    const token = await getSupabaseAccessToken();
    if (!token) return;
    if (!q.script?.trim()) {
      showToast('error', 'Hãy nhập Script tiếng Nhật trước khi bấm tạo giọng đọc AI.');
      return;
    }

    setAiBusy('audio');
    try {
      const res = await fetch('/api/jlpt-ai', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          action: 'generate_audio',
          script: q.script,
          voiceMode: 'auto',
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.audioUrl) {
        throw new Error(data?.error || 'Không tạo được âm thanh AI.');
      }
      updateQuestionField(q.id, (prev) => ({
        ...prev,
        audioUrl: data.audioUrl,
      }));
      showToast(
        'success',
        data.storedInCloud
          ? 'Đã tạo giọng đọc Nhật AI và lưu lên kho Storage.'
          : 'Đã tạo file WAV giọng đọc Nhật AI cho câu hỏi.'
      );
    } catch (err: any) {
      showToast('error', err?.message || 'Lỗi tạo giọng đọc AI.');
    } finally {
      setAiBusy(null);
    }
  };
  */

  if (!user) {
    return (
      <div className="max-w-xl mx-auto bg-white dark:bg-[#131c2e] rounded-3xl border border-slate-200 dark:border-slate-700/80 p-8 text-center space-y-4">
        <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">Khu vực Quản trị Đề thi JLPT</h1>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Vui lòng đăng nhập bằng tài khoản Quản trị viên (Admin) để tạo, import hoặc xuất bản đề thi JLPT.
        </p>
        <div className="flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/luyen-thi')}
            className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700/80 text-xs font-semibold cursor-pointer"
          >
            Về thư viện đề
          </button>
          <button
            type="button"
            onClick={() => openAuthModal('login')}
            className="px-4 py-2 rounded-xl bg-teal-700 text-white text-xs font-bold cursor-pointer"
          >
            Đăng nhập ngay
          </button>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="max-w-xl mx-auto bg-white dark:bg-[#131c2e] rounded-3xl border border-slate-200 dark:border-slate-700/80 p-8 text-center space-y-4">
        <AlertCircle className="w-8 h-8 text-amber-600 mx-auto" />
        <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">Không có quyền Admin</h1>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Tài khoản hiện tại ({user.email}) chỉ có quyền học viên.
        </p>
        <button
          type="button"
          onClick={() => navigate('/luyen-thi')}
          className="px-4 py-2 rounded-xl bg-teal-700 text-white text-xs font-bold cursor-pointer"
        >
          Về thư viện đề thi
        </button>
      </div>
    );
  }

  // ===================== EXAM DASHBOARD (NO EXAM SELECTED) =====================
  if (!editingExam) {
    return (
      <div className="w-full space-y-6 pb-12">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => navigate('/luyen-thi')}
            className="px-3.5 py-2 rounded-xl bg-white dark:bg-[#131c2e] hover:bg-slate-50 dark:hover:bg-slate-800/70 border border-slate-200 dark:border-slate-700/80 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-2 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Về thư viện đề thi</span>
          </button>
        </div>

        <section className="bg-white dark:bg-[#131c2e] rounded-3xl border border-slate-200 dark:border-slate-700/80 p-6 sm:p-8 space-y-5 shadow-xs">
          <div className="space-y-1">
            <h1 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100">
              Quản trị Đề thi JLPT (N5 – N1)
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Chọn cấp độ để dựng tự động khung Ca thi, Mondai và bảng điểm chuẩn JLPT.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 p-4 rounded-2xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-900">
            <span className="text-xs font-bold text-slate-700 dark:text-slate-200">Cấp độ đề mới:</span>
            <div className="flex flex-wrap items-center gap-1.5">
              {LEVELS.map((lv) => (
                <button
                  key={lv}
                  type="button"
                  onClick={() => setNewLevelChoice(lv)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                    newLevelChoice === lv
                      ? 'bg-teal-700 text-white'
                      : 'bg-white dark:bg-[#131c2e] border border-slate-200 dark:border-slate-700/80 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/70'
                  }`}
                >
                  {lv}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => handleCreateFromLevel(newLevelChoice)}
              className="ml-auto px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>Tạo bộ đề {newLevelChoice} mới</span>
            </button>
          </div>

          <div className="text-xs text-slate-600 dark:text-slate-300">
            Khung <strong>{newLevelChoice}</strong>:{' '}
            {JLPT_LEVEL_SPECS[newLevelChoice].sessions.length} ca thi (
            {JLPT_LEVEL_SPECS[newLevelChoice].sessions
              .map((s) => `${s.titleVi} ${s.durationMinutes}p`)
              .join(' · ')}
            ) · {JLPT_LEVEL_SPECS[newLevelChoice].listeningMondaiCount} Mondai Nghe · Điểm đỗ ≥{' '}
            {JLPT_LEVEL_SPECS[newLevelChoice].totalPassScore}/180.
          </div>
        </section>

        <section className="bg-white dark:bg-[#131c2e] rounded-3xl border border-slate-200 dark:border-slate-700/80 p-6 space-y-4 shadow-xs">
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">Danh sách đề hiện có</h2>
          {loadingList ? (
            <div className="py-8 text-center text-xs text-slate-500 dark:text-slate-400">Đang tải danh sách...</div>
          ) : (
            <div className="space-y-3">
              {examList.map((ex) => (
                <div
                  key={ex.id}
                  className="p-4 rounded-2xl border border-slate-200 dark:border-slate-700/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-xs">
                      <span className="font-extrabold text-teal-800 dark:text-teal-300">{ex.level}</span>
                      <span>·</span>
                      <span
                        className={`font-bold ${
                          ex.status === 'published' ? 'text-emerald-700 dark:text-emerald-400' : 'text-amber-700'
                        }`}
                      >
                        {ex.status === 'published' ? 'Đã xuất bản' : 'Bản nháp'}
                      </span>
                      <span>·</span>
                      <span className="tabular-nums text-slate-500 dark:text-slate-400">
                        {ex.questionCount} câu · v{ex.version}
                      </span>
                    </div>
                    <div className="font-bold text-slate-900 dark:text-slate-100">{ex.title}</div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleOpenExamEditor(ex.id)}
                      className="px-3.5 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold cursor-pointer whitespace-nowrap"
                    >
                      {ex.isBuiltinSample ? 'Nhân bản để sửa' : 'Chỉnh sửa'}
                    </button>
                    {!ex.isBuiltinSample && (
                      <button
                        type="button"
                        onClick={() => handleDeleteExam(ex.id)}
                        className="p-2 rounded-xl border border-slate-200 dark:border-slate-700/80 hover:border-rose-300 text-slate-500 dark:text-slate-400 hover:text-rose-600 cursor-pointer"
                        title="Xóa đề"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    );
  }

  // ===================== ACTIVE EXAM WORKBENCH =====================
  return (
    <div className="w-full space-y-5 pb-12">
      {/* Top Workbench Header (non-sticky to avoid clipping metadata strip) */}
      <div className="bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200 dark:border-slate-700/80 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 shadow-2xs">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => setEditingExam(null)}
            className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700/80 hover:bg-slate-50 dark:hover:bg-slate-800/70 text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Danh sách</span>
          </button>
          <div className="min-w-0">
            <div className="text-xs font-bold text-teal-800 dark:text-teal-300">
              {editingExam.level} · {editingExam.status === 'published' ? 'Đã xuất bản' : 'Bản nháp'} · {editingExam.questions.length} câu
            </div>
            <div className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">{editingExam.title}</div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => openUnifiedImport('session')}
            className="px-3.5 py-2 rounded-xl bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/50 border border-teal-200 dark:border-teal-800/70 text-teal-900 dark:text-teal-200 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <FileJson className="w-4 h-4 text-teal-700 dark:text-teal-400" />
            <span>Import cả Ca / Cả đề</span>
          </button>

          <button
            type="button"
            disabled={saving}
            onClick={() => handleSaveExam(false)}
            className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700/80 hover:bg-slate-50 dark:hover:bg-slate-800/70 text-xs font-bold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Save className="w-4 h-4" />
            <span>Lưu bản nháp</span>
          </button>

          <button
            type="button"
            disabled={saving}
            onClick={() => handleSaveExam(true)}
            className="px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shadow-xs"
          >
            <Send className="w-4 h-4" />
            <span>{saving ? 'Đang lưu...' : 'Xuất bản cho mọi người thi'}</span>
          </button>
        </div>
      </div>

      {statusBanner && (
        <div
          className={`px-4 py-3 rounded-2xl border text-xs font-semibold flex items-center gap-2 ${
            statusBanner.type === 'success'
              ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800/70 text-emerald-900 dark:text-emerald-200'
              : 'bg-rose-50 dark:bg-rose-950/45 border-rose-200 dark:border-rose-800/70 text-rose-900 dark:text-rose-200'
          }`}
        >
          {statusBanner.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{statusBanner.text}</span>
        </div>
      )}

      {/* Exam Metadata Strip */}
      <section className="bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200 dark:border-slate-700/80 p-5 grid grid-cols-1 md:grid-cols-12 gap-4">
        <div className="md:col-span-5 space-y-1">
          <label className="text-xs font-bold text-slate-700 dark:text-slate-200">Tiêu đề đề thi</label>
          <input
            type="text"
            value={editingExam.title}
            onChange={(e) =>
              setEditingExam((prev) => (prev ? { ...prev, title: e.target.value } : prev))
            }
            className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700/80 text-sm"
          />
        </div>
        <div className="md:col-span-5 space-y-1">
          <label className="text-xs font-bold text-slate-700 dark:text-slate-200">Mô tả ngắn</label>
          <input
            type="text"
            value={editingExam.subtitle || ''}
            onChange={(e) =>
              setEditingExam((prev) => (prev ? { ...prev, subtitle: e.target.value } : prev))
            }
            className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700/80 text-sm"
          />
        </div>
        <div className="md:col-span-2 space-y-1">
          <label className="text-xs font-bold text-slate-700 dark:text-slate-200">Loại đề</label>
          <select
            value={editingExam.kind}
            onChange={(e) =>
              setEditingExam((prev) =>
                prev ? { ...prev, kind: e.target.value as any } : prev
              )
            }
            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700/80 text-sm bg-white dark:bg-[#131c2e]"
          >
            <option value="full_mock">Thi thử trọn bộ</option>
            <option value="skill_practice">Luyện kỹ năng lẻ</option>
          </select>
        </div>
      </section>

      {/* Workbench Mode Switch: Soạn chi tiết & Media VS Xem trước & Sửa nhanh */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl border border-slate-200/70 dark:border-slate-700/80">
          <button
            type="button"
            onClick={() => setWorkbenchMode('editor')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors ${
              workbenchMode === 'editor'
                ? 'bg-white dark:bg-[#131c2e] text-teal-800 dark:text-teal-300 shadow-2xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Pencil className="w-3.5 h-3.5" />
            <span>Soạn chi tiết &amp; Media</span>
          </button>

          <button
            type="button"
            onClick={() => setWorkbenchMode('preview')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors ${
              workbenchMode === 'preview'
                ? 'bg-white dark:bg-[#131c2e] text-teal-800 dark:text-teal-300 shadow-2xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Xem trước &amp; Sửa nhanh ({editingExam.questions.length} câu)</span>
          </button>
        </div>

        <div className="text-xs text-slate-500 dark:text-slate-400">
          Cú pháp nhanh: <code className="bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">{'{漢字|かな}'}</code> và{' '}
          <code className="bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">[[gạch chân]]</code>
        </div>
      </div>

      {/* ===================== MODE 2: ADMIN PREVIEW & INLINE QUICK EDIT ===================== */}
      {workbenchMode === 'preview' ? (
        <section className="space-y-4">
          <div className="bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200 dark:border-slate-700/80 p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setPreviewSessionFilter('all')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap ${
                  previewSessionFilter === 'all'
                    ? 'bg-teal-700 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                Mọi Ca thi ({editingExam.questions.length})
              </button>
              {editingExam.sessions.map((s) => {
                const count = editingExam.questions.filter((q) => q.sessionIndex === s.index).length;
                return (
                  <button
                    key={s.index}
                    type="button"
                    onClick={() => setPreviewSessionFilter(s.index)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap ${
                      previewSessionFilter === s.index
                        ? 'bg-teal-700 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                    }`}
                  >
                    Ca {s.index} ({count})
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setPreviewFurigana((v) => !v)}
              className={`px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer whitespace-nowrap ${
                previewFurigana
                  ? 'bg-teal-50 dark:bg-teal-950/60 border-teal-300 dark:border-teal-700/80 text-teal-800 dark:text-teal-300'
                  : 'bg-white dark:bg-[#131c2e] border-slate-200 dark:border-slate-700/80 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/70'
              }`}
            >
              Furigana: {previewFurigana ? 'Bật' : 'Tắt'}
            </button>
          </div>

          {editingExam.questions.length === 0 ? (
            <div className="bg-white dark:bg-[#131c2e] rounded-3xl border border-slate-200 dark:border-slate-700/80 p-12 text-center space-y-3">
              <div className="text-sm font-bold text-slate-800 dark:text-slate-100">Đề thi chưa có câu hỏi nào</div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Bấm <strong>Import cả Ca / Cả đề</strong> để đổ hàng loạt JSON vào xem trước và chỉnh sửa nhanh.
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              {editingExam.mondaiList
                .filter(
                  (m) =>
                    (previewSessionFilter === 'all' || m.sessionIndex === previewSessionFilter) &&
                    editingExam.questions.some((q) => q.mondaiId === m.id)
                )
                .map((mondai) => {
                  const mQuestions = editingExam.questions.filter((q) => q.mondaiId === mondai.id);
                  return (
                    <div key={mondai.id} className="space-y-3">
                      <div className="flex items-center justify-between px-1">
                        <h3 className="text-sm font-extrabold text-teal-800 dark:text-teal-300">
                          Ca {mondai.sessionIndex} · {mondai.code} — {mondai.titleVi} ({mQuestions.length} câu)
                        </h3>
                      </div>

                      <div className="space-y-3">
                        {mQuestions.map((q, qIdx) => {
                          const isQuickEditing = quickEditQuestionId === q.id;
                          return (
                            <article
                              key={q.id}
                              className={`bg-white dark:bg-[#131c2e] rounded-2xl border p-5 space-y-4 transition-colors ${
                                isQuickEditing ? 'border-teal-500 ring-2 ring-teal-500/15' : 'border-slate-200 dark:border-slate-700/80'
                              }`}
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
                                <div className="flex items-center gap-2 text-xs">
                                  <span className="font-extrabold text-slate-900 dark:text-slate-100 tabular-nums">
                                    Câu {qIdx + 1}
                                  </span>
                                  <span className="text-slate-300 dark:text-slate-600">·</span>
                                  <span className="font-semibold text-teal-800 dark:text-teal-300">{mondai.code}</span>
                                </div>

                                <div className="flex items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setQuickEditQuestionId(isQuickEditing ? null : q.id)
                                    }
                                    className={`px-3 py-1 rounded-lg border text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                                      isQuickEditing
                                        ? 'bg-teal-700 text-white border-teal-700'
                                        : 'bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/50 border-teal-200 dark:border-teal-800/70 text-teal-800 dark:text-teal-300'
                                    }`}
                                  >
                                    {isQuickEditing ? (
                                      <>
                                        <Check className="w-3.5 h-3.5" />
                                        <span>Xong</span>
                                      </>
                                    ) : (
                                      <>
                                        <Pencil className="w-3.5 h-3.5" />
                                        <span>Sửa nhanh</span>
                                      </>
                                    )}
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => {
                                      setSelectedMondaiId(mondai.id);
                                      setSelectedQuestionId(q.id);
                                      setWorkbenchMode('editor');
                                    }}
                                    className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700/80 hover:bg-slate-50 dark:hover:bg-slate-800/70 text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer whitespace-nowrap"
                                  >
                                    Media / Chi tiết
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => handleDeleteQuestion(q.id)}
                                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 cursor-pointer"
                                    title="Xóa câu này"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>

                              {isQuickEditing ? (
                                /* INLINE QUICK EDIT FORM INSIDE PREVIEW CARD */
                                <div className="space-y-3">
                                  {(mondai.scoringCategory === 'reading' || mondai.hasSharedPassage || q.passageText) && (
                                    <div className="space-y-2 p-3 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-900">
                                      <input
                                        type="text"
                                        value={q.passageTitle || ''}
                                        onChange={(e) =>
                                          updateQuestionField(q.id, (prev) => ({
                                            ...prev,
                                            passageTitle: e.target.value,
                                          }))
                                        }
                                        placeholder="Tiêu đề đoạn văn..."
                                        className="w-full px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#131c2e] text-xs font-semibold"
                                      />
                                      <textarea
                                        rows={3}
                                        value={q.passageText || ''}
                                        onChange={(e) =>
                                          updateQuestionField(q.id, (prev) => ({
                                            ...prev,
                                            passageText: e.target.value,
                                          }))
                                        }
                                        placeholder="Đoạn văn đọc hiểu..."
                                        className="w-full px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#131c2e] text-sm"
                                      />
                                    </div>
                                  )}

                                  <div className="space-y-1">
                                    <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
                                      Nội dung câu hỏi
                                    </label>
                                    <textarea
                                      rows={2}
                                      value={q.prompt}
                                      onChange={(e) =>
                                        updateQuestionField(q.id, (prev) => ({
                                          ...prev,
                                          prompt: e.target.value,
                                        }))
                                      }
                                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700/80 text-sm"
                                    />
                                    {q.prompt && (
                                      <div className="px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 text-xs text-slate-700 dark:text-slate-200">
                                        Xem chữ: <JlptRichText text={q.prompt} showFurigana={previewFurigana} />
                                      </div>
                                    )}
                                  </div>

                                  {mondai.scoringCategory === 'listening' && (
                                    <div className="space-y-1">
                                      <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
                                        Script lời thoại
                                      </label>
                                      <textarea
                                        rows={3}
                                        value={q.script || ''}
                                        onChange={(e) =>
                                          updateQuestionField(q.id, (prev) => ({
                                            ...prev,
                                            script: e.target.value,
                                          }))
                                        }
                                        className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700/80 text-xs"
                                      />
                                    </div>
                                  )}

                                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                    {q.options.map((opt, idx) => (
                                      <div key={idx} className="flex items-center gap-2">
                                        <input
                                          type="radio"
                                          name={`qe-correct-${q.id}`}
                                          checked={q.correctIndex === idx}
                                          onChange={() =>
                                            updateQuestionField(q.id, (prev) => ({
                                              ...prev,
                                              correctIndex: idx,
                                            }))
                                          }
                                          className="text-teal-700 dark:text-teal-400 focus:ring-teal-600 cursor-pointer"
                                        />
                                        <span className="text-xs font-bold text-slate-500 dark:text-slate-400 tabular-nums">
                                          {idx + 1}.
                                        </span>
                                        <input
                                          type="text"
                                          value={opt}
                                          onChange={(e) =>
                                            updateQuestionField(q.id, (prev) => {
                                              const next = [...prev.options];
                                              next[idx] = e.target.value;
                                              return { ...prev, options: next };
                                            })
                                          }
                                          className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700/80 text-sm"
                                        />
                                      </div>
                                    ))}
                                  </div>

                                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                    <input
                                      type="text"
                                      value={q.trapNote || ''}
                                      onChange={(e) =>
                                        updateQuestionField(q.id, (prev) => ({
                                          ...prev,
                                          trapNote: e.target.value,
                                        }))
                                      }
                                      placeholder="Bẫy cần chú ý..."
                                      className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700/80 text-xs"
                                    />
                                    <input
                                      type="text"
                                      value={q.explanation || ''}
                                      onChange={(e) =>
                                        updateQuestionField(q.id, (prev) => ({
                                          ...prev,
                                          explanation: e.target.value,
                                        }))
                                      }
                                      placeholder="Giải thích đáp án..."
                                      className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700/80 text-xs"
                                    />
                                  </div>
                                </div>
                              ) : (
                                /* STUDENT-LAYOUT VISUAL PREVIEW CARD */
                                <div className="space-y-3">
                                  {q.passageText && (
                                    <div className="rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-900 p-3.5 space-y-1">
                                      <div className="text-xs font-bold text-teal-800 dark:text-teal-300 flex items-center gap-1.5">
                                        <BookOpen className="w-3.5 h-3.5" />
                                        <JlptRichText
                                          text={q.passageTitle || 'Đoạn văn Đọc hiểu'}
                                          showFurigana={previewFurigana}
                                        />
                                      </div>
                                      <div className="text-sm text-slate-800 dark:text-slate-100 whitespace-pre-line leading-loose">
                                        <JlptRichText
                                          text={q.passageText}
                                          showFurigana={previewFurigana}
                                        />
                                      </div>
                                    </div>
                                  )}

                                  {q.imageUrl && (
                                    <JlptSpeakerImage
                                      imageUrl={q.imageUrl}
                                      speakerArrow={q.speakerArrow}
                                    />
                                  )}

                                  {q.audioUrl && (
                                    <audio controls src={q.audioUrl} className="w-full h-9" />
                                  )}

                                  <div className="text-base font-bold text-slate-900 dark:text-slate-100 whitespace-pre-line leading-relaxed">
                                    <JlptRichText text={q.prompt} showFurigana={previewFurigana} />
                                  </div>

                                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                    {q.options.map((opt, idx) => {
                                      const isCorrect = idx === q.correctIndex;
                                      return (
                                        <div
                                          key={idx}
                                          className={`px-3 py-2 rounded-xl border text-sm flex items-center justify-between gap-2 ${
                                            isCorrect
                                              ? 'border-emerald-400 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-950 dark:text-emerald-100 font-semibold'
                                              : 'border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#131c2e] text-slate-700 dark:text-slate-200'
                                          }`}
                                        >
                                          <div className="flex items-start gap-2">
                                            <span className="font-bold tabular-nums shrink-0">
                                              {idx + 1}.
                                            </span>
                                            <JlptRichText text={opt} showFurigana={previewFurigana} />
                                          </div>
                                          {isCorrect && (
                                            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                                          )}
                                        </div>
                                      );
                                    })}
                                  </div>

                                  {(q.script || q.trapNote || q.explanation) && (
                                    <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-1 text-xs text-slate-600 dark:text-slate-300">
                                      {q.script && (
                                        <div className="whitespace-pre-line">
                                          <strong className="text-slate-700 dark:text-slate-200">Script:</strong>{' '}
                                          <JlptRichText text={q.script} showFurigana={previewFurigana} />
                                        </div>
                                      )}
                                      {q.trapNote && (
                                        <div>
                                          <strong className="text-amber-800 dark:text-amber-300">Bẫy:</strong>{' '}
                                          <JlptRichText text={q.trapNote} showFurigana={previewFurigana} />
                                        </div>
                                      )}
                                      {q.explanation && (
                                        <div>
                                          <strong className="text-teal-800 dark:text-teal-300">Giải thích:</strong>{' '}
                                          <JlptRichText text={q.explanation} showFurigana={previewFurigana} />
                                        </div>
                                      )}
                                    </div>
                                  )}
                                </div>
                              )}
                            </article>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
            </div>
          )}
        </section>
      ) : (
        /* ===================== MODE 1: DETAILED EDITOR & MEDIA WORKBENCH ===================== */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* LEFT MONDAI NAVIGATOR */}
          <aside className="lg:col-span-4 bg-white dark:bg-[#131c2e] rounded-3xl border border-slate-200 dark:border-slate-700/80 p-4 space-y-4">
            {editingExam.sessions.map((sess) => {
              const sessMondais = editingExam.mondaiList.filter(
                (m) => m.sessionIndex === sess.index
              );
              return (
                <div key={sess.index} className="space-y-1.5">
                  <div className="text-xs font-extrabold text-slate-700 dark:text-slate-200 px-2 py-1 bg-slate-50 dark:bg-slate-900 rounded-lg flex items-center justify-between">
                    <span>{sess.titleVi}</span>
                    <span className="tabular-nums text-slate-500 dark:text-slate-400">{sess.durationMinutes}p</span>
                  </div>
                  <div className="space-y-1">
                    {sessMondais.map((m) => {
                      const count = editingExam.questions.filter(
                        (q) => q.mondaiId === m.id
                      ).length;
                      const isSelected = activeMondai?.id === m.id;
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => {
                            setSelectedMondaiId(m.id);
                            const firstQ = editingExam.questions.find(
                              (q) => q.mondaiId === m.id
                            );
                            setSelectedQuestionId(firstQ?.id || '');
                          }}
                          className={`w-full text-left px-3 py-2 rounded-xl text-xs transition-colors flex items-center justify-between gap-2 cursor-pointer ${
                            isSelected
                              ? 'bg-teal-700 text-white font-bold'
                              : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200'
                          }`}
                        >
                          <span className="truncate">
                            {m.code} · {m.titleVi}
                            {m.choiceCount === 3 ? ' · 3 chọn' : ''}
                          </span>
                          <span
                            className={`tabular-nums shrink-0 font-bold ${
                              isSelected ? 'text-teal-100' : 'text-slate-500 dark:text-slate-400'
                            }`}
                          >
                            {count}/{m.defaultQuestionCount}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </aside>

          {/* RIGHT QUESTION WORKBENCH */}
          <div className="lg:col-span-8 space-y-4">
            {activeMondai && (
              <div className="bg-white dark:bg-[#131c2e] rounded-3xl border border-slate-200 dark:border-slate-700/80 p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
                  <div>
                    <div className="text-xs font-bold text-teal-800 dark:text-teal-300">
                      Ca {activeMondai.sessionIndex} · {activeMondai.code} ({activeMondai.titleJa})
                    </div>
                    <h2 className="text-base font-extrabold text-slate-900 dark:text-slate-100">
                      {activeMondai.titleVi}
                    </h2>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => openUnifiedImport('mondai')}
                      className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700/80 hover:bg-slate-50 dark:hover:bg-slate-800/70 text-xs font-bold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      <FileJson className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
                      <span>Import JSON &amp; Prompt mẫu</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleAddEmptyQuestion}
                      className="px-3.5 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Thêm câu thủ công</span>
                    </button>
                  </div>
                </div>

                {/* [DISABLED] AI Question Generator Strip
                <div className="p-3.5 rounded-2xl border border-teal-200 dark:border-teal-800/70 bg-teal-50/50 dark:bg-teal-950/60 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                  <input
                    type="text"
                    value={aiTopicHint}
                    onChange={(e) => setAiTopicHint(e.target.value)}
                    placeholder="Nhập chủ đề hoặc ngữ cảnh muốn AI tạo câu..."
                    className="flex-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#131c2e] text-xs"
                  />
                  <select
                    value={aiDraftCount}
                    onChange={(e) => setAiDraftCount(Number(e.target.value))}
                    className="px-2.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#131c2e] text-xs font-semibold"
                  >
                    {[1, 2, 3, 5].map((n) => (
                      <option key={n} value={n}>
                        {n} câu
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    disabled={aiBusy !== null}
                    onClick={handleAiGenerateQuestions}
                    className="px-3.5 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:opacity-50 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <Wand2 className="w-3.5 h-3.5" />
                    <span>{aiBusy === 'questions' ? 'Đang tạo...' : 'AI Tạo câu hỏi'}</span>
                  </button>
                </div>
                */}

                {/* Questions Tabs inside Active Mondai */}
                {questionsInActiveMondai.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    {questionsInActiveMondai.map((q, idx) => (
                      <button
                        key={q.id}
                        type="button"
                        onClick={() => setSelectedQuestionId(q.id)}
                        className={`px-3 py-1.5 rounded-xl border text-xs font-bold tabular-nums cursor-pointer ${
                          activeQuestion?.id === q.id
                            ? 'bg-teal-700 text-white border-teal-700'
                            : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700/80 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                      >
                        Câu #{idx + 1}
                      </button>
                    ))}
                  </div>
                )}

                {/* Active Question Form */}
                {!activeQuestion ? (
                  <div className="py-10 text-center text-xs text-slate-500 dark:text-slate-400">
                    Chưa có câu hỏi nào trong {activeMondai.code}. Bấm{' '}
                    <strong>Import JSON &amp; Prompt mẫu</strong> hoặc{' '}
                    <strong>Thêm câu thủ công</strong>.
                  </div>
                ) : (
                  <div className="space-y-4 pt-2 border-t border-slate-100 dark:border-slate-800">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
                        Câu #{questionsInActiveMondai.findIndex((x) => x.id === activeQuestion.id) + 1} · {activeMondai.code}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleDeleteQuestion(activeQuestion.id)}
                        className="text-xs font-semibold text-rose-600 dark:text-rose-400 hover:underline inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Xóa câu này</span>
                      </button>
                    </div>

                    {/* Reading / Shared Passage fields */}
                    {(activeMondai.scoringCategory === 'reading' ||
                      activeMondai.hasSharedPassage) && (
                      <div className="grid grid-cols-1 gap-3 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-900">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <input
                            type="text"
                            value={activeQuestion.passageGroupId || ''}
                            onChange={(e) =>
                              updateQuestionField(activeQuestion.id, (q) => ({
                                ...q,
                                passageGroupId: e.target.value,
                              }))
                            }
                            placeholder="Mã nhóm bài chung (nếu nhiều câu dùng chung đoạn văn)"
                            className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#131c2e] text-xs"
                          />
                          <input
                            type="text"
                            value={activeQuestion.passageTitle || ''}
                            onChange={(e) =>
                              updateQuestionField(activeQuestion.id, (q) => ({
                                ...q,
                                passageTitle: e.target.value,
                              }))
                            }
                            placeholder="Tiêu đề đoạn văn / email"
                            className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#131c2e] text-xs"
                          />
                        </div>
                        <textarea
                          rows={4}
                          value={activeQuestion.passageText || ''}
                          onChange={(e) =>
                            updateQuestionField(activeQuestion.id, (q) => ({
                              ...q,
                              passageText: e.target.value,
                            }))
                          }
                          placeholder="Nội dung đoạn văn đọc hiểu..."
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#131c2e] text-sm"
                        />
                      </div>
                    )}

                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700 dark:text-slate-200">
                        Nội dung câu hỏi (Prompt)
                      </label>
                      <textarea
                        rows={2}
                        value={activeQuestion.prompt}
                        onChange={(e) =>
                          updateQuestionField(activeQuestion.id, (q) => ({
                            ...q,
                            prompt: e.target.value,
                          }))
                        }
                        placeholder="Nhập câu hỏi tiếng Nhật (hỗ trợ {Kanji|kana} và [[gạch chân]])..."
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700/80 text-sm"
                      />
                      {activeQuestion.prompt && (
                        <div className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200/70 dark:border-slate-700/80 text-sm text-slate-800 dark:text-slate-100">
                          <JlptRichText text={activeQuestion.prompt} showFurigana />
                        </div>
                      )}
                    </div>

                    {/* Listening Script + Audio Upload / Gemini TTS */}
                    {activeMondai.scoringCategory === 'listening' && (
                      <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-900 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <label className="text-xs font-bold text-slate-700 dark:text-slate-200">
                            Script hội thoại &amp; Âm thanh MP3/WAV
                          </label>
                          <div className="flex flex-wrap items-center gap-2">
                            <label className="px-3 py-1.5 rounded-xl bg-white dark:bg-[#131c2e] border border-slate-200 dark:border-slate-700/80 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap">
                              <Upload className="w-3.5 h-3.5" />
                              <span>
                                {aiBusy === 'upload-audio' ? 'Đang tải...' : 'Upload MP3/WAV'}
                              </span>
                              <input
                                type="file"
                                accept="audio/mpeg,audio/mp3,audio/wav,audio/ogg,audio/webm"
                                className="hidden"
                                onChange={(e) => {
                                  const file = e.target.files?.[0];
                                  if (file) void handleUploadMedia(activeQuestion.id, file, 'audio');
                                }}
                              />
                            </label>

                            {/* [DISABLED]
                            <button
                              type="button"
                              disabled={aiBusy !== null}
                              onClick={() => handleAiGenerateAudio(activeQuestion)}
                              className="px-3 py-1.5 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:opacity-50 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                            >
                              <Volume2 className="w-3.5 h-3.5" />
                              <span>{aiBusy === 'audio' ? 'Đang tạo audio...' : 'AI Tạo giọng đọc'}</span>
                            </button>
                            */}
                          </div>
                        </div>

                        <textarea
                          rows={4}
                          value={activeQuestion.script || ''}
                          onChange={(e) =>
                            updateQuestionField(activeQuestion.id, (q) => ({
                              ...q,
                              script: e.target.value,
                            }))
                          }
                          placeholder="男：すみません、会議室の予約はもう終わりましたか。&#10;女：はい、さきほど予約しておきました。"
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#131c2e] text-sm"
                        />

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                          <input
                            type="text"
                            value={activeQuestion.audioUrl || ''}
                            onChange={(e) =>
                              updateQuestionField(activeQuestion.id, (q) => ({
                                ...q,
                                audioUrl: e.target.value,
                              }))
                            }
                            placeholder="URL file audio"
                            className="sm:col-span-2 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#131c2e] text-xs"
                          />
                          <input
                            type="number"
                            min={0}
                            max={60}
                            value={activeQuestion.preReadSeconds ?? ''}
                            onChange={(e) =>
                              updateQuestionField(activeQuestion.id, (q) => ({
                                ...q,
                                preReadSeconds: e.target.value
                                  ? Number(e.target.value)
                                  : undefined,
                              }))
                            }
                            placeholder="Giây đọc trước"
                            className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#131c2e] text-xs tabular-nums"
                          />
                        </div>

                        {activeQuestion.audioUrl && (
                          <audio controls src={activeQuestion.audioUrl} className="w-full h-9" />
                        )}
                      </div>
                    )}

                    {/* Image & Interactive Speaker Arrow Editor */}
                    {(activeMondai.hasImage || activeQuestion.imageUrl) && (
                      <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-900 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                            <ImageIcon className="w-4 h-4 text-teal-700 dark:text-teal-400" />
                            <span>Tranh minh họa &amp; Mũi tên chỉ người nói</span>
                          </span>

                          <label className="px-3 py-1.5 rounded-xl bg-white dark:bg-[#131c2e] border border-slate-200 dark:border-slate-700/80 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap">
                            <Upload className="w-3.5 h-3.5" />
                            <span>{aiBusy === 'upload-image' ? 'Đang tải...' : 'Upload ảnh (JPG/PNG)'}</span>
                            <input
                              type="file"
                              accept="image/jpeg,image/png,image/webp"
                              className="hidden"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) void handleUploadMedia(activeQuestion.id, file, 'image');
                              }}
                            />
                          </label>
                        </div>

                        <input
                          type="text"
                          value={activeQuestion.imageUrl || ''}
                          onChange={(e) =>
                            updateQuestionField(activeQuestion.id, (q) => ({
                              ...q,
                              imageUrl: e.target.value,
                            }))
                          }
                          placeholder="Dán URL ảnh hoặc upload tệp ở trên"
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#131c2e] text-xs"
                        />

                        {activeQuestion.imageUrl && (
                          <div className="space-y-2">
                            <p className="text-[11px] text-slate-500 dark:text-slate-400">
                              Nhấp trực tiếp vào vị trí nhân vật trên ảnh để đặt mũi tên chỉ người nói:
                            </p>
                            <JlptSpeakerImage
                              imageUrl={activeQuestion.imageUrl}
                              speakerArrow={activeQuestion.speakerArrow}
                              onPickCoordinate={(x, y) =>
                                updateQuestionField(activeQuestion.id, (q) => ({
                                  ...q,
                                  speakerArrow: {
                                    x,
                                    y,
                                    direction: q.speakerArrow?.direction || 'down',
                                    label: q.speakerArrow?.label || 'Người nói',
                                  },
                                }))
                              }
                            />

                            {activeQuestion.speakerArrow && (
                              <div className="flex flex-wrap items-center gap-2 text-xs">
                                <span>Hướng mũi tên:</span>
                                {(['down', 'up', 'left', 'right'] as JlptArrowDirection[]).map(
                                  (dir) => (
                                    <button
                                      key={dir}
                                      type="button"
                                      onClick={() =>
                                        updateQuestionField(activeQuestion.id, (q) => ({
                                          ...q,
                                          speakerArrow: q.speakerArrow
                                            ? { ...q.speakerArrow, direction: dir }
                                            : null,
                                        }))
                                      }
                                      className={`px-2.5 py-1 rounded-lg border cursor-pointer ${
                                        activeQuestion.speakerArrow?.direction === dir
                                          ? 'bg-teal-700 text-white border-teal-700'
                                          : 'bg-white dark:bg-[#131c2e] border-slate-200 dark:border-slate-700/80 text-slate-600 dark:text-slate-300'
                                      }`}
                                    >
                                      {dir}
                                    </button>
                                  )
                                )}
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateQuestionField(activeQuestion.id, (q) => ({
                                      ...q,
                                      speakerArrow: null,
                                    }))
                                  }
                                  className="ml-auto text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
                                >
                                  Gỡ mũi tên
                                </button>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Options Editor */}
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-700 dark:text-slate-200">
                        Các lựa chọn ({activeQuestion.options.length} đáp án) &amp; Đáp án đúng
                      </label>
                      <div className="space-y-2">
                        {activeQuestion.options.map((opt, idx) => (
                          <div key={idx} className="flex items-center gap-2">
                            <input
                              type="radio"
                              name={`correct-${activeQuestion.id}`}
                              checked={activeQuestion.correctIndex === idx}
                              onChange={() =>
                                updateQuestionField(activeQuestion.id, (q) => ({
                                  ...q,
                                  correctIndex: idx,
                                }))
                              }
                              className="text-teal-700 dark:text-teal-400 focus:ring-teal-600 cursor-pointer"
                            />
                            <span className="text-xs font-bold text-slate-500 dark:text-slate-400 w-4 tabular-nums">
                              {idx + 1}.
                            </span>
                            <input
                              type="text"
                              value={opt}
                              onChange={(e) =>
                                updateQuestionField(activeQuestion.id, (q) => {
                                  const next = [...q.options];
                                  next[idx] = e.target.value;
                                  return { ...q, options: next };
                                })
                              }
                              className="flex-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700/80 text-sm"
                            />
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Trap Note & Explanation */}
                    <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
                          Phân tích bẫy &amp; Giải thích tiếng Việt
                        </span>
                        {/* [DISABLED]
                        <button
                          type="button"
                          disabled={aiBusy !== null}
                          onClick={() => handleAiGenerateExplanation(activeQuestion)}
                          className="px-3 py-1.5 rounded-xl bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/50 border border-teal-200 dark:border-teal-800/70 text-teal-800 dark:text-teal-300 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                        >
                          <Wand2 className="w-3.5 h-3.5" />
                          <span>
                            {aiBusy === 'explain' ? 'Đang viết...' : 'AI Viết giải thích'}
                          </span>
                        </button>
                        */}
                      </div>

                      <input
                        type="text"
                        value={activeQuestion.trapNote || ''}
                        onChange={(e) =>
                          updateQuestionField(activeQuestion.id, (q) => ({
                            ...q,
                            trapNote: e.target.value,
                          }))
                        }
                        placeholder="Bẫy đặc trưng cần lưu ý (tùy chọn)..."
                        className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700/80 text-xs sm:text-sm"
                      />

                      <textarea
                        rows={3}
                        value={activeQuestion.explanation || ''}
                        onChange={(e) =>
                          updateQuestionField(activeQuestion.id, (q) => ({
                            ...q,
                            explanation: e.target.value,
                          }))
                        }
                        placeholder="Giải thích chi tiết đáp án..."
                        className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700/80 text-xs sm:text-sm"
                      />
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Unified Scoped Bulk Import + Embedded Copy Prompt Modal */}
      {isImportOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#131c2e] rounded-3xl max-w-3xl w-full max-h-[92vh] overflow-y-auto shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <h3 className="text-lg font-extrabold text-slate-900 dark:text-slate-100">
                  Import hàng loạt câu hỏi JLPT {editingExam.level}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Copy prompt đưa cho AI bóc tách PDF/ảnh đề gốc, rồi dán JSON hàng loạt vào đây để nạp 1 lần.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsImportOpen(false)}
                className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Scope Selector + Session picker */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
                <button
                  type="button"
                  onClick={() => setImportScope('mondai')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                    importScope === 'mondai'
                      ? 'bg-white dark:bg-[#131c2e] text-teal-800 dark:text-teal-300 shadow-2xs'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  Mondai ({activeMondai?.code || 'Hiện tại'})
                </button>
                <button
                  type="button"
                  onClick={() => setImportScope('session')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                    importScope === 'session'
                      ? 'bg-white dark:bg-[#131c2e] text-teal-800 dark:text-teal-300 shadow-2xs'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  Toàn bộ 1 Ca thi
                </button>
                <button
                  type="button"
                  onClick={() => setImportScope('exam')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                    importScope === 'exam'
                      ? 'bg-white dark:bg-[#131c2e] text-teal-800 dark:text-teal-300 shadow-2xs'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  Cả đề {editingExam.level}
                </button>
              </div>

              {importScope === 'session' && (
                <select
                  value={importSessionIdx}
                  onChange={(e) => setImportSessionIdx(Number(e.target.value))}
                  className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#131c2e] text-xs font-bold text-slate-700 dark:text-slate-200"
                >
                  {editingExam.sessions.map((s) => (
                    <option key={s.index} value={s.index}>
                      {s.titleVi}
                    </option>
                  ))}
                </select>
              )}
            </div>

            {/* Embedded Copy Prompt Box */}
            <div className="rounded-2xl border border-teal-200 dark:border-teal-800/70 bg-teal-50/50 dark:bg-teal-950/60 p-3.5 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex items-center gap-1 p-0.5 bg-white dark:bg-[#131c2e] rounded-lg border border-teal-200 dark:border-teal-800/70">
                  <button
                    type="button"
                    onClick={() => setPromptMode('extract')}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer ${
                      promptMode === 'extract'
                        ? 'bg-teal-700 text-white'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    Bóc tách PDF / Ảnh đề gốc
                  </button>
                  <button
                    type="button"
                    onClick={() => setPromptMode('generate')}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer ${
                      promptMode === 'generate'
                        ? 'bg-teal-700 text-white'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    Tạo câu mới
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleCopyPromptTemplate}
                  className="px-3 py-1.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  {copiedPrompt ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedPrompt ? 'Đã chép Prompt' : 'Copy Prompt chuẩn'}</span>
                </button>
              </div>

              <pre className="text-[11px] text-slate-700 dark:text-slate-200 bg-white dark:bg-[#131c2e] border border-teal-100 dark:border-teal-800/70 rounded-xl p-2.5 max-h-28 overflow-y-auto whitespace-pre-wrap font-mono">
                {generatedPromptPreview}
              </pre>
            </div>

            {/* JSON Paste Area */}
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-200">
                  Dán kết quả JSON (có thể dán nhiều câu / nhiều Mondai cùng lúc)
                </label>

                <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={importReplaceExisting}
                    onChange={(e) => setImportReplaceExisting(e.target.checked)}
                    className="rounded border-slate-300 dark:border-slate-600 text-teal-700 dark:text-teal-400 focus:ring-teal-600"
                  />
                  <span>Thay thế câu cũ trong phạm vi đã chọn</span>
                </label>
              </div>

              <textarea
                rows={8}
                value={importText}
                onChange={(e) => setImportText(e.target.value)}
                placeholder='[{"mondaiCode": "問題1", "prompt": "この {地域|ちいき}の [[特徴]] ...", "options": ["...", "...", "...", "..."], "correctIndex": 0, "explanation": "..."}]'
                className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700/80 bg-slate-50 dark:bg-slate-900 font-mono text-xs"
              />
            </div>

            {importPreview && (
              <div className="p-3.5 rounded-2xl border border-slate-200 dark:border-slate-700/80 bg-slate-50 dark:bg-slate-900 space-y-2 text-xs">
                {importPreview.error ? (
                  <div className="text-rose-700 dark:text-rose-400 font-semibold">{importPreview.error}</div>
                ) : (
                  <div className="text-emerald-700 dark:text-emerald-400 font-bold">
                    Hợp lệ: {importPreview.questions.length} câu hỏi sẵn sàng nạp.
                  </div>
                )}
                {importPreview.summaryByMondai && importPreview.summaryByMondai.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {importPreview.summaryByMondai.map((item, idx) => (
                      <span
                        key={idx}
                        className="px-2.5 py-1 rounded-lg bg-white dark:bg-[#131c2e] border border-slate-200 dark:border-slate-700/80 text-[11px] font-semibold text-slate-700 dark:text-slate-200 tabular-nums"
                      >
                        {item.mondaiCode}: {item.count} câu
                      </span>
                    ))}
                  </div>
                )}
                {importPreview.warnings.map((w, idx) => (
                  <div key={idx} className="text-amber-800 dark:text-amber-300">
                    • {w}
                  </div>
                ))}
              </div>
            )}

            <div className="flex items-center justify-end gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setIsImportOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                Đóng
              </button>
              <button
                type="button"
                disabled={!importPreview || importPreview.questions.length === 0}
                onClick={handleConfirmImport}
                className="px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:opacity-40 text-white text-xs font-bold cursor-pointer"
              >
                Nạp {importPreview?.questions.length || 0} câu &amp; Xem trước
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
