import { useCallback, useEffect, useState } from 'react';

export type SearchHistoryType = 'query' | 'word' | 'kanji';

export interface SearchHistoryItem {
  id: string;
  type: SearchHistoryType;
  label: string;
  reading?: string;
  subtext?: string;
  pick?: string;
  timestamp: number;
}

export interface SearchHistoryInput {
  type: SearchHistoryType;
  label: string;
  reading?: string;
  subtext?: string;
  pick?: string;
}

const STORAGE_KEY = 'luyen_kanji_search_history_v1';
const UPDATE_EVENT = 'luyen_kanji_search_history_updated';
export const MAX_SEARCH_HISTORY_ITEMS = 50;

function truncate(value: string | undefined, maxLen: number): string | undefined {
  if (!value) return undefined;
  const trimmed = value.replace(/\s+/g, ' ').trim();
  if (!trimmed) return undefined;
  return trimmed.length > maxLen ? `${trimmed.slice(0, maxLen - 1)}…` : trimmed;
}

export function buildSearchHistoryId(input: SearchHistoryInput): string {
  const cleanLabel = input.label.trim();
  if (input.type === 'word') {
    const cleanReading = (input.reading || cleanLabel).trim();
    return `word:${cleanLabel}|${cleanReading}`;
  }
  if (input.type === 'kanji') {
    return `kanji:${cleanLabel}`;
  }
  return `query:${cleanLabel.toLowerCase()}`;
}

function isValidItem(value: unknown): value is SearchHistoryItem {
  if (!value || typeof value !== 'object') return false;
  const item = value as Record<string, unknown>;
  return (
    typeof item.id === 'string' &&
    (item.type === 'query' || item.type === 'word' || item.type === 'kanji') &&
    typeof item.label === 'string' &&
    item.label.trim().length > 0 &&
    typeof item.timestamp === 'number' &&
    Number.isFinite(item.timestamp)
  );
}

export function readSearchHistory(): SearchHistoryItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(isValidItem)
      .sort((a, b) => b.timestamp - a.timestamp)
      .slice(0, MAX_SEARCH_HISTORY_ITEMS);
  } catch {
    return [];
  }
}

function writeSearchHistory(items: SearchHistoryItem[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(items.slice(0, MAX_SEARCH_HISTORY_ITEMS))
    );
  } catch {
    // Ignore storage quota or private browsing errors
  }
  try {
    window.dispatchEvent(new CustomEvent(UPDATE_EVENT));
  } catch {
    // Ignore environments without CustomEvent
  }
}

export function recordSearchHistoryItem(input: SearchHistoryInput): SearchHistoryItem[] {
  const cleanLabel = truncate(input.label, 80);
  if (!cleanLabel) return readSearchHistory();

  const id = buildSearchHistoryId({ ...input, label: cleanLabel });
  const current = readSearchHistory();
  const existing = current.find((item) => item.id === id);

  const nextItem: SearchHistoryItem = {
    id,
    type: input.type,
    label: cleanLabel,
    reading: truncate(input.reading, 80) ?? existing?.reading,
    subtext: truncate(input.subtext, 90) ?? existing?.subtext,
    pick: input.pick ?? existing?.pick,
    timestamp: Date.now(),
  };

  const nextList = [nextItem, ...current.filter((item) => item.id !== id)].slice(
    0,
    MAX_SEARCH_HISTORY_ITEMS
  );
  writeSearchHistory(nextList);
  return nextList;
}

export function removeSearchHistoryItem(id: string): SearchHistoryItem[] {
  const nextList = readSearchHistory().filter((item) => item.id !== id);
  writeSearchHistory(nextList);
  return nextList;
}

export function clearSearchHistory(): void {
  writeSearchHistory([]);
}

export function getSearchHistoryUrl(item: SearchHistoryItem): string {
  const q = encodeURIComponent(item.label);
  if (item.type === 'word') {
    const pick = item.pick || `${item.label}|${item.reading || item.label}`;
    return `/search?q=${q}&mode=vocab&pick=${encodeURIComponent(pick)}`;
  }
  if (item.type === 'kanji') {
    return `/search?q=${q}&mode=kanji`;
  }
  return `/search?q=${q}`;
}

export function useSearchHistory() {
  const [items, setItems] = useState<SearchHistoryItem[]>(() => readSearchHistory());

  useEffect(() => {
    const sync = () => {
      setItems(readSearchHistory());
    };
    const handleStorage = (e: StorageEvent) => {
      if (e.key === null || e.key === STORAGE_KEY) {
        sync();
      }
    };
    window.addEventListener(UPDATE_EVENT, sync);
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener(UPDATE_EVENT, sync);
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  const recordItem = useCallback((input: SearchHistoryInput) => {
    const next = recordSearchHistoryItem(input);
    setItems(next);
  }, []);

  const removeItem = useCallback((id: string) => {
    const next = removeSearchHistoryItem(id);
    setItems(next);
  }, []);

  const clearAll = useCallback(() => {
    clearSearchHistory();
    setItems([]);
  }, []);

  return {
    items,
    recordItem,
    removeItem,
    clearAll,
  };
}
