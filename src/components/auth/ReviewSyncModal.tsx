import React from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Cloud,
  GitMerge,
  Loader2,
  RefreshCw,
  WifiOff,
  X,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useDecks } from '../../context/DeckContext';

export const ReviewSyncModal: React.FC = () => {
  const { t } = useTranslation('auth');
  const { reviewSyncGate, retrySyncGate, bypassSyncGate } = useDecks();

  if (!reviewSyncGate.isOpen) return null;

  const { context, stage, summaryText, errorText } = reviewSyncGate;

  const isChecking = stage === 'checking';
  const isMerging = stage === 'merging';
  const isDone = stage === 'done';
  const isError = stage === 'error';

  const heading =
    context === 'start_session'
      ? t('reviewSync.headingStart')
      : t('reviewSync.headingBrowse');

  const subtitle =
    context === 'start_session'
      ? t('reviewSync.subtitleStart')
      : t('reviewSync.subtitleBrowse');

  const steps = [
    {
      id: 'checking',
      label: t('reviewSync.stepChecking'),
      active: isChecking,
      completed: isMerging || isDone,
    },
    {
      id: 'merging',
      label: t('reviewSync.stepMerging'),
      active: isMerging,
      completed: isDone,
    },
    {
      id: 'done',
      label:
        context === 'start_session'
          ? t('reviewSync.stepDoneStart')
          : t('reviewSync.stepDoneBrowse'),
      active: isDone,
      completed: isDone,
    },
  ];

  return (
    <div
      className="fixed inset-0 z-[65] bg-slate-900/55 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150"
      role="dialog"
      aria-modal="true"
      aria-labelledby="review-sync-modal-title"
    >
      <div
        className="bg-white dark:bg-[#131c2e] rounded-2xl max-w-md w-full border border-slate-200 dark:border-slate-700/80 shadow-2xl overflow-hidden animate-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-start justify-between gap-3 bg-slate-50/70 dark:bg-slate-900">
          <div className="flex items-start gap-3 min-w-0">
            <div
              className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${
                isError
                  ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800/70 text-amber-700 dark:text-amber-400'
                  : isDone
                  ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800/70 text-emerald-700 dark:text-emerald-400'
                  : 'bg-teal-50 dark:bg-teal-950/60 border-teal-200 dark:border-teal-800/70 text-teal-700 dark:text-teal-400'
              }`}
            >
              {isError ? (
                <WifiOff className="w-5 h-5" />
              ) : isDone ? (
                <CheckCircle2 className="w-5 h-5" />
              ) : isMerging ? (
                <GitMerge className="w-5 h-5" />
              ) : (
                <Cloud className="w-5 h-5" />
              )}
            </div>
            <div className="min-w-0">
              <h3
                id="review-sync-modal-title"
                className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100 leading-snug"
              >
                {heading}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                {subtitle}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={bypassSyncGate}
            className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-700 rounded-lg transition-colors cursor-pointer shrink-0"
            aria-label={t('reviewSync.closeOfflineAria')}
            title={t('reviewSync.closeOfflineTitle')}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4">
          {!isError ? (
            <div className="space-y-2.5">
              {steps.map((step) => (
                <div
                  key={step.id}
                  className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl border text-xs transition-colors duration-150 ${
                    step.completed
                      ? 'bg-emerald-50/60 dark:bg-emerald-950/50 border-emerald-200/80 dark:border-emerald-800/70 text-emerald-900 dark:text-emerald-200 font-medium'
                      : step.active
                      ? 'bg-teal-50/70 dark:bg-teal-950/60 border-teal-200 dark:border-teal-800/70 text-teal-900 dark:text-teal-200 font-semibold'
                      : 'bg-slate-50/70 dark:bg-slate-900 border-slate-200/70 dark:border-slate-700/80 text-slate-400'
                  }`}
                >
                  <span className="shrink-0 flex items-center justify-center w-4 h-4">
                    {step.completed ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    ) : step.active ? (
                      <Loader2 className="w-4 h-4 text-teal-700 dark:text-teal-400 animate-spin" />
                    ) : (
                      <span className="w-2 h-2 rounded-full bg-slate-300 dark:bg-slate-600" />
                    )}
                  </span>
                  <span className="leading-snug">{step.label}</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2.5 leading-relaxed">
              <AlertCircle className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" />
              <div>
                <div className="font-bold">{t('reviewSync.errorTitle')}</div>
                <p className="text-amber-800 dark:text-amber-300 mt-0.5">{errorText}</p>
              </div>
            </div>
          )}

          {isDone && summaryText && (
            <div className="px-3.5 py-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800/70 text-xs font-medium text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{summaryText}</span>
            </div>
          )}

          {/* Footer Actions */}
          <div className="flex items-center justify-end gap-2 pt-1">
            {isError && (
              <button
                type="button"
                onClick={() => void retrySyncGate()}
                className="px-3.5 py-2 text-xs sm:text-[13px] font-bold text-white bg-teal-700 hover:bg-teal-800 rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>{t('reviewSync.retrySync')}</span>
              </button>
            )}

            {!isDone && (
              <button
                type="button"
                onClick={bypassSyncGate}
                className={`px-3.5 py-2 text-xs sm:text-[13px] font-semibold rounded-xl transition-colors cursor-pointer whitespace-nowrap ${
                  isError
                    ? 'text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700/80'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700/80'
                }`}
              >
                {context === 'start_session'
                  ? t('reviewSync.offlineStart')
                  : t('reviewSync.offlineBrowse')}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
