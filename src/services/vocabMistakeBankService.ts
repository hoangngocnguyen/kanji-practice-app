import { VocabCard } from '../types/vocab';
import { getSupabaseAccessToken } from '../utils/supabaseClient';

export type VocabMistakeSource = 'srs' | 'quiz' | 'fill' | 'cloze' | 'dictation';

export interface VocabMistakeRecord {
  cardId: string;
  word: string;
  reading: string;
  meaning: string;
  hanViet: string;
  mistakeCount: number;
  consecutiveCorrect: number;
  srsHardCount: number;
  quizWrongCount: number;
  fillWrongCount: number;
  clozeWrongCount: number;
  isMastered: boolean;
  lastMistakeSource: VocabMistakeSource;
  lastMistakeAt: number;
  masteredAt: number | null;
  updatedAt: number;
}

const STORAGE_VOCAB_MISTAKES_KEY = 'luyenkanji_vocab_mistakes_v1';
export const VOCAB_MISTAKE_BANK_UPDATED_EVENT = 'luyenkanji:vocab-mistakes-updated';
const MAX_LOCAL_RECORDS = 300;
const MASTER_STREAK_THRESHOLD = 2;

function normalizeRecord(raw: any): VocabMistakeRecord | null {
  const cardId = typeof (raw?.cardId ?? raw?.card_id) === 'string'
    ? String(raw?.cardId ?? raw?.card_id).trim()
    : '';
  const word = typeof raw?.word === 'string' ? raw.word.trim() : '';
  if (!cardId || !word) return null;

  const sourceRaw = String(raw?.lastMistakeSource || raw?.last_mistake_source || 'srs');
  const lastMistakeSource: VocabMistakeSource =
    sourceRaw === 'quiz' ||
    sourceRaw === 'fill' ||
    sourceRaw === 'cloze' ||
    sourceRaw === 'dictation'
      ? sourceRaw
      : 'srs';

  const lastMistakeAtRaw = raw?.lastMistakeAt ?? raw?.last_mistake_at;
  const lastMistakeAt =
    typeof lastMistakeAtRaw === 'number'
      ? lastMistakeAtRaw
      : lastMistakeAtRaw
      ? new Date(lastMistakeAtRaw).getTime() || Date.now()
      : Date.now();

  const masteredAtRaw = raw?.masteredAt ?? raw?.mastered_at;
  const masteredAt =
    masteredAtRaw == null
      ? null
      : typeof masteredAtRaw === 'number'
      ? masteredAtRaw
      : new Date(masteredAtRaw).getTime() || null;

  const updatedAtRaw = raw?.updatedAt ?? raw?.updated_at;
  const updatedAt =
    typeof updatedAtRaw === 'number'
      ? updatedAtRaw
      : updatedAtRaw
      ? new Date(updatedAtRaw).getTime() || Date.now()
      : Date.now();

  return {
    cardId,
    word,
    reading: typeof raw?.reading === 'string' ? raw.reading.trim() : '',
    meaning: typeof raw?.meaning === 'string' ? raw.meaning.trim() : '',
    hanViet: typeof (raw?.hanViet ?? raw?.han_viet) === 'string'
      ? String(raw?.hanViet ?? raw?.han_viet).trim()
      : '',
    mistakeCount: Math.max(0, Math.floor(Number(raw?.mistakeCount ?? raw?.mistake_count ?? 1))),
    consecutiveCorrect: Math.max(
      0,
      Math.floor(Number(raw?.consecutiveCorrect ?? raw?.consecutive_correct ?? 0))
    ),
    srsHardCount: Math.max(0, Math.floor(Number(raw?.srsHardCount ?? raw?.srs_hard_count ?? 0))),
    quizWrongCount: Math.max(
      0,
      Math.floor(Number(raw?.quizWrongCount ?? raw?.quiz_wrong_count ?? 0))
    ),
    fillWrongCount: Math.max(
      0,
      Math.floor(Number(raw?.fillWrongCount ?? raw?.fill_wrong_count ?? 0))
    ),
    clozeWrongCount: Math.max(
      0,
      Math.floor(Number(raw?.clozeWrongCount ?? raw?.cloze_wrong_count ?? 0))
    ),
    isMastered: Boolean(raw?.isMastered ?? raw?.is_mastered ?? false),
    lastMistakeSource,
    lastMistakeAt,
    masteredAt,
    updatedAt,
  };
}

