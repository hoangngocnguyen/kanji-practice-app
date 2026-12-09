export interface SpeakJapaneseOptions {
  rate?: number;
  pitch?: number;
  onStart?: () => void;
  onEnd?: () => void;
  onError?: () => void;
}

/**
 * Dừng phát âm Web Speech API đang chạy (nếu có)
 */
export function stopJapaneseSpeech(): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // Ignore errors in browsers without full speechSynthesis support
  }
}

/**
 * Phát âm tiếng Nhật sử dụng Web Speech API, hỗ trợ tùy chỉnh tốc độ và callback kết thúc
 */
export function speakJapanese(text: string, options: SpeakJapaneseOptions = {}): boolean {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    options.onError?.();
    return false;
  }

  const trimmed = (text || '').trim();
  if (!trimmed) {
    options.onError?.();
    return false;
  }

  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(trimmed);
    utterance.lang = 'ja-JP';
    const clampedRate =
      typeof options.rate === 'number' && Number.isFinite(options.rate)
        ? Math.min(1.6, Math.max(0.5, options.rate))
        : 0.85;
    utterance.rate = clampedRate;
    utterance.pitch =
      typeof options.pitch === 'number' && Number.isFinite(options.pitch)
        ? Math.min(1.5, Math.max(0.7, options.pitch))
        : 1.0;

    const voices = window.speechSynthesis.getVoices();
    const jaVoice = voices.find(
      (v) =>
        v.lang.startsWith('ja') ||
        v.lang.includes('JP') ||
        v.name.toLowerCase().includes('japan')
    );
    if (jaVoice) {
      utterance.voice = jaVoice;
    }

    if (options.onStart) utterance.onstart = () => options.onStart?.();
    if (options.onEnd) utterance.onend = () => options.onEnd?.();
    if (options.onError) utterance.onerror = () => options.onError?.();

    window.speechSynthesis.speak(utterance);
    return true;
  } catch (err) {
    console.warn('Lỗi phát âm SpeechSynthesis:', err);
    options.onError?.();
    return false;
  }
}
