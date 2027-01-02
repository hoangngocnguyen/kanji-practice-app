export type UiScaleId = 'sm' | 'md' | 'lg' | 'xl';

export const UI_SCALE_STORAGE_KEY = 'luyen_kanji_ui_scale';
export const DEFAULT_UI_SCALE: UiScaleId = 'md';
export const UI_SCALE_UPDATED_EVENT = 'lk-ui-scale-updated';

export interface UiScaleOption {
  id: UiScaleId;
  mobilePercent: string;
  desktopPercent: string;
  mobilePx: number;
  desktopPx: number;
}

export const UI_SCALE_OPTIONS: readonly UiScaleOption[] = [
  { id: 'sm', mobilePercent: '95%', desktopPercent: '95%', mobilePx: 15.2, desktopPx: 15.2 },
  { id: 'md', mobilePercent: '100%', desktopPercent: '106.25%', mobilePx: 16, desktopPx: 17 },
  { id: 'lg', mobilePercent: '107.5%', desktopPercent: '115%', mobilePx: 17.2, desktopPx: 18.4 },
  { id: 'xl', mobilePercent: '112.5%', desktopPercent: '122.5%', mobilePx: 18, desktopPx: 19.6 },
];

export function isValidUiScale(value: unknown): value is UiScaleId {
  return value === 'sm' || value === 'md' || value === 'lg' || value === 'xl';
}

export function readSavedUiScale(): UiScaleId {
  if (typeof window === 'undefined') return DEFAULT_UI_SCALE;
  try {
    const saved = window.localStorage.getItem(UI_SCALE_STORAGE_KEY);
    return isValidUiScale(saved) ? saved : DEFAULT_UI_SCALE;
  } catch {
    return DEFAULT_UI_SCALE;
  }
}

export function applyUiScale(scale: UiScaleId, persist = true): void {
  const normalized: UiScaleId = isValidUiScale(scale) ? scale : DEFAULT_UI_SCALE;

  if (typeof document !== 'undefined') {
    document.documentElement.setAttribute('data-ui-scale', normalized);
  }

  if (persist && typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(UI_SCALE_STORAGE_KEY, normalized);
    } catch {
      // Ignore storage quota or privacy mode errors
    }
  }

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent<UiScaleId>(UI_SCALE_UPDATED_EVENT, { detail: normalized }));
  }
}

export function resetUiScale(): void {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem(UI_SCALE_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  }
  applyUiScale(DEFAULT_UI_SCALE, false);
}

export function hydrateSavedUiScale(): UiScaleId {
  const scale = readSavedUiScale();
  applyUiScale(scale, false);
  return scale;
}
