import {
  DictViManifest,
  DictViShardData,
  DictViShardKey,
  getDictViShardKey,
} from '../utils/dictViShard';

export interface ViTranslationRecord {
  shortVi: string;
  sensesVi: string[];
  source: string;
}

export interface BatchTranslateCandidate {
  word: string;
  reading: string;
  hanViet?: string;
  jlpt?: string;
  senses: Array<{
    glosses: string[];
    partsOfSpeech?: string[];
  }>;
}

let manifestPromise: Promise<DictViManifest | null> | null = null;
let loadedManifest: DictViManifest | null = null;
const shardPromises = new Map<DictViShardKey, Promise<DictViShardData>>();
const loadedShards = new Map<DictViShardKey, DictViShardData>();
const runtimeViCache = new Map<string, ViTranslationRecord>();
const failedKeys = new Map<string, number>();
const inFlightKeys = new Set<string>();

const FAILED_RETRY_COOLDOWN_MS = 3 * 60 * 1000;

export function makeDictWordKey(word: string, reading: string): string {
  return `${String(word || '').trim()}|${String(reading || '').trim()}`;
}

export function getRuntimeViTranslation(wordKey: string): ViTranslationRecord | null {
  return runtimeViCache.get(wordKey) || null;
}

export function setRuntimeViTranslation(wordKey: string, record: ViTranslationRecord): void {
  if (!wordKey || (!record.shortVi && record.sensesVi.length === 0)) return;
  const shortVi = record.shortVi || record.sensesVi[0] || '';
  const sensesVi = record.sensesVi.length > 0 ? record.sensesVi : [shortVi];
  runtimeViCache.set(wordKey, {
    shortVi,
    sensesVi,
    source: record.source || 'ai',
  });
}

export function getOverlayViTranslationSync(
  word: string,
  reading: string
): ViTranslationRecord | null {
  const key = makeDictWordKey(word, reading);
  const runtime = runtimeViCache.get(key);
  if (runtime) return runtime;

  const shardKey = getDictViShardKey(reading || word);
  const shard = loadedShards.get(shardKey);
  if (!shard) return null;

  const tuple = shard[key];
  if (!tuple || !tuple[0]) return null;
  const shortVi = tuple[0];
  const sensesVi = Array.isArray(tuple[1]) && tuple[1].length > 0 ? tuple[1] : [shortVi];
  return { shortVi, sensesVi, source: 'static' };
}

async function loadManifest(): Promise<DictViManifest | null> {
  if (loadedManifest) return loadedManifest;
  if (!manifestPromise) {
    manifestPromise = fetch('/data/dict_vi/manifest.json', { cache: 'default' })
      .then(async (res) => {
        if (!res.ok) return null;
        const json = (await res.json()) as DictViManifest;
        loadedManifest = json;
        return json;
      })
      .catch(() => null);
  }
  return manifestPromise;
}

async function loadShard(shardKey: DictViShardKey): Promise<DictViShardData> {
  const existing = loadedShards.get(shardKey);
  if (existing) return existing;

  const pending = shardPromises.get(shardKey);
  if (pending) return pending;

  const promise = loadManifest()
    .then(async (manifest) => {
      if (!manifest?.shards || !manifest.shards[shardKey]) {
        const empty: DictViShardData = {};
        loadedShards.set(shardKey, empty);
        return empty;
      }
      const res = await fetch(`/data/dict_vi/${shardKey}.json`, { cache: 'default' });
      if (!res.ok) {
        const empty: DictViShardData = {};
        loadedShards.set(shardKey, empty);
        return empty;
      }
      const data = (await res.json()) as DictViShardData;
      loadedShards.set(shardKey, data || {});
      return data || {};
    })
    .catch(() => {
      const empty: DictViShardData = {};
      loadedShards.set(shardKey, empty);
      return empty;
    });

  shardPromises.set(shardKey, promise);
  return promise;
}

/**
 * Lazy-loads only the Gojuon shard(s) needed for the provided words (Tier 1 static overlay).
 */
export async function ensureDictViShardsForWords(
  items: Array<{ word: string; reading?: string }>
): Promise<void> {
  if (items.length === 0) return;
  const needed = new Set<DictViShardKey>();
  for (const it of items) {
    const k = getDictViShardKey(it.reading || it.word);
    if (!loadedShards.has(k)) needed.add(k);
  }
  if (needed.size === 0) return;
  await Promise.all(Array.from(needed).map((k) => loadShard(k)));
}

export function canRetryTranslateKey(wordKey: string): boolean {
  const failedAt = failedKeys.get(wordKey);
  if (!failedAt) return true;
  if (Date.now() - failedAt > FAILED_RETRY_COOLDOWN_MS) {
    failedKeys.delete(wordKey);
    return true;
  }
  return false;
}

/**
 * Calls POST /api/dictionary in one batched request for words missing Vietnamese meanings.
 * Automatically deduplicates in-flight words and updates the session runtime cache.
 */
export async function translateMissingWordsToVi(
  candidates: BatchTranslateCandidate[],
  signal?: AbortSignal
): Promise<Record<string, ViTranslationRecord>> {
  const result: Record<string, ViTranslationRecord> = {};
  const toSend: BatchTranslateCandidate[] = [];
  const sentKeys: string[] = [];

  for (const item of candidates) {
    if (toSend.length >= 8) break;
    const key = makeDictWordKey(item.word, item.reading);
    if (!item.word || item.senses.length === 0) continue;

    const existing = getOverlayViTranslationSync(item.word, item.reading);
    if (existing) {
      result[key] = existing;
      continue;
    }
    if (inFlightKeys.has(key) || !canRetryTranslateKey(key)) continue;

    inFlightKeys.add(key);
    sentKeys.push(key);
    toSend.push(item);
  }

  if (toSend.length === 0) return result;

  try {
    const res = await fetch('/api/dictionary', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items: toSend }),
      signal,
    });

    if (!res.ok) {
      if (res.status === 429 || res.status === 503 || res.status >= 500) {
        for (const k of sentKeys) failedKeys.set(k, Date.now());
      }
      return result;
    }

    const data = await res.json();
    const translations = (data?.translations || {}) as Record<string, ViTranslationRecord>;

    for (const key of sentKeys) {
      const tr = translations[key];
      if (tr && (tr.shortVi || (Array.isArray(tr.sensesVi) && tr.sensesVi.length > 0))) {
        const clean: ViTranslationRecord = {
          shortVi: String(tr.shortVi || tr.sensesVi[0] || '').trim(),
          sensesVi: Array.isArray(tr.sensesVi) && tr.sensesVi.length > 0
            ? tr.sensesVi.map((s) => String(s || '').trim()).filter(Boolean)
            : [String(tr.shortVi || '').trim()],
          source: String(tr.source || 'ai'),
        };
        setRuntimeViTranslation(key, clean);
        failedKeys.delete(key);
        result[key] = clean;
      } else {
        failedKeys.set(key, Date.now());
      }
    }

    return result;
  } catch (err: any) {
    if (err?.name !== 'AbortError') {
      for (const k of sentKeys) failedKeys.set(k, Date.now());
    }
    return result;
  } finally {
    for (const k of sentKeys) inFlightKeys.delete(k);
  }
}
