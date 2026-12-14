import {
  JlptAttemptRecord,
  JlptDraftState,
  JlptExamPackage,
  JlptOfflinePackageMeta,
} from '../types/jlptExam';

const DB_NAME = 'luyen_kanji_jlpt_db';
const DB_VERSION = 1;

const STORE_PACKAGES = 'packages';
const STORE_MEDIA = 'media_blobs';
const STORE_DRAFTS = 'drafts';
const STORE_ATTEMPTS = 'attempts';

interface StoredPackageRecord {
  examId: string;
  exam: JlptExamPackage;
  meta: JlptOfflinePackageMeta;
}

interface StoredMediaRecord {
  url: string;
  examId: string;
  blob: Blob;
  mimeType: string;
  bytes: number;
  cachedAt: string;
}

function isIndexedDbAvailable(): boolean {
  return typeof window !== 'undefined' && typeof window.indexedDB !== 'undefined';
}

function openJlptDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (!isIndexedDbAvailable()) {
      reject(new Error('Trình duyệt không hỗ trợ IndexedDB.'));
      return;
    }

    const request = window.indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_PACKAGES)) {
        db.createObjectStore(STORE_PACKAGES, { keyPath: 'examId' });
      }
      if (!db.objectStoreNames.contains(STORE_MEDIA)) {
        const mediaStore = db.createObjectStore(STORE_MEDIA, { keyPath: 'url' });
        mediaStore.createIndex('by_examId', 'examId', { unique: false });
      }
      if (!db.objectStoreNames.contains(STORE_DRAFTS)) {
        db.createObjectStore(STORE_DRAFTS, { keyPath: 'examId' });
      }
      if (!db.objectStoreNames.contains(STORE_ATTEMPTS)) {
        const attemptStore = db.createObjectStore(STORE_ATTEMPTS, { keyPath: 'id' });
        attemptStore.createIndex('by_examId', 'examId', { unique: false });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Không thể mở IndexedDB JLPT.'));
  });
}