export function loadLocalVocabMistakeBank(): VocabMistakeRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_VOCAB_MISTAKES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const map = new Map<string, VocabMistakeRecord>();
    for (const item of parsed) {
      const rec = normalizeRecord(item);
      if (rec) map.set(rec.cardId, rec);
    }
    return Array.from(map.values());
  } catch {
    return [];
  }
}

export function saveLocalVocabMistakeBank(records: VocabMistakeRecord[]): void {
  try {
    const sorted = [...records]
      .sort((a, b) => {
        if (a.isMastered !== b.isMastered) return a.isMastered ? 1 : -1;
        if (b.mistakeCount !== a.mistakeCount) return b.mistakeCount - a.mistakeCount;
        return b.lastMistakeAt - a.lastMistakeAt;
      })
      .slice(0, MAX_LOCAL_RECORDS);

    localStorage.setItem(STORAGE_VOCAB_MISTAKES_KEY, JSON.stringify(sorted));
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent(VOCAB_MISTAKE_BANK_UPDATED_EVENT, { detail: sorted }));
    }
  } catch {}
}

export function getActiveVocabMistakes(records?: VocabMistakeRecord[]): VocabMistakeRecord[] {
  const list = records ?? loadLocalVocabMistakeBank();
  return list
    .filter((r) => !r.isMastered && r.mistakeCount > 0)
    .sort((a, b) => {
      if (b.mistakeCount !== a.mistakeCount) return b.mistakeCount - a.mistakeCount;
      return b.lastMistakeAt - a.lastMistakeAt;
    });
}

let cloudVocabMistakesPushTimer: number | null = null;

export function scheduleVocabMistakeBankCloudPush(): void {
  if (typeof window === 'undefined') return;
  if (cloudVocabMistakesPushTimer) window.clearTimeout(cloudVocabMistakesPushTimer);
  cloudVocabMistakesPushTimer = window.setTimeout(() => {
    cloudVocabMistakesPushTimer = null;
    void pushVocabMistakeBankToCloud();
  }, 1500);
}

export function recordVocabMistake(
  card: Pick<VocabCard, 'id' | 'word' | 'reading' | 'meaning' | 'hanViet'>,
  source: VocabMistakeSource
): VocabMistakeRecord[] {
  const cardId = (card?.id || '').trim();
  const word = (card?.word || '').trim();
  if (!cardId || !word) return loadLocalVocabMistakeBank();

  const now = Date.now();
  const list = loadLocalVocabMistakeBank();
  const idx = list.findIndex((r) => r.cardId === cardId);

  if (idx >= 0) {
    const prev = list[idx];
    list[idx] = {
      ...prev,
      word,
      reading: card.reading?.trim() || prev.reading,
      meaning: card.meaning?.trim() || prev.meaning,
      hanViet: card.hanViet?.trim() || prev.hanViet,
      mistakeCount: prev.mistakeCount + 1,
      consecutiveCorrect: 0,
      srsHardCount: prev.srsHardCount + (source === 'srs' ? 1 : 0),
      quizWrongCount: prev.quizWrongCount + (source === 'quiz' ? 1 : 0),
      fillWrongCount:
        prev.fillWrongCount + (source === 'fill' || source === 'dictation' ? 1 : 0),
      clozeWrongCount: prev.clozeWrongCount + (source === 'cloze' ? 1 : 0),
      isMastered: false,
      lastMistakeSource: source,
      lastMistakeAt: now,
      masteredAt: null,
      updatedAt: now,
    };
  } else {
    list.push({
      cardId,
      word,
      reading: card.reading?.trim() || '',
      meaning: card.meaning?.trim() || '',
      hanViet: card.hanViet?.trim() || '',
      mistakeCount: 1,
      consecutiveCorrect: 0,
      srsHardCount: source === 'srs' ? 1 : 0,
      quizWrongCount: source === 'quiz' ? 1 : 0,
      fillWrongCount: source === 'fill' || source === 'dictation' ? 1 : 0,
      clozeWrongCount: source === 'cloze' ? 1 : 0,
      isMastered: false,
      lastMistakeSource: source,
      lastMistakeAt: now,
      masteredAt: null,
      updatedAt: now,
    });
  }

  saveLocalVocabMistakeBank(list);
  scheduleVocabMistakeBankCloudPush();
  return list;
}

