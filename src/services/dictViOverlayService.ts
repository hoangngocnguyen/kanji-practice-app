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

const LOCAL_CACHE_STORAGE_KEY = 'luyenkanji_dict_vi_cache_v1';
const MAX_LOCAL_CACHE_ENTRIES = 1500;
const FAILED_RETRY_COOLDOWN_MS = 25 * 1000;

let manifestPromise: Promise<DictViManifest | null> | null = null;
let loadedManifest: DictViManifest | null = null;
const shardPromises = new Map<DictViShardKey, Promise<DictViShardData>>();
const loadedShards = new Map<DictViShardKey, DictViShardData>();
const runtimeViCache = new Map<string, ViTranslationRecord>();
const failedKeys = new Map<string, number>();
const inFlightWordPromises = new Map<string, Promise<ViTranslationRecord | null>>();
const listeners = new Set<(updatedKeys: string[]) => void>();
let localCacheHydrated = false;
let persistTimer: number | null = null;

function hydrateLocalCache(): void {
  if (localCacheHydrated) return;
  localCacheHydrated = true;
  if (typeof window === 'undefined' || !window.localStorage) return;

  try {
    const raw = window.localStorage.getItem(LOCAL_CACHE_STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw) as Record<string, [string] | [string, string[], string?]>;
    if (!parsed || typeof parsed !== 'object') return;

    for (const [key, tuple] of Object.entries(parsed)) {
      if (!key || !Array.isArray(tuple) || !tuple[0]) continue;
      const shortVi = String(tuple[0]).trim();
      if (!shortVi) continue;
      const sensesVi =
        Array.isArray(tuple[1]) && tuple[1].length > 0
          ? tuple[1].map((s) => String(s || '').trim()).filter(Boolean)
          : [shortVi];
      const source = typeof tuple[2] === 'string' ? tuple[2] : 'local-cache';
      runtimeViCache.set(key, { shortVi, sensesVi, source });
    }
  } catch {
    // Ignore corrupted storage or private-browsing access errors
  }
}

function schedulePersistLocalCache(): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  if (persistTimer !== null) return;

  persistTimer = window.setTimeout(() => {
    persistTimer = null;
    try {
      while (runtimeViCache.size > MAX_LOCAL_CACHE_ENTRIES) {
        const oldestKey = runtimeViCache.keys().next().value;
        if (!oldestKey) break;
        runtimeViCache.delete(oldestKey);
      }

      const compact: Record<string, [string] | [string, string[]]> = {};
      for (const [key, val] of runtimeViCache.entries()) {
        if (!val.shortVi) continue;
        compact[key] =
          val.sensesVi.length === 1 && val.sensesVi[0] === val.shortVi
            ? [val.shortVi]
            : [val.shortVi, val.sensesVi];
      }
      window.localStorage.setItem(LOCAL_CACHE_STORAGE_KEY, JSON.stringify(compact));
    } catch {
      // Ignore quota exceeded / private mode errors gracefully
    }
  }, 250);
}

function notifyListeners(updatedKeys: string[]): void {
  if (updatedKeys.length === 0 || listeners.size === 0) return;
  for (const listener of listeners) {
    try {
      listener(updatedKeys);
    } catch {
      // Keep notifying other listeners
    }
  }
}

/**
 * Subscribe to newly resolved Vietnamese translations from any component
 * (Header autocomplete, Search page, Detail view) so UI updates in lockstep.
 */
