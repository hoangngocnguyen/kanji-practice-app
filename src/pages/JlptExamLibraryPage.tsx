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
import { useTranslation } from 'react-i18next';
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
  const { t } = useTranslation('jlpt');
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
    <div className="w-full space-y-4 sm:space-y-6 pb-8 sm:pb-12">
      {/* Header Bar */}
      <section className="bg-white dark:bg-[#131c2e] rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-slate-700/80 p-4 sm:p-6 shadow-xs space-y-3 sm:space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 sm:gap-4">
          <div className="space-y-0.5 sm:space-y-1 min-w-0">
            <h1 className="text-lg sm:text-2xl lg:text-3xl font-extrabold text-slate-900 dark:text-slate-100 tracking-tight leading-snug">
              <span className="sm:hidden">{t('library.title', 'Đề thi JLPT (N5–N1)')}</span>
              <span className="hidden sm:inline">{t('library.title', 'Thư viện Đề thi JLPT (N5–N1)')}</span>
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 max-w-2xl">
              <span className="sm:hidden">{t('library.subtitle', 'Thi chuẩn theo ca hoặc luyện từng kỹ năng.')}</span>
              <span className="hidden sm:inline">
                {t('library.subtitle', 'Thi thử theo đúng quy chế Ca thi và thang điểm JLPT, hoặc tải trọn bộ đề về máy để làm offline.')}
              </span>
            </p>
          </div>

          {(user && pendingSyncCount > 0) || isAdmin ? (
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {user && pendingSyncCount > 0 && (
                <button
                  type="button"
                  onClick={handleSyncPending}
                  disabled={syncingAttempts}
                  className="min-h-[40px] px-3.5 py-2 rounded-xl bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 border border-amber-300 dark:border-amber-700/80 text-amber-900 dark:text-amber-200 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <CloudUpload className="w-4 h-4 shrink-0" />
                  <span>
                    {syncingAttempts
                      ? t('library.syncing', 'Đang đồng bộ...')
                      : t('library.syncButton', { count: pendingSyncCount, defaultValue: `Đồng bộ ${pendingSyncCount} bài` })}
                  </span>
                </button>
              )}

              {isAdmin && (
                <Link
                  to="/luyen-thi/admin"
                  className="min-h-[40px] px-3.5 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 shadow-xs whitespace-nowrap"
                >
                  <FilePlus2 className="w-4 h-4 shrink-0" />
                  <span>{t('library.manageExams', 'Quản lý đề')}</span>
                </Link>
              )}
            </div>
          ) : null}
        </div>

        {/* Filter & Offline Status Strip */}
        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2.5 lg:space-y-0 lg:flex lg:items-center lg:justify-between lg:gap-3">
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 min-w-0">
            {/* Row 1: Level pills - single horizontally scrollable line on mobile */}
            <div className="flex items-center gap-1.5 flex-nowrap overflow-x-auto pb-0.5 sm:pb-0 -mx-0.5 px-0.5">
              {LEVELS.map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setLevelFilter(lvl)}
                  className={`px-3 py-1.5 min-h-[34px] rounded-xl text-xs font-bold cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                    levelFilter === lvl
                      ? 'bg-teal-700 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200'
                  }`}
                >
                  {lvl === 'ALL' ? t('library.allLevels', 'Tất cả') : lvl}
                </button>
              ))}
            </div>

            {/* Row 2: Kind segmented control - evenly sized grid on mobile so it never overflows */}
            <div className="grid grid-cols-3 sm:inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl w-full sm:w-auto shrink-0">
              {[
                { id: 'all', label: t('library.allLevels', 'Tất cả'), desktopLabel: t('library.allKinds', 'Mọi dạng đề') },
                { id: 'full_mock', label: t('library.fullMock', 'Thi thử'), desktopLabel: t('library.fullMock', 'Thi thử trọn bộ') },
                { id: 'skill_practice', label: t('library.skillPractice', 'Kỹ năng'), desktopLabel: t('library.skillPractice', 'Luyện kỹ năng') },
              ].map((k) => (
                <button
                  key={k.id}
                  type="button"
                  onClick={() => setKindFilter(k.id as any)}
                  className={`px-2 sm:px-3 py-1.5 sm:py-1 min-h-[32px] sm:min-h-0 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap transition-colors text-center ${
                    kindFilter === k.id
                      ? 'bg-white dark:bg-[#131c2e] text-teal-800 dark:text-teal-300 shadow-2xs'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <span className="sm:hidden">{k.label}</span>
                  <span className="hidden sm:inline">{k.desktopLabel}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-2.5 text-xs text-slate-600 dark:text-slate-300 shrink-0">
            <button
              type="button"
              onClick={() => setOnlyOffline((v) => !v)}
              className={`px-2.5 sm:px-3 py-1.5 min-h-[34px] rounded-xl border font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                onlyOffline
                  ? 'bg-teal-50 dark:bg-teal-950/60 border-teal-300 dark:border-teal-700/80 text-teal-800 dark:text-teal-300'
                  : 'bg-white dark:bg-[#131c2e] border-slate-200 dark:border-slate-700/80 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/70'
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400 shrink-0" />
              <span>
                <span className="sm:hidden">Offline ({Object.keys(offlineMetas).length})</span>
                <span className="hidden sm:inline">{t('library.downloadedOffline', { count: Object.keys(offlineMetas).length, defaultValue: `Đã tải offline (${Object.keys(offlineMetas).length})` })}</span>
              </span>
            </button>

            <span className="tabular-nums text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
              <span className="sm:hidden">{formatBytesCompact(totalOfflineBytes)}</span>
              <span className="hidden sm:inline">{t('library.storage', { size: formatBytesCompact(totalOfflineBytes), defaultValue: `Bộ nhớ máy: ${formatBytesCompact(totalOfflineBytes)}` })}</span>
            </span>
          </div>
        </div>
      </section>

      {toastMsg && (
        <div className="px-4 py-3 rounded-2xl bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800/70 text-teal-900 dark:text-teal-200 text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      {isOfflineMode && (
        <div className="px-4 py-3 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 text-amber-900 dark:text-amber-200 text-xs flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <WifiOff className="w-4 h-4 text-amber-700 shrink-0" />
            <span>{notice || 'Đang dùng chế độ ngoại tuyến với bộ đề đã tải về máy.'}</span>
          </div>
          <button
            type="button"
            onClick={() => loadLibrary()}
            className="px-2.5 py-1 rounded-lg bg-white dark:bg-[#131c2e] border border-amber-300 dark:border-amber-700/80 text-amber-900 dark:text-amber-200 font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <RefreshCw className="w-3 h-3" />
            <span>Tải lại</span>
          </button>
        </div>
      )}

      {/* Exam Grid */}
      {loading ? (
        <div className="bg-white dark:bg-[#131c2e] rounded-3xl border border-slate-200 dark:border-slate-700/80 p-12 text-center text-sm text-slate-500 dark:text-slate-400">
          {t('library.loadingExams', 'Đang tải danh sách đề thi JLPT...')}
        </div>
      ) : filteredExams.length === 0 ? (
        <div className="bg-white dark:bg-[#131c2e] rounded-3xl border border-slate-200 dark:border-slate-700/80 p-12 text-center space-y-2">
          <div className="text-base font-bold text-slate-800 dark:text-slate-100">{t('library.noExamsFound', 'Không tìm thấy đề thi phù hợp')}</div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {t('library.noExamsDesc', 'Hãy đổi bộ lọc cấp độ hoặc tắt chế độ chỉ xem đề đã tải offline.')}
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
                className="bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200 dark:border-slate-700/80 hover:border-teal-300 dark:hover:border-teal-700 p-4 sm:p-5 flex flex-col justify-between gap-3 sm:gap-4 shadow-2xs transition-colors"
              >
                <div className="space-y-2 sm:space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <div className="flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-200">
                      <span className="font-extrabold text-teal-800 dark:text-teal-300">{exam.level}</span>
                      <span>·</span>
                      <span>{t('library.sessions', { count: exam.sessionCount, defaultValue: `${exam.sessionCount} ca` })}</span>
                      <span>·</span>
                      <span className="tabular-nums">{t('library.minutes', { count: exam.totalMinutes, defaultValue: `${exam.totalMinutes}p` })}</span>
                    </div>

                    {exam.status === 'draft' && (
                      <span className="text-[11px] font-bold text-amber-800 dark:text-amber-300">{t('library.draftBadge', 'Bản nháp')}</span>
                    )}
                  </div>

                  <div className="space-y-1">
                    <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100 leading-snug">
                      {exam.title}
                    </h2>
                    {exam.subtitle && (
                      <p className="hidden sm:block text-xs text-slate-500 dark:text-slate-400 leading-relaxed line-clamp-2">
                        {exam.subtitle}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                    <span className="inline-flex items-center gap-1">
                      <Layers className="w-3.5 h-3.5 text-slate-400" />
                      {t('library.questions', { count: exam.questionCount, defaultValue: `${exam.questionCount} câu hỏi` })}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Award className="w-3.5 h-3.5 text-slate-400" />
                      {t('library.passScore', { score: exam.passScore, defaultValue: `Đỗ ≥ ${exam.passScore}/180đ` })}
                    </span>
                    {best && (
                      <span
                        className={`inline-flex items-center gap-1 font-bold ${
                          best.scoring.passed ? 'text-emerald-700 dark:text-emerald-400' : 'text-amber-700'
                        }`}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {t('library.bestScore', { score: best.scoring.totalScaledScore, defaultValue: `Cao nhất: ${best.scoring.totalScaledScore}/180đ` })}
                      </span>
                    )}
                  </div>

                  {draft && (
                    <div className="px-3 py-2 rounded-xl bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800/70 text-teal-900 dark:text-teal-200 text-xs flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 font-semibold">
                        <Clock className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
                        {t('library.inProgressDraft', { session: draft.currentSessionIndex, count: Object.keys(draft.answers).length, defaultValue: `Đang làm dở Ca ${draft.currentSessionIndex} · Đã chọn ${Object.keys(draft.answers).length} câu` })}
                      </span>
                      <span className="text-[11px] text-teal-700 dark:text-teal-400">Lưu cục bộ</span>
                    </div>
                  )}

                  {dlProgress && (
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-[11px] font-semibold text-teal-800 dark:text-teal-300">
                        <span>{dlProgress.currentLabel}</span>
                        <span className="tabular-nums">
                          {dlProgress.done}/{dlProgress.total}
                        </span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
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

                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 grid grid-cols-2 sm:flex sm:items-center sm:justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    {offlineMeta && !needsUpdate ? (
                      <>
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400 truncate">
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">
                            Offline ({formatBytesCompact(offlineMeta.totalBytes)})
                          </span>
                        </span>
                        <button
                          type="button"
                          onClick={() => handleRemoveOffline(exam.id)}
                          title="Xóa bản offline khỏi máy"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleDownloadOffline(exam.id)}
                        disabled={Boolean(dlProgress)}
                        className="w-full sm:w-auto justify-center min-h-[40px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700/80 hover:border-teal-300 dark:hover:border-teal-700 bg-slate-50 dark:bg-slate-900 hover:bg-teal-50 dark:hover:bg-teal-950/60 text-slate-700 dark:text-slate-200 hover:text-teal-800 dark:hover:text-teal-300 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                      >
                        <Download className="w-3.5 h-3.5 shrink-0" />
                        <span>{needsUpdate ? t('library.update', 'Cập nhật') : t('library.downloadOffline', 'Tải offline')}</span>
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => navigate(`/luyen-thi/${encodeURIComponent(exam.id)}`)}
                    className="w-full sm:w-auto justify-center min-h-[40px] px-3.5 sm:px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shadow-xs"
                  >
                    <Play className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                    <span>{draft ? t('library.continueTest', 'Làm tiếp') : t('library.startTest', 'Vào thi')}</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Attempt History */}
      {attempts.length > 0 && (
        <section className="bg-white dark:bg-[#131c2e] rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-slate-700/80 p-4 sm:p-6 space-y-3 sm:space-y-4 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
              {t('library.historyTitle', 'Lịch sử luyện thi')}
            </h2>
            <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap shrink-0">
              {t('library.attemptsCount', { count: attempts.length, defaultValue: `${attempts.length} lượt` })}
            </span>
          </div>

          {/* Mobile: Compact 2-line cards instead of cramped horizontal table */}
          <div className="md:hidden divide-y divide-slate-100 dark:divide-slate-800">
            {attempts.slice(0, 12).map((att) => (
              <div key={att.id} className="py-3 first:pt-1 last:pb-1 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 text-xs font-semibold text-slate-900 dark:text-slate-100 leading-snug">
                    <span className="text-teal-800 dark:text-teal-300 font-extrabold mr-1.5">{att.level}</span>
                    <span>{att.examTitle}</span>
                  </div>
                  <span className="text-xs font-extrabold tabular-nums text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0">
                    {att.scoring.totalScaledScore}/180đ
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400 min-w-0">
                    <span
                      className={`inline-flex items-center gap-1 font-bold whitespace-nowrap shrink-0 ${
                        att.scoring.passed ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-700 dark:text-rose-400'
                      }`}
                    >
                      {att.scoring.passed ? (
                        <CheckCircle2 className="w-3 h-3 shrink-0" />
                      ) : (
                        <AlertCircle className="w-3 h-3 shrink-0" />
                      )}
                      <span>{att.scoring.passed ? t('library.passed', 'Đạt') : t('library.failed', 'Chưa đạt')}</span>
                    </span>
                    <span className="text-slate-300 dark:text-slate-600">·</span>
                    <span className="truncate">
                      {att.runMode === 'real_exam'
                        ? t('library.realExamMode', 'Thi theo ca')
                        : att.practiceScopeLabel || 'Kỹ năng'}
                    </span>
                    <span className="text-slate-300 dark:text-slate-600">·</span>
                    <span className="tabular-nums whitespace-nowrap shrink-0">
                      {new Date(att.submittedAt).toLocaleDateString('vi-VN', {
                        day: '2-digit',
                        month: '2-digit',
                      })}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      navigate(
                        `/luyen-thi/${encodeURIComponent(
                          att.examId
                        )}?attemptId=${encodeURIComponent(att.id)}`
                      )
                    }
                    className="min-h-[32px] px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-teal-50 dark:hover:bg-teal-950/60 text-slate-700 dark:text-slate-200 hover:text-teal-800 dark:hover:text-teal-300 text-[11px] font-bold cursor-pointer whitespace-nowrap shrink-0"
                  >
                    {t('library.reviewAnswerBtn', 'Chữa bài')}
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop: Full Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-700/80 text-xs text-slate-500 dark:text-slate-400">
                  <th className="py-2.5 pr-4 font-semibold">{t('library.tableExam', 'Đề thi')}</th>
                  <th className="py-2.5 px-3 font-semibold">{t('library.tableMode', 'Hình thức')}</th>
                  <th className="py-2.5 px-3 font-semibold">{t('library.tableScore', 'Điểm quy đổi')}</th>
                  <th className="py-2.5 px-3 font-semibold">{t('library.tableResult', 'Kết luận')}</th>
                  <th className="py-2.5 px-3 font-semibold">{t('library.tableDate', 'Ngày nộp')}</th>
                  <th className="py-2.5 pl-3 text-right font-semibold">{t('library.tableReview', 'Xem lại')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {attempts.slice(0, 12).map((att) => (
                  <tr key={att.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/70">
                    <td className="py-3 pr-4 font-semibold text-slate-900 dark:text-slate-100">
                      <span className="text-teal-800 dark:text-teal-300 font-bold mr-1.5">{att.level}</span>
                      {att.examTitle}
                    </td>
                    <td className="py-3 px-3 text-xs text-slate-600 dark:text-slate-300">
                      {att.runMode === 'real_exam'
                        ? t('library.realExamMode', 'Thi chuẩn theo Ca')
                        : att.practiceScopeLabel || 'Luyện kỹ năng'}
                    </td>
                    <td className="py-3 px-3 font-bold tabular-nums text-slate-900 dark:text-slate-100">
                      {att.scoring.totalScaledScore}/180đ
                    </td>
                    <td className="py-3 px-3">
                      <span
                        className={`inline-flex items-center gap-1 text-xs font-bold whitespace-nowrap ${
                          att.scoring.passed ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-700 dark:text-rose-400'
                        }`}
                      >
                        {att.scoring.passed ? (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        ) : (
                          <AlertCircle className="w-3.5 h-3.5" />
                        )}
                        <span>{att.scoring.passed ? t('library.passed', 'Đạt chuẩn') : t('library.failed', 'Chưa đạt')}</span>
                      </span>
                    </td>
                    <td className="py-3 px-3 text-xs text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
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
                        className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-teal-50 dark:hover:bg-teal-950/60 text-slate-700 dark:text-slate-200 hover:text-teal-800 dark:hover:text-teal-300 text-xs font-semibold cursor-pointer whitespace-nowrap"
                      >
                        {t('library.reviewAnswerBtn', 'Chữa bài')}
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
