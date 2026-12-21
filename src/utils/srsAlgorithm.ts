import { SrsConfig, SrsRating, SrsState } from '../types/deck';

export const DEFAULT_SRS_CONFIG: SrsConfig = {
  hardMinutes: 10,
  goodDays: 1,
  easyDays: 4,
};

export function createInitialSrsState(now = Date.now()): SrsState {
  return {
    dueAt: now,
    intervalMinutes: 0,
    easeFactor: 2.5,
    repetitions: 0,
  };
}

/**
 * Tính toán trạng thái SRS tiếp theo theo thuật toán Anki SM-2 tùy chỉnh 3 mức: Khó / Tốt / Dễ
 */
export function calculateNextSrsState(
  current: SrsState,
  rating: SrsRating,
  config: SrsConfig = DEFAULT_SRS_CONFIG,
  now = Date.now()
): SrsState {
  const MIN_EASE = 1.3;
  let { easeFactor, repetitions, intervalMinutes } = current;

  if (rating === 'hard') {
    // Khó: lặp lại nhanh (mặc định 10 phút), giảm nhẹ ease factor, reset chuỗi liên tiếp
    const nextMinutes = Math.max(1, config.hardMinutes);
    return {
      dueAt: now + nextMinutes * 60 * 1000,
      intervalMinutes: nextMinutes,
      easeFactor: Math.max(MIN_EASE, Number((easeFactor - 0.15).toFixed(2))),
      repetitions: 0,
      lastRating: 'hard',
      lastReviewedAt: now,
    };
  }

  if (rating === 'good') {
    let nextMinutes: number;
    if (repetitions === 0) {
      nextMinutes = Math.max(1, config.goodDays) * 24 * 60;
    } else if (repetitions === 1) {
      nextMinutes = Math.max(2, Math.round(config.goodDays * 2.5)) * 24 * 60;
    } else {
      nextMinutes = Math.round(intervalMinutes * easeFactor);
    }

    return {
      dueAt: now + nextMinutes * 60 * 1000,
      intervalMinutes: nextMinutes,
      easeFactor,
      repetitions: repetitions + 1,
      lastRating: 'good',
      lastReviewedAt: now,
    };
  }

  // rating === 'easy'
  let nextMinutes: number;
  const nextEase = Number((easeFactor + 0.15).toFixed(2));
  if (repetitions === 0) {
    nextMinutes = Math.max(1, config.easyDays) * 24 * 60;
  } else {
    nextMinutes = Math.round(
      Math.max(config.easyDays * 24 * 60, intervalMinutes * nextEase * 1.3)
    );
  }

  return {
    dueAt: now + nextMinutes * 60 * 1000,
    intervalMinutes: nextMinutes,
    easeFactor: nextEase,
    repetitions: repetitions + 1,
    lastRating: 'easy',
    lastReviewedAt: now,
  };
}

export function formatIntervalLabel(minutes: number, locale?: string): string {
  const isEn =
    (locale ?? (typeof document !== 'undefined' ? document.documentElement.lang : 'vi')) === 'en';
  if (minutes < 60) {
    const m = Math.max(1, Math.round(minutes));
    return isEn ? `${m}m` : `${m} phút`;
  }
  const hours = minutes / 60;
  if (hours < 24) {
    const h = Math.round(hours);
    return isEn ? `${h}h` : `${h} giờ`;
  }
  const days = minutes / (60 * 24);
  if (days < 30) {
    const d = Math.round(days);
    return isEn ? (d === 1 ? '1 day' : `${d} days`) : `${d} ngày`;
  }
  const months = days / 30;
  if (months < 12) {
    const mo = months.toFixed(1).replace(/\.0$/, '');
    return isEn ? `${mo} mo` : `${mo} tháng`;
  }
  const years = days / 365;
  const yr = years.toFixed(1).replace(/\.0$/, '');
  return isEn ? `${yr} yr` : `${yr} năm`;
}

export function previewNextIntervals(
  current: SrsState,
  config: SrsConfig = DEFAULT_SRS_CONFIG,
  locale?: string
): Record<SrsRating, string> {
  const now = Date.now();
  return {
    hard: formatIntervalLabel(calculateNextSrsState(current, 'hard', config, now).intervalMinutes, locale),
    good: formatIntervalLabel(calculateNextSrsState(current, 'good', config, now).intervalMinutes, locale),
    easy: formatIntervalLabel(calculateNextSrsState(current, 'easy', config, now).intervalMinutes, locale),
  };
}
