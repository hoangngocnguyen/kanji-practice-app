import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Download,
  CheckCircle2,
  Trash2,
  Play,
  FilePlus2,
  CloudUpload,
  WifiOff,
  Clock,
  Layers,
  Award,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  fetchJlptExamDetail,
  fetchJlptExamList,
  fetchMergedJlptAttempts,
  syncUnsyncedJlptAttempts,
} from '../services/jlptExamService';
import {
  deleteOfflineExamPackage,
  downloadExamPackageOffline,
  formatBytesCompact,
  getAllJlptDrafts,
  getAllOfflinePackageMetas,
  OfflineDownloadProgress,
} from '../services/jlptOfflineDb';
import {
  JlptAttemptRecord,
  JlptDraftState,
  JlptExamSummary,
  JlptLevel,
  JlptOfflinePackageMeta,
} from '../types/jlptExam';

const LEVELS: Array<'ALL' | JlptLevel> = ['ALL', 'N5', 'N4', 'N3', 'N2', 'N1'];

export const JlptExamLibraryPage: React.FC = () => {
  const navigate = useNavigate();
  const { user, profile } = useAuth();

  const [exams, setExams] = useState<JlptExamSummary[]>([]);
  const [serverIsAdmin, setServerIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);
  const [isOfflineMode, setIsOfflineMode] = useState(false);

  const [levelFilter, setLevelFilter] = useState<'ALL' | JlptLevel>('ALL');
  const [kindFilter, setKindFilter] = useState<'all' | 'full_mock' | 'skill_practice'>('all');
  const [onlyOffline, setOnlyOffline] = useState(false);

  const [offlineMetas, setOfflineMetas] = useState<Record<string, JlptOfflinePackageMeta>>({});
  const [draftsByExam, setDraftsByExam] = useState<Record<string, JlptDraftState>>({});
  const [attempts, setAttempts] = useState<JlptAttemptRecord[]>([]);
  const [downloadState, setDownloadState] = useState<
    Record<string, OfflineDownloadProgress>
  >({});
  const [syncingAttempts, setSyncingAttempts] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const isAdmin =
    serverIsAdmin ||
    profile?.role === 'admin' ||
    Boolean(user?.email && user.email.toLowerCase().includes('admin'));

  const loadLocalState = useCallback(async () => {
    const [metas, drafts, mergedAttempts] = await Promise.all([
      getAllOfflinePackageMetas(),
      getAllJlptDrafts(),
      fetchMergedJlptAttempts(),
    ]);

    const metaMap: Record<string, JlptOfflinePackageMeta> = {};
    for (const m of metas) metaMap[m.examId] = m;
    setOfflineMetas(metaMap);

    const draftMap: Record<string, JlptDraftState> = {};
    for (const d of drafts) draftMap[d.examId] = d;
    setDraftsByExam(draftMap);

    setAttempts(mergedAttempts);
  }, []);

  const loadLibrary = useCallback(async () => {
    setLoading(true);
    try {
      const [listRes] = await Promise.all([fetchJlptExamList(), loadLocalState()]);
      setExams(listRes.exams);
      setServerIsAdmin(listRes.isAdmin);
      setIsOfflineMode(listRes.isOfflineFallback);
      setNotice(listRes.notice || null);
    } finally {
      setLoading(false);
    }
  }, [loadLocalState]);

  useEffect(() => {
    void loadLibrary();
  }, [loadLibrary, user?.id]);

  const handleDownloadOffline = async (examId: string) => {
    try {
      setDownloadState((prev) => ({
        ...prev,
        [examId]: { done: 0, total: 1, currentLabel: 'Đang lấy dữ liệu đề...' },
      }));
      const { exam } = await fetchJlptExamDetail(examId);
      const meta = await downloadExamPackageOffline(exam, (progress) => {
        setDownloadState((prev) => ({ ...prev, [examId]: progress }));
      });
      setOfflineMetas((prev) => ({ ...prev, [examId]: meta }));
      setToastMsg(`Đã tải gói đề "${exam.title}" (${formatBytesCompact(meta.totalBytes)}) vào máy.`);
      window.setTimeout(() => setToastMsg(null), 3500);
    } catch (err: any) {
      setToastMsg(err?.message || 'Không thể tải đề về máy lúc này.');
      window.setTimeout(() => setToastMsg(null), 4000);
    } finally {
      setDownloadState((prev) => {
        const next = { ...prev };
        delete next[examId];
        return next;
      });
    }
  };

  const handleRemoveOffline = async (examId: string) => {
    await deleteOfflineExamPackage(examId);
    setOfflineMetas((prev) => {
      const next = { ...prev };
      delete next[examId];
      return next;
    });
  };

  const handleSyncPending = async () => {
    setSyncingAttempts(true);
    try {
      const count = await syncUnsyncedJlptAttempts();
      await loadLocalState();
      setToastMsg(
        count > 0
          ? `Đã đồng bộ ${count} bài thi từ máy lên Cloud.`
          : 'Tất cả lịch sử thi đã được đồng bộ.'
      );
      window.setTimeout(() => setToastMsg(null), 3500);
    } finally {
      setSyncingAttempts(false);
    }
  };

  const pendingSyncCount = useMemo(
    () => attempts.filter((a) => !a.syncedToCloud).length,
    [attempts]
  );

  const totalOfflineBytes = useMemo(
    () => Object.values(offlineMetas).reduce((sum, m) => sum + m.totalBytes, 0),
    [offlineMetas]
  );

  const bestAttemptByExam = useMemo(() => {
    const map: Record<string, JlptAttemptRecord> = {};
    for (const a of attempts) {
      const prev = map[a.examId];
      if (!prev || a.scoring.totalScaledScore > prev.scoring.totalScaledScore) {
        map[a.examId] = a;
      }
    }
    return map;
  }, [attempts]);

  const filteredExams = useMemo(() => {
    return exams.filter((e) => {
      if (levelFilter !== 'ALL' && e.level !== levelFilter) return false;
      if (kindFilter !== 'all' && e.kind !== kindFilter) return false;
      if (onlyOffline && !offlineMetas[e.id]) return false;
      return true;
    });
  }, [exams, levelFilter, kindFilter, onlyOffline, offlineMetas]);

  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-12">
      {/* Header Bar */}
      <section className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-xs space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Thư viện Đề thi JLPT (N5 – N1)
            </h1>
            <p className="text-sm text-slate-600 max-w-2xl">
              Thi thử theo đúng quy chế Ca thi và thang điểm JLPT, hoặc tải trọn bộ đề về máy để làm offline.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {user && pendingSyncCount > 0 && (
              <button
                type="button"
                onClick={handleSyncPending}
                disabled={syncingAttempts}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-900 text-xs font-bold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
              >
                <CloudUpload className="w-4 h-4" />
                <span>
                  {syncingAttempts
                    ? 'Đang đồng bộ...'
                    : `Đồng bộ ${pendingSyncCount} bài làm`}
                </span>
              </button>
            )}

            {isAdmin && (
              <Link
                to="/luyen-thi/admin"
                className="min-h-[42px] px-4 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 shadow-xs whitespace-nowrap"
              >
                <FilePlus2 className="w-4 h-4" />
                <span>Tạo &amp; Quản lý đề (Admin)</span>
              </Link>
            )}
          </div>
        </div>

        {/* Filter & Offline Status Strip */}
        <div className="pt-4 border-t border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {LEVELS.map((lv) => (
              <button
                key={lv}
                type="button"
                onClick={() => setLevelFilter(lv)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer whitespace-nowrap transition-colors ${
                  levelFilter === lv
                    ? 'bg-teal-700 text-white'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                }`}
              >
                {lv === 'ALL' ? 'Tất cả cấp độ' : lv}
              </button>
            ))}

            <span className="text-slate-300 px-1">|</span>

            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl">
              {[
                { id: 'all', label: 'Mọi dạng đề' },
                { id: 'full_mock', label: 'Thi thử trọn bộ' },
                { id: 'skill_practice', label: 'Luyện kỹ năng' },
              ].map((k) => (
                <button
                  key={k.id}
                  type="button"
                  onClick={() => setKindFilter(k.id as any)}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap transition-colors ${
                    kindFilter === k.id
                      ? 'bg-white text-teal-800 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {k.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
            <button
              type="button"
              onClick={() => setOnlyOffline((v) => !v)}
              className={`px-3 py-1.5 rounded-xl border font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                onlyOffline
                  ? 'bg-teal-50 border-teal-300 text-teal-800'
                  : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5 text-teal-700" />
              <span>Đã tải offline ({Object.keys(offlineMetas).length})</span>
            </button>

            <span className="tabular-nums text-slate-500">
              Bộ nhớ máy: {formatBytesCompact(totalOfflineBytes)}
            </span>
          </div>
        </div>
      </section>

      {toastMsg && (
        <div className="px-4 py-3 rounded-2xl bg-teal-50 border border-teal-200 text-teal-900 text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-teal-700 shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      {isOfflineMode && (
        <div className="px-4 py-3 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <WifiOff className="w-4 h-4 text-amber-700 shrink-0" />
            <span>{notice || 'Đang dùng chế độ ngoại tuyến với bộ đề đã tải về máy.'}</span>
          </div>
          <button
            type="button"
            onClick={() => loadLibrary()}
            className="px-2.5 py-1 rounded-lg bg-white border border-amber-300 text-amber-900 font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <RefreshCw className="w-3 h-3" />
            <span>Tải lại</span>
          </button>
        </div>
      )}

      {/* Exam Grid */}
      {loading ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center text-sm text-slate-500">
          Đang tải danh sách đề thi JLPT...
        </div>
      ) : filteredExams.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center space-y-2">
          <div className="text-base font-bold text-slate-800">Không tìm thấy đề thi phù hợp</div>
          <p className="text-xs text-slate-500">
            Hãy đổi bộ lọc cấp độ hoặc tắt chế độ chỉ xem đề đã tải offline.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filteredExams.map((exam) => {
            const offlineMeta = offlineMetas[exam.id];
            const needsUpdate = offlineMeta && offlineMeta.version < exam.version;
            const dlProgress = downloadState[exam.id];
            const draft = draftsByExam[exam.id];
            const best = bestAttemptByExam[exam.id];

            return (
              <article
                key={exam.id}
                className="bg-white rounded-2xl border border-slate-200 hover:border-teal-300 p-5 sm:p-6 flex flex-col justify-between gap-4 shadow-2xs transition-colors"
              >
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                    <div className="flex items-center gap-1.5 font-semibold text-slate-700">
                      <span className="font-extrabold text-teal-800">{exam.level}</span>
                      <span>·</span>
                      <span>{exam.sessionCount} ca thi</span>
                      <span>·</span>
                      <span className="tabular-nums">{exam.totalMinutes} phút</span>
                    </div>

                    {exam.status === 'draft' && (
                      <span className="text-[11px] font-bold text-amber-800">Bản nháp Admin</span>
                    )}
                  </div>

                  <div className="space-y-1">
                    <h2 className="text-lg font-bold text-slate-900 leading-snug">
                      {exam.title}
                    </h2>
                    {exam.subtitle && (
                      <p className="text-xs text-slate-500 leading-relaxed">
                        {exam.subtitle}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-600 tabular-nums">
                    <span className="inline-flex items-center gap-1">
                      <Layers className="w-3.5 h-3.5 text-slate-400" />
                      {exam.questionCount} câu hỏi
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Award className="w-3.5 h-3.5 text-slate-400" />
                      Đỗ ≥ {exam.passScore}/180đ
                    </span>
                    {best && (
                      <span
                        className={`inline-flex items-center gap-1 font-bold ${
                          best.scoring.passed ? 'text-emerald-700' : 'text-amber-700'
                        }`}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Cao nhất: {best.scoring.totalScaledScore}/180đ
                      </span>
                    )}
                  </div>

                  {draft && (
                    <div className="px-3 py-2 rounded-xl bg-teal-50 border border-teal-200 text-teal-900 text-xs flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 font-semibold">
                        <Clock className="w-3.5 h-3.5 text-teal-700" />
                        Đang làm dở Ca {draft.currentSessionIndex} · Đã chọn{' '}
                        {Object.keys(draft.answers).length} câu
                      </span>
                      <span className="text-[11px] text-teal-700">Lưu cục bộ</span>
                    </div>
                  )}

                  {dlProgress && (
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-[11px] font-semibold text-teal-800">
                        <span>{dlProgress.currentLabel}</span>
                        <span className="tabular-nums">
                          {dlProgress.done}/{dlProgress.total}
                        </span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-slate-200 overflow-hidden">
                        <div
                          className="h-full bg-teal-700 transition-all"
                          style={{
                            width: `${Math.round(
                              (dlProgress.done / Math.max(1, dlProgress.total)) * 100
                            )}%`,
                          }}
                        />
                      </div>
                    </div>
                  )}
                </div>

                <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2.5">
                  <div className="flex items-center gap-2">
                    {offlineMeta && !needsUpdate ? (
                      <>
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Đã lưu offline ({formatBytesCompact(offlineMeta.totalBytes)})</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => handleRemoveOffline(exam.id)}
                          title="Xóa bản offline khỏi máy"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleDownloadOffline(exam.id)}
                        disabled={Boolean(dlProgress)}
                        className="px-3 py-2 rounded-xl border border-slate-200 hover:border-teal-300 bg-slate-50 hover:bg-teal-50 text-slate-700 hover:text-teal-800 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>{needsUpdate ? 'Cập nhật offline' : 'Tải đề offline'}</span>
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => navigate(`/luyen-thi/${encodeURIComponent(exam.id)}`)}
                    className="min-h-[40px] px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shadow-xs"
                  >
                    <Play className="w-4 h-4" />
                    <span>{draft ? 'Làm tiếp bài' : 'Vào phòng thi'}</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Attempt History */}
      {attempts.length > 0 && (
        <section className="bg-white rounded-3xl border border-slate-200 p-6 space-y-4 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-bold text-slate-900">Lịch sử luyện thi gần đây</h2>
            <span className="text-xs text-slate-500 tabular-nums">
              {attempts.length} lượt nộp bài
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-xs text-slate-500">
                  <th className="py-2.5 pr-4 font-semibold">Đề thi</th>
                  <th className="py-2.5 px-3 font-semibold">Hình thức</th>
                  <th className="py-2.5 px-3 font-semibold">Điểm quy đổi</th>
                  <th className="py-2.5 px-3 font-semibold">Kết luận</th>
                  <th className="py-2.5 px-3 font-semibold">Ngày nộp</th>
                  <th className="py-2.5 pl-3 text-right font-semibold">Xem lại</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {attempts.slice(0, 12).map((att) => (
                  <tr key={att.id} className="hover:bg-slate-50/70">
                    <td className="py-3 pr-4 font-semibold text-slate-900">
                      <span className="text-teal-800 font-bold mr-1.5">{att.level}</span>
                      {att.examTitle}
                    </td>
                    <td className="py-3 px-3 text-xs text-slate-600">
                      {att.runMode === 'real_exam'
                        ? 'Thi chuẩn theo Ca'
                        : att.practiceScopeLabel || 'Luyện kỹ năng'}
                    </td>
                    <td className="py-3 px-3 font-bold tabular-nums text-slate-900">
                      {att.scoring.totalScaledScore}/180đ
                    </td>
                    <td className="py-3 px-3">
                      <span
                        className={`inline-flex items-center gap-1 text-xs font-bold ${
                          att.scoring.passed ? 'text-emerald-700' : 'text-rose-700'
                        }`}
                      >
                        {att.scoring.passed ? (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        ) : (
                          <AlertCircle className="w-3.5 h-3.5" />
                        )}
                        <span>{att.scoring.passed ? 'Đạt chuẩn' : 'Chưa đạt'}</span>
                      </span>
                    </td>
                    <td className="py-3 px-3 text-xs text-slate-500 tabular-nums">
                      {new Date(att.submittedAt).toLocaleString('vi-VN')}
                    </td>
                    <td className="py-3 pl-3 text-right">
                      <button
                        type="button"
                        onClick={() =>
                          navigate(
                            `/luyen-thi/${encodeURIComponent(
                              att.examId
                            )}?attemptId=${encodeURIComponent(att.id)}`
                          )
                        }
                        className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-teal-50 text-slate-700 hover:text-teal-800 text-xs font-semibold cursor-pointer whitespace-nowrap"
                      >
                        Chữa bài
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
};