export function recordVocabSuccess(cardId: string): VocabMistakeRecord[] {
  const cleanId = (cardId || '').trim();
  if (!cleanId) return loadLocalVocabMistakeBank();

  const list = loadLocalVocabMistakeBank();
  const idx = list.findIndex((r) => r.cardId === cleanId);
  if (idx < 0 || list[idx].isMastered) return list;

  const now = Date.now();
  const nextConsecutive = list[idx].consecutiveCorrect + 1;
  const mastered = nextConsecutive >= MASTER_STREAK_THRESHOLD;

  list[idx] = {
    ...list[idx],
    consecutiveCorrect: nextConsecutive,
    isMastered: mastered,
    masteredAt: mastered ? now : null,
    updatedAt: now,
  };

  saveLocalVocabMistakeBank(list);
  scheduleVocabMistakeBankCloudPush();
  return list;
}

export async function removeVocabMistake(cardId: string): Promise<VocabMistakeRecord[]> {
  const list = loadLocalVocabMistakeBank();
  const filtered = list.filter((r) => r.cardId !== cardId);
  saveLocalVocabMistakeBank(filtered);

  try {
    const token = await getSupabaseAccessToken();
    if (token) {
      await fetch('/api/community', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          action: 'delete_vocab_mistake',
          cardId,
        }),
      });
    }
  } catch {}

  return filtered;
}

export async function clearAllVocabMistakes(): Promise<void> {
  saveLocalVocabMistakeBank([]);
  try {
    const token = await getSupabaseAccessToken();
    if (token) {
      await fetch('/api/community', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          action: 'clear_vocab_mistakes',
        }),
      });
    }
  } catch {}
}

export async function pushVocabMistakeBankToCloud(): Promise<boolean> {
  try {
    const token = await getSupabaseAccessToken();
    if (!token) return false;
    const records = loadLocalVocabMistakeBank();
    if (records.length === 0) return true;

    const res = await fetch('/api/community', {
      method: 'POST',
      cache: 'no-store',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        action: 'upsert_vocab_mistakes',
        mistakes: records,
      }),
    });

    if (!res.ok) return false;
    const data = await res.json().catch(() => null);
    return Boolean(data?.tableReady);
  } catch {
    return false;
  }
}

export async function syncVocabMistakeBankFromCloud(): Promise<VocabMistakeRecord[]> {
  const local = loadLocalVocabMistakeBank();
  try {
    const token = await getSupabaseAccessToken();
    if (!token) return local;

    const res = await fetch('/api/community?action=my_vocab_mistakes', {
      method: 'GET',
      cache: 'no-store',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    if (!res.ok) return local;
    const data = await res.json().catch(() => null);
    if (!data?.tableReady || !Array.isArray(data?.mistakes)) return local;

    const mergedMap = new Map<string, VocabMistakeRecord>();
    for (const l of local) {
      mergedMap.set(l.cardId, l);
    }

    for (const rawCloud of data.mistakes) {
      const c = normalizeRecord(rawCloud);
      if (!c) continue;
      const existing = mergedMap.get(c.cardId);
      if (!existing) {
        mergedMap.set(c.cardId, c);
      } else {
        const useCloudStatus = c.updatedAt >= existing.updatedAt;
        mergedMap.set(c.cardId, {
          cardId: c.cardId,
          word: c.word || existing.word,
          reading: c.reading || existing.reading,
          meaning: c.meaning || existing.meaning,
          hanViet: c.hanViet || existing.hanViet,
          mistakeCount: Math.max(existing.mistakeCount, c.mistakeCount),
          srsHardCount: Math.max(existing.srsHardCount, c.srsHardCount),
          quizWrongCount: Math.max(existing.quizWrongCount, c.quizWrongCount),
          fillWrongCount: Math.max(existing.fillWrongCount, c.fillWrongCount),
          clozeWrongCount: Math.max(existing.clozeWrongCount, c.clozeWrongCount),
          consecutiveCorrect: useCloudStatus ? c.consecutiveCorrect : existing.consecutiveCorrect,
          isMastered: useCloudStatus ? c.isMastered : existing.isMastered,
          lastMistakeSource:
            c.lastMistakeAt >= existing.lastMistakeAt
              ? c.lastMistakeSource
              : existing.lastMistakeSource,
          lastMistakeAt: Math.max(existing.lastMistakeAt, c.lastMistakeAt),
          masteredAt: useCloudStatus ? c.masteredAt : existing.masteredAt,
          updatedAt: Math.max(existing.updatedAt, c.updatedAt),
        });
      }
    }

    const merged = Array.from(mergedMap.values());
    saveLocalVocabMistakeBank(merged);
    if (local.length > 0) {
      void pushVocabMistakeBankToCloud();
    }
    return merged;
  } catch {
    return local;
  }
}
