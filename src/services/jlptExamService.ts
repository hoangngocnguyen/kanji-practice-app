import { BUILTIN_SAMPLE_N3_EXAM } from '../data/jlptSampleExamN3';
import {
  JlptAttemptRecord,
  JlptExamPackage,
  JlptExamSummary,
} from '../types/jlptExam';
import { formatUserError } from '../utils/errorFormatter';
import { getSupabaseAccessToken } from '../utils/supabaseClient';
import {
  getAllOfflinePackages,
  getLocalAttempts,
  getOfflineExamPackage,
  saveLocalAttempt,
} from './jlptOfflineDb';

export function summarizeExamPackage(exam: JlptExamPackage): JlptExamSummary {
  const listeningMondaiCount = exam.mondaiList.filter(
    (m) => m.scoringCategory === 'listening'
  ).length;
  return {
    id: exam.id,
    title: exam.title,
    subtitle: exam.subtitle,
    level: exam.level,
    kind: exam.kind,
    status: exam.status,
    version: exam.version,
    totalMinutes: exam.totalMinutes,
    passScore: exam.passScore,
    sessionCount: exam.sessions.length,
    questionCount: exam.questions.length,
    listeningMondaiCount,
    authorName: exam.authorName,
    updatedAt: exam.updatedAt,
    isBuiltinSample: exam.isBuiltinSample,
  };
}

export interface JlptListResult {
  exams: JlptExamSummary[];
  isAdmin: boolean;
  isOfflineFallback: boolean;
  notice?: string;
}

export async function fetchJlptExamList(): Promise<JlptListResult> {
  const token = await getSupabaseAccessToken().catch(() => null);
  try {
    const res = await fetch('/api/jlpt-exams?action=list', {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok && Array.isArray(data.exams)) {
      const serverExams = data.exams as JlptExamSummary[];
      const hasSample = serverExams.some((e) => e.id === BUILTIN_SAMPLE_N3_EXAM.id);
      const merged = hasSample
        ? serverExams
        : [...serverExams, summarizeExamPackage(BUILTIN_SAMPLE_N3_EXAM)];
      return {
        exams: merged,
        isAdmin: Boolean(data.isAdmin),
        isOfflineFallback: false,
      };
    }
  } catch {
    // Offline fallback below
  }

  const offlinePackages = await getAllOfflinePackages();
  const map = new Map<string, JlptExamSummary>();
  map.set(BUILTIN_SAMPLE_N3_EXAM.id, summarizeExamPackage(BUILTIN_SAMPLE_N3_EXAM));
  for (const pkg of offlinePackages) {
    map.set(pkg.id, summarizeExamPackage(pkg));
  }
  return {
    exams: Array.from(map.values()),
    isAdmin: false,
    isOfflineFallback: true,
    notice: 'Đang hiển thị kho đề đã tải offline và bộ đề mẫu N3.',
  };
}

export async function fetchJlptExamDetail(examId: string): Promise<{
  exam: JlptExamPackage;
  source: 'server' | 'offline' | 'builtin';
}> {
  if (examId === BUILTIN_SAMPLE_N3_EXAM.id) {
    const offlineOverride = await getOfflineExamPackage(examId);
    if (offlineOverride && offlineOverride.version >= BUILTIN_SAMPLE_N3_EXAM.version) {
      return { exam: offlineOverride, source: 'offline' };
    }
    return { exam: BUILTIN_SAMPLE_N3_EXAM, source: 'builtin' };
  }

  const token = await getSupabaseAccessToken().catch(() => null);
  try {
    const res = await fetch(
      `/api/jlpt-exams?action=detail&id=${encodeURIComponent(examId)}`,
      {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      }
    );
    const data = await res.json().catch(() => ({}));
    if (res.ok && data.exam) {
      const serverExam = data.exam as JlptExamPackage;
      const offline = await getOfflineExamPackage(examId);
      if (offline && offline.version >= serverExam.version) {
        return { exam: offline, source: 'offline' };
      }
      return { exam: serverExam, source: 'server' };
    }
  } catch {
    // Fall back to IndexedDB
  }

  const cached = await getOfflineExamPackage(examId);
  if (cached) {
    return { exam: cached, source: 'offline' };
  }

  throw new Error('Không tìm thấy đề thi trên máy chủ hoặc trong kho Offline.');
}

export async function persistJlptAttempt(
  attempt: JlptAttemptRecord
): Promise<JlptAttemptRecord> {
  await saveLocalAttempt(attempt);

  const token = await getSupabaseAccessToken().catch(() => null);
  if (!token) return attempt;

  try {
    const res = await fetch('/api/jlpt-exams?action=save_attempt', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ attempt }),
    });
    if (res.ok) {
      const synced: JlptAttemptRecord = { ...attempt, syncedToCloud: true };
      await saveLocalAttempt(synced);
      return synced;
    }
  } catch {
    // Will remain unsynced in IndexedDB for later sync
  }
  return attempt;
}

export async function syncUnsyncedJlptAttempts(): Promise<number> {
  const token = await getSupabaseAccessToken().catch(() => null);
  if (!token) return 0;

  const localAttempts = await getLocalAttempts();
  const pending = localAttempts.filter((a) => !a.syncedToCloud);
  let syncedCount = 0;

  for (const item of pending) {
    try {
      const res = await fetch('/api/jlpt-exams?action=save_attempt', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ attempt: item }),
      });
      if (res.ok) {
        await saveLocalAttempt({ ...item, syncedToCloud: true });
        syncedCount += 1;
      }
    } catch {
      break;
    }
  }
  return syncedCount;
}

export async function fetchMergedJlptAttempts(
  examId?: string
): Promise<JlptAttemptRecord[]> {
  const local = await getLocalAttempts(examId);
  const token = await getSupabaseAccessToken().catch(() => null);
  if (!token) return local;

  try {
    const url = examId
      ? `/api/jlpt-exams?action=attempts&examId=${encodeURIComponent(examId)}`
      : '/api/jlpt-exams?action=attempts';
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok && Array.isArray(data.attempts)) {
      const byId = new Map<string, JlptAttemptRecord>();
      for (const a of data.attempts as JlptAttemptRecord[]) {
        byId.set(a.id, { ...a, syncedToCloud: true });
      }
      for (const a of local) {
        if (!byId.has(a.id)) byId.set(a.id, a);
      }
      return Array.from(byId.values()).sort((a, b) =>
        b.submittedAt.localeCompare(a.submittedAt)
      );
    }
  } catch {
    // return local
  }
  return local;
}

// ==================== ADMIN OPERATIONS ====================

export async function saveJlptExamAdmin(
  exam: JlptExamPackage,
  isNew: boolean
): Promise<JlptExamPackage> {
  const token = await getSupabaseAccessToken();
  if (!token) {
    throw new Error('Vui lòng đăng nhập tài khoản Quản trị viên để lưu đề thi.');
  }

  const res = await fetch('/api/jlpt-exams', {
    method: isNew ? 'POST' : 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ exam }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(formatUserError(data?.error, 'Không thể lưu đề thi JLPT.'));
  }

  return data.exam as JlptExamPackage;
}

export async function deleteJlptExamAdmin(examId: string): Promise<void> {
  const token = await getSupabaseAccessToken();
  if (!token) {
    throw new Error('Vui lòng đăng nhập tài khoản Quản trị viên.');
  }

  const res = await fetch(`/api/jlpt-exams?id=${encodeURIComponent(examId)}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(formatUserError(data?.error, 'Không thể xóa đề thi JLPT.'));
  }
}
