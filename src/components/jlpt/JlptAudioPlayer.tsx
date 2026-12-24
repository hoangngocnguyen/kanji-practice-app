import React, { useEffect, useRef, useState } from 'react';
import { Volume2, Play, Pause, RotateCcw, Lock, Clock } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { JlptExamRunMode, JlptQuestion } from '../../types/jlptExam';
import { resolveOfflineMediaUrl } from '../../services/jlptOfflineDb';

interface JlptAudioPlayerProps {
  question: JlptQuestion;
  runMode: JlptExamRunMode;
  playCount: number;
  onIncrementPlayCount: (questionId: string) => void;
  /** Optional external pre-read countdown completion notification */
  onPreReadDone?: () => void;
  /** Compact single-row mode for viewport-locked exam workspace */
  compact?: boolean;
}

function formatAudioSeconds(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '00:00';
  const total = Math.floor(sec);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const JlptAudioPlayer: React.FC<JlptAudioPlayerProps> = ({
  question,
  runMode,
  playCount,
  onIncrementPlayCount,
  onPreReadDone,
  compact = false,
}) => {
  const { t } = useTranslation('jlpt');
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [resolvedSrc, setResolvedSrc] = useState<string>('');
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentSec, setCurrentSec] = useState(0);
  const [durationSec, setDurationSec] = useState(0);
  const [playbackRate, setPlaybackRate] = useState<number>(1);
  const [preReadLeft, setPreReadLeft] = useState<number>(question.preReadSeconds || 0);
  const [hasCountedThisPlayback, setHasCountedThisPlayback] = useState(false);
  const [ttsSpeaking, setTtsSpeaking] = useState(false);

  const isRealExamLocked = runMode === 'real_exam' && playCount >= 1 && !isPlaying && !ttsSpeaking;
  const hasNativeAudio = Boolean(question.audioUrl && resolvedSrc);

  // Resolve offline IndexedDB media blob if available
  useEffect(() => {
    let active = true;
    let objectUrlToRevoke: string | null = null;

    setIsPlaying(false);
    setTtsSpeaking(false);
    setHasCountedThisPlayback(false);
    setCurrentSec(question.audioStartSec || 0);
    setDurationSec(0);
    setPreReadLeft(question.preReadSeconds || 0);

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }

    if (!question.audioUrl) {
      setResolvedSrc('');
      return;
    }

    resolveOfflineMediaUrl(question.audioUrl).then((res) => {
      if (!active) {
        if (res.isObjectUrl && res.src) URL.revokeObjectURL(res.src);
        return;
      }
      if (res.isObjectUrl) objectUrlToRevoke = res.src;
      setResolvedSrc(res.src);
    });

    return () => {
      active = false;
      if (objectUrlToRevoke) URL.revokeObjectURL(objectUrlToRevoke);
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [question.id, question.audioUrl, question.audioStartSec, question.preReadSeconds]);

  // Pre-read countdown timer for Mondai 2
  useEffect(() => {
    if (!preReadLeft || preReadLeft <= 0) return;
    const timer = window.setInterval(() => {
      setPreReadLeft((prev) => {
        if (prev <= 1) {
          onPreReadDone?.();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [preReadLeft, onPreReadDone]);

  // Keep playbackRate synced
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = runMode === 'real_exam' ? 1 : playbackRate;
    }
  }, [playbackRate, runMode]);

  const handleTogglePlay = () => {
    if (isRealExamLocked) return;

    if (hasNativeAudio && audioRef.current) {
      const el = audioRef.current;
      if (isPlaying) {
        if (runMode === 'practice') {
          el.pause();
          setIsPlaying(false);
        }
        return;
      }

      const startAt = question.audioStartSec || 0;
      if (el.currentTime < startAt || (question.audioEndSec && el.currentTime >= question.audioEndSec)) {
        el.currentTime = startAt;
      }
      if (!hasCountedThisPlayback) {
        onIncrementPlayCount(question.id);
        setHasCountedThisPlayback(true);
      }
      el.play().then(() => setIsPlaying(true)).catch(() => setIsPlaying(false));
      return;
    }

    // Fallback Web Speech Synthesis if question only has script (e.g. built-in N3 sample)
    if (question.script && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      if (ttsSpeaking) {
        if (runMode === 'practice') {
          window.speechSynthesis.cancel();
          setTtsSpeaking(false);
        }
        return;
      }

      window.speechSynthesis.cancel();
      const lines = question.script
        .split('\n')
        .map((l) => l.replace(/^(?:男|女|質問|状況)[:：]\s*/, '').trim())
        .filter(Boolean);
      const utterance = new SpeechSynthesisUtterance(lines.join('。'));
      utterance.lang = 'ja-JP';
      utterance.rate = runMode === 'real_exam' ? 1 : playbackRate;
      utterance.onend = () => setTtsSpeaking(false);
      utterance.onerror = () => setTtsSpeaking(false);

      if (!hasCountedThisPlayback) {
        onIncrementPlayCount(question.id);
        setHasCountedThisPlayback(true);
      }
      setTtsSpeaking(true);
      window.speechSynthesis.speak(utterance);
    }
  };

  const handleReplay = () => {
    if (runMode === 'real_exam') return;
    if (hasNativeAudio && audioRef.current) {
      audioRef.current.currentTime = question.audioStartSec || 0;
      audioRef.current.play().then(() => setIsPlaying(true)).catch(() => {});
    } else if (question.script) {
      window.speechSynthesis.cancel();
      setTtsSpeaking(false);
      window.setTimeout(() => handleTogglePlay(), 60);
    }
  };

  const sliceStart = question.audioStartSec || 0;
  const sliceEnd = question.audioEndSec && question.audioEndSec > sliceStart ? question.audioEndSec : durationSec;
  const effectiveDuration = Math.max(0, sliceEnd - sliceStart);
  const relativePos = Math.max(0, Math.min(effectiveDuration, currentSec - sliceStart));
  const progressPct = effectiveDuration > 0 ? Math.round((relativePos / effectiveDuration) * 100) : 0;

  return (
    <div
      className={
        compact
          ? 'rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/90 dark:bg-slate-900 px-3 py-2 space-y-1.5'
          : 'rounded-2xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/80 dark:bg-slate-900 p-4 space-y-3'
      }
    >
      {preReadLeft > 0 && (
        <div
          className={`flex items-center justify-between gap-2 rounded-lg bg-amber-50 dark:bg-amber-950/45 border border-amber-200 dark:border-amber-800/70 text-amber-900 dark:text-amber-200 text-xs font-semibold ${
            compact ? 'px-2.5 py-1' : 'px-3.5 py-2'
          }`}
        >
          <div className="flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
            <span>{t('audio.preRead')}</span>
          </div>
          <span className="tabular-nums font-bold">{preReadLeft}s</span>
        </div>
      )}

      {hasNativeAudio && (
        <audio
          ref={audioRef}
          src={resolvedSrc}
          preload="auto"
          onLoadedMetadata={(e) => {
            const el = e.currentTarget;
            setDurationSec(el.duration || 0);
            if (question.audioStartSec) {
              el.currentTime = question.audioStartSec;
            }
          }}
          onTimeUpdate={(e) => {
            const el = e.currentTarget;
            setCurrentSec(el.currentTime);
            if (question.audioEndSec && el.currentTime >= question.audioEndSec) {
              el.pause();
              setIsPlaying(false);
            }
          }}
          onEnded={() => setIsPlaying(false)}
        />
      )}

      <div className="flex items-center justify-between gap-2.5">
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleTogglePlay}
            disabled={isRealExamLocked || (!hasNativeAudio && !question.script)}
            className={`${
              compact ? 'min-h-[36px] px-3 py-1.5 rounded-lg' : 'min-h-[42px] px-4 py-2 rounded-xl'
            } text-xs font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
              isRealExamLocked
                ? 'bg-slate-200 dark:bg-slate-700 text-slate-500 dark:text-slate-400 cursor-not-allowed'
                : isPlaying || ttsSpeaking
                ? 'bg-teal-800 text-white'
                : 'bg-teal-700 hover:bg-teal-800 text-white shadow-xs'
            }`}
          >
            {isRealExamLocked ? (
              <Lock className="w-3.5 h-3.5 shrink-0" />
            ) : isPlaying || ttsSpeaking ? (
              <Pause className="w-3.5 h-3.5 shrink-0" />
            ) : (
              <Play className="w-3.5 h-3.5 shrink-0" />
            )}
            <span>
              {isRealExamLocked
                ? t('audio.playedOnce')
                : isPlaying || ttsSpeaking
                ? runMode === 'real_exam'
                  ? t('audio.playing')
                  : t('audio.pause')
                : t('audio.listen')}
            </span>
          </button>

          {runMode === 'practice' && (hasNativeAudio || question.script) && (
            <button
              type="button"
              onClick={handleReplay}
              className={`${
                compact ? 'min-h-[36px] px-2.5 py-1.5 rounded-lg' : 'min-h-[42px] px-3 py-2 rounded-xl'
              } bg-white dark:bg-[#1e293b] hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700/80 text-slate-700 dark:text-slate-200 text-xs font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap`}
              title={t('audio.replayTitle')}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className={compact ? 'hidden sm:inline' : ''}>{t('audio.replay')}</span>
            </button>
          )}
        </div>

        {compact && hasNativeAudio && (
          <div className="flex-1 min-w-[48px] h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
            <div
              className="h-full bg-teal-700 transition-all duration-150"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        )}

        <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 shrink-0">
          {runMode === 'practice' && (
            <div className="flex items-center gap-0.5 bg-white dark:bg-[#131c2e] border border-slate-200 dark:border-slate-700/80 rounded-lg p-0.5">
              {[0.85, 1, 1.2].map((rate) => (
                <button
                  key={rate}
                  type="button"
                  onClick={() => setPlaybackRate(rate)}
                  className={`px-1.5 py-0.5 rounded text-[11px] font-semibold tabular-nums cursor-pointer ${
                    playbackRate === rate
                      ? 'bg-teal-700 text-white'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {rate}x
                </button>
              ))}
            </div>
          )}

          <div className="flex items-center gap-1 tabular-nums font-medium">
            <Volume2 className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400 shrink-0" />
            {hasNativeAudio ? (
              <span>
                {formatAudioSeconds(relativePos)} / {formatAudioSeconds(effectiveDuration)}
              </span>
            ) : question.script ? (
              <span>{t('audio.sampleAudio')}</span>
            ) : (
              <span>{t('audio.noAudio')}</span>
            )}
          </div>
        </div>
      </div>

      {!compact && hasNativeAudio && (
        <div className="w-full h-2 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
          <div
            className="h-full bg-teal-700 transition-all duration-150"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      )}

      {!compact && runMode === 'real_exam' && (
        <p className="text-[11px] text-slate-500 dark:text-slate-400">
          {t('audio.realExamHint')}
        </p>
      )}
    </div>
  );
};