export function subscribeViTranslations(listener: (updatedKeys: string[]) => void): () => void {
  hydrateLocalCache();
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function makeDictWordKey(word: string, reading: string): string {
  return `${String(word || '').trim()}|${String(reading || '').trim()}`;
}

export function getRuntimeViTranslation(wordKey: string): ViTranslationRecord | null {
  hydrateLocalCache();
  return runtimeViCache.get(wordKey) || null;
}

export function setRuntimeViTranslation(wordKey: string, record: ViTranslationRecord): void {
  hydrateLocalCache();
  if (!wordKey || (!record.shortVi && record.sensesVi.length === 0)) return;
  const shortVi = String(record.shortVi || record.sensesVi[0] || '').trim();
  if (!shortVi) return;
  const sensesVi =
    Array.isArray(record.sensesVi) && record.sensesVi.length > 0
      ? record.sensesVi.map((s) => String(s || '').trim()).filter(Boolean)
      : [shortVi];

  const prev = runtimeViCache.get(wordKey);
  const unchanged =
    prev &&
    prev.shortVi === shortVi &&
    prev.sensesVi.length === sensesVi.length &&
    prev.sensesVi.every((v, i) => v === sensesVi[i]);

  if (unchanged) return;

  // Move to end for LRU eviction order
  runtimeViCache.delete(wordKey);
  runtimeViCache.set(wordKey, {
    shortVi,
    sensesVi,
    source: record.source || 'ai',
  });
  schedulePersistLocalCache();
}

export function getOverlayViTranslationSync(
  word: string,
  reading: string
): ViTranslationRecord | null {
  hydrateLocalCache();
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
  hydrateLocalCache();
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
 * Shares in-flight promises across concurrent callers (Header + Search page + Detail view),
 * persists results in localStorage, and broadcasts updates to all subscribed components.
 * Deliberately does NOT abort an in-flight batch on caller unmount so results are never lost.
 */
export async function translateMissingWordsToVi(
  candidates: BatchTranslateCandidate[],
  _signal?: AbortSignal
): Promise<Record<string, ViTranslationRecord>> {
  hydrateLocalCache();

  const result: Record<string, ViTranslationRecord> = {};
  const waitingPromises: Array<Promise<void>> = [];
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

    const inFlight = inFlightWordPromises.get(key);
    if (inFlight) {
      waitingPromises.push(
        inFlight.then((rec) => {
          if (rec) result[key] = rec;
        })
      );
      continue;
    }

    if (!canRetryTranslateKey(key)) continue;

    sentKeys.push(key);
    toSend.push(item);
  }

  if (toSend.length > 0) {
    const resolvers = new Map<string, (val: ViTranslationRecord | null) => void>();
    for (const key of sentKeys) {
      const p = new Promise<ViTranslationRecord | null>((resolve) => {
        resolvers.set(key, resolve);
      });
      inFlightWordPromises.set(key, p);
    }

    const batchWork = (async () => {
      const updatedKeys: string[] = [];
      try {
        const res = await fetch('/api/dictionary', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ items: toSend }),
        });

        if (!res.ok) {
          for (const k of sentKeys) {
            failedKeys.set(k, Date.now());
            resolvers.get(k)?.(null);
          }
          return;
        }

        const data = await res.json();
        const translations = (data?.translations || {}) as Record<string, ViTranslationRecord>;

        for (const key of sentKeys) {
          const tr = translations[key];
          if (tr && (tr.shortVi || (Array.isArray(tr.sensesVi) && tr.sensesVi.length > 0))) {
            const clean: ViTranslationRecord = {
              shortVi: String(tr.shortVi || tr.sensesVi[0] || '').trim(),
              sensesVi:
                Array.isArray(tr.sensesVi) && tr.sensesVi.length > 0
                  ? tr.sensesVi.map((s) => String(s || '').trim()).filter(Boolean)
                  : [String(tr.shortVi || '').trim()],
              source: String(tr.source || 'ai'),
            };
            setRuntimeViTranslation(key, clean);
            failedKeys.delete(key);
            result[key] = clean;
            updatedKeys.push(key);
            resolvers.get(key)?.(clean);
          } else {
            failedKeys.set(key, Date.now());
            resolvers.get(key)?.(null);
          }
        }
      } catch {
        for (const k of sentKeys) {
          failedKeys.set(k, Date.now());
          resolvers.get(k)?.(null);
        }
      } finally {
        for (const k of sentKeys) {
          inFlightWordPromises.delete(k);
        }
        if (updatedKeys.length > 0) {
          notifyListeners(updatedKeys);
        }
      }
    })();

    waitingPromises.push(batchWork);
  }

  if (waitingPromises.length > 0) {
    await Promise.all(waitingPromises);
  }

  return result;
}
