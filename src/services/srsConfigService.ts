import { SrsConfig } from '../types/deck';
import { DEFAULT_SRS_CONFIG } from '../utils/srsAlgorithm';
import { getSupabaseAccessToken } from '../utils/supabaseClient';

export const STORAGE_SRS_CONFIG_KEY = 'kanji_decks_srs_config_v1';
export const SRS_CONFIG_UPDATED_EVENT = 'luyenkanji:srs-config-updated';

export function sanitizeSrsConfig(raw: unknown): SrsConfig {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_SRS_CONFIG };
  const obj = raw as Record<string, unknown>;
  const clamp = (val: unknown, min: number, max: number, fallback: number) => {
    const n = Number(val);
    if (!Number.isFinite(n)) return fallback;
    return Math.floor(Math.max(min, Math.min(max, n)));
  };
  return {
    hardMinutes: clamp(obj.hardMinutes, 1, 1440, DEFAULT_SRS_CONFIG.hardMinutes),
    goodDays: clamp(obj.goodDays, 1, 30, DEFAULT_SRS_CONFIG.goodDays),
    easyDays: clamp(obj.easyDays, 1, 60, DEFAULT_SRS_CONFIG.easyDays),
  };
}

export function loadLocalSrsConfig(): SrsConfig {
  try {
    const raw = localStorage.getItem(STORAGE_SRS_CONFIG_KEY);
    if (raw) {
      return sanitizeSrsConfig(JSON.parse(raw));
    }
  } catch {}
  return { ...DEFAULT_SRS_CONFIG };
}

export function saveLocalSrsConfig(config: SrsConfig): SrsConfig {
  const clean = sanitizeSrsConfig(config);
  try {
    localStorage.setItem(STORAGE_SRS_CONFIG_KEY, JSON.stringify(clean));
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent(SRS_CONFIG_UPDATED_EVENT, { detail: clean }));
    }
  } catch {}
  return clean;
}

export async function fetchCloudSrsConfig(): Promise<SrsConfig | null> {
  try {
    const token = await getSupabaseAccessToken();
    if (!token) return null;
    const res = await fetch('/api/profile', {
      method: 'GET',
      cache: 'no-store',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    if (!res.ok) return null;
    const data = await res.json().catch(() => null);
    if (data?.srsConfig && typeof data.srsConfig === 'object') {
      const clean = saveLocalSrsConfig(data.srsConfig);
      return clean;
    }
    return null;
  } catch {
    return null;
  }
}

export async function pushCloudSrsConfig(config: SrsConfig): Promise<boolean> {
  try {
    const token = await getSupabaseAccessToken();
    if (!token) return false;
    const clean = sanitizeSrsConfig(config);
    const res = await fetch('/api/profile', {
      method: 'PUT',
      cache: 'no-store',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ srsConfig: clean }),
    });
    return res.ok;
  } catch {
    return false;
  }
}