async function idbGet<T>(storeName: string, key: string): Promise<T | null> {
  try {
    const db = await openJlptDb();
    return await new Promise<T | null>((resolve, reject) => {
      const tx = db.transaction(storeName, 'readonly');
      const req = tx.objectStore(storeName).get(key);
      req.onsuccess = () => resolve((req.result as T) || null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

async function idbGetAll<T>(storeName: string): Promise<T[]> {
  try {
    const db = await openJlptDb();
    return await new Promise<T[]>((resolve, reject) => {
      const tx = db.transaction(storeName, 'readonly');
      const req = tx.objectStore(storeName).getAll();
      req.onsuccess = () => resolve((req.result as T[]) || []);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return [];
  }
}

async function idbPut<T>(storeName: string, value: T): Promise<void> {
  const db = await openJlptDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    tx.objectStore(storeName).put(value);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function idbDelete(storeName: string, key: string): Promise<void> {
  try {
    const db = await openJlptDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).delete(key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // ignore
  }
}

export function collectPackageMediaUrls(exam: JlptExamPackage): string[] {
  const urls = new Set<string>();
  for (const q of exam.questions) {
    if (q.imageUrl && !q.imageUrl.startsWith('data:')) {
      urls.add(q.imageUrl);
    }
    if (q.audioUrl && !q.audioUrl.startsWith('data:')) {
      urls.add(q.audioUrl);
    }
  }
  return Array.from(urls);
}

export interface OfflineDownloadProgress {
  done: number;
  total: number;
  currentLabel: string;
}

export async function downloadExamPackageOffline(
  exam: JlptExamPackage,
  onProgress?: (progress: OfflineDownloadProgress) => void
): Promise<JlptOfflinePackageMeta> {
  const mediaUrls = collectPackageMediaUrls(exam);
  const totalSteps = mediaUrls.length + 1;
  let totalBytes = new Blob([JSON.stringify(exam)]).size;
  let cachedMediaCount = 0;

  onProgress?.({
    done: 0,
    total: totalSteps,
    currentLabel: 'Đang chuẩn bị gói đề...',
  });

  for (let i = 0; i < mediaUrls.length; i++) {
    const url = mediaUrls[i];
    onProgress?.({
      done: i,
      total: totalSteps,
      currentLabel: `Đang tải tệp đính kèm (${i + 1}/${mediaUrls.length})...`,
    });

    try {
      const response = await fetch(url);
      if (response.ok) {
        const blob = await response.blob();
        totalBytes += blob.size;
        cachedMediaCount += 1;
        await idbPut<StoredMediaRecord>(STORE_MEDIA, {
          url,
          examId: exam.id,
          blob,
          mimeType: blob.type || 'application/octet-stream',
          bytes: blob.size,
          cachedAt: new Date().toISOString(),
        });
      }
    } catch (err) {
      console.warn('Không thể tải trước media cho offline:', url, err);
    }
  }

  const meta: JlptOfflinePackageMeta = {
    examId: exam.id,
    title: exam.title,
    level: exam.level,
    version: exam.version,
    mediaCount: cachedMediaCount,
    totalBytes,
    downloadedAt: new Date().toISOString(),
  };

  await idbPut<StoredPackageRecord>(STORE_PACKAGES, {
    examId: exam.id,
    exam,
    meta,
  });

  onProgress?.({
    done: totalSteps,
    total: totalSteps,
    currentLabel: 'Đã sẵn sàng thi ngoại tuyến!',
  });

  return meta;
}

export async function getOfflineExamPackage(examId: string): Promise<JlptExamPackage | null> {
  const rec = await idbGet<StoredPackageRecord>(STORE_PACKAGES, examId);
  return rec?.exam || null;
}

export async function getAllOfflinePackageMetas(): Promise<JlptOfflinePackageMeta[]> {
  const rows = await idbGetAll<StoredPackageRecord>(STORE_PACKAGES);
  return rows.map((r) => r.meta).sort((a, b) => b.downloadedAt.localeCompare(a.downloadedAt));
}

export async function getAllOfflinePackages(): Promise<JlptExamPackage[]> {
  const rows = await idbGetAll<StoredPackageRecord>(STORE_PACKAGES);
  return rows.map((r) => r.exam);
}

export async function deleteOfflineExamPackage(examId: string): Promise<void> {
  await idbDelete(STORE_PACKAGES, examId);
  try {
    const db = await openJlptDb();
    await new Promise<void>((resolve) => {
      const tx = db.transaction(STORE_MEDIA, 'readwrite');
      const index = tx.objectStore(STORE_MEDIA).index('by_examId');
      const cursorReq = index.openCursor(IDBKeyRange.only(examId));
      cursorReq.onsuccess = () => {
        const cursor = cursorReq.result;
        if (cursor) {
          cursor.delete();
          cursor.continue();
        }
      };
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    // ignore cleanup error
  }
}

/**
 * Resolves a media URL from IndexedDB Blob cache if available, returning an object URL
 * (remember to revoke created blob URLs on unmount if needed) or falling back to original URL.
 */
export async function resolveOfflineMediaUrl(url?: string): Promise<{
  src: string;
  isObjectUrl: boolean;
}> {
  if (!url) return { src: '', isObjectUrl: false };
  if (url.startsWith('data:') || url.startsWith('blob:')) {
    return { src: url, isObjectUrl: false };
  }
  const cached = await idbGet<StoredMediaRecord>(STORE_MEDIA, url);
  if (cached?.blob) {
    return {
      src: URL.createObjectURL(cached.blob),
      isObjectUrl: true,
    };
  }
  return { src: url, isObjectUrl: false };
}

// ==================== DRAFTS ====================

const DRAFT_FALLBACK_PREFIX = 'kanji_jlpt_draft_';

export async function saveJlptDraft(draft: JlptDraftState): Promise<void> {
  try {
    await idbPut<JlptDraftState>(STORE_DRAFTS, draft);
  } catch {
    try {
      localStorage.setItem(`${DRAFT_FALLBACK_PREFIX}${draft.examId}`, JSON.stringify(draft));
    } catch {
      // ignore quota
    }
  }
}

export async function getJlptDraft(examId: string): Promise<JlptDraftState | null> {
  const fromIdb = await idbGet<JlptDraftState>(STORE_DRAFTS, examId);
  if (fromIdb) return fromIdb;
  try {
    const raw = localStorage.getItem(`${DRAFT_FALLBACK_PREFIX}${examId}`);
    return raw ? (JSON.parse(raw) as JlptDraftState) : null;
  } catch {
    return null;
  }
}

export async function getAllJlptDrafts(): Promise<JlptDraftState[]> {
  const idbDrafts = await idbGetAll<JlptDraftState>(STORE_DRAFTS);
  if (idbDrafts.length > 0) return idbDrafts;
  const fallback: JlptDraftState[] = [];
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith(DRAFT_FALLBACK_PREFIX)) {
        const raw = localStorage.getItem(key);
        if (raw) fallback.push(JSON.parse(raw) as JlptDraftState);
      }
    }
  } catch {
    // ignore
  }
  return fallback;
}

export async function clearJlptDraft(examId: string): Promise<void> {
  await idbDelete(STORE_DRAFTS, examId);
  try {
    localStorage.removeItem(`${DRAFT_FALLBACK_PREFIX}${examId}`);
  } catch {
    // ignore
  }
}

// ==================== ATTEMPTS ====================

const ATTEMPTS_FALLBACK_KEY = 'kanji_jlpt_attempts_v1';

export async function saveLocalAttempt(attempt: JlptAttemptRecord): Promise<void> {
  try {
    await idbPut<JlptAttemptRecord>(STORE_ATTEMPTS, attempt);
  } catch {
    try {
      const existing = await getLocalAttempts();
      const next = [attempt, ...existing.filter((a) => a.id !== attempt.id)].slice(0, 60);
      localStorage.setItem(ATTEMPTS_FALLBACK_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  }
}

export async function getLocalAttempts(examId?: string): Promise<JlptAttemptRecord[]> {
  let rows = await idbGetAll<JlptAttemptRecord>(STORE_ATTEMPTS);
  if (rows.length === 0) {
    try {
      const raw = localStorage.getItem(ATTEMPTS_FALLBACK_KEY);
      rows = raw ? (JSON.parse(raw) as JlptAttemptRecord[]) : [];
    } catch {
      rows = [];
    }
  }
  const filtered = examId ? rows.filter((r) => r.examId === examId) : rows;
  return filtered.sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
}

export function formatBytesCompact(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
