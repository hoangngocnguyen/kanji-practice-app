import React, { useState } from 'react';
import {
  Download,
  Smartphone,
  Share,
  PlusSquare,
  MoreVertical,
  ExternalLink,
  X,
} from 'lucide-react';
import { Trans, useTranslation } from 'react-i18next';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  collapsed?: boolean;
  onMouseEnter?: (e: React.MouseEvent<HTMLElement>, label: string) => void;
  onMouseLeave?: () => void;
  onActionComplete?: () => void;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  collapsed = false,
  onMouseEnter,
  onMouseLeave,
  onActionComplete,
}) => {
  const { t } = useTranslation('common');
  const {
    canInstallNative,
    isInstalled,
    isIOS,
    isAndroid,
    isInIframe,
    promptInstall,
  } = usePWAInstall();
  const [guideMode, setGuideMode] = useState<'ios' | 'android' | null>(null);

  if (isInstalled) return null;
  if (!canInstallNative && !isIOS && !isAndroid) return null;

  const handleClick = async () => {
    if (canInstallNative) {
      const outcome = await promptInstall();
      if (outcome !== 'unavailable') {
        onActionComplete?.();
        return;
      }
    }
    if (isIOS) {
      setGuideMode('ios');
    } else if (isAndroid) {
      setGuideMode('android');
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => void handleClick()}
        onMouseEnter={(e) => onMouseEnter?.(e, t('pwa.installApp'))}
        onMouseLeave={onMouseLeave}
        className={`w-full group relative flex items-center ${
          collapsed ? 'justify-center px-2' : 'gap-3 px-3'
        } py-2 rounded-xl text-xs font-semibold text-teal-800 dark:text-teal-300 bg-teal-50/90 dark:bg-teal-950/60 hover:bg-teal-100/90 dark:hover:bg-teal-900/50 border border-teal-200/80 dark:border-teal-800/70 transition-all cursor-pointer`}
        aria-label={t('pwa.installApp')}
      >
        {canInstallNative ? (
          <Download className="w-4 h-4 shrink-0 text-teal-700 dark:text-teal-400" />
        ) : (
          <Smartphone className="w-4 h-4 shrink-0 text-teal-700 dark:text-teal-400" />
        )}
        {!collapsed && <span className="truncate">{t('pwa.installApp')}</span>}
      </button>

      {guideMode && (
        <div
          onClick={() => setGuideMode(null)}
          className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={t('pwa.guideAria')}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200 dark:border-slate-700/80 shadow-2xl p-5 space-y-4"
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
                {guideMode === 'ios' ? t('pwa.iosTitle') : t('pwa.androidTitle')}
              </h3>
              <button
                type="button"
                onClick={() => setGuideMode(null)}
                className="w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-700/80 text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-100 flex items-center justify-center cursor-pointer"
                aria-label={t('close')}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {guideMode === 'ios' ? (
              <ol className="space-y-3 text-xs text-slate-700 dark:text-slate-200">
                <li className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-teal-700 text-white font-bold text-[11px] flex items-center justify-center shrink-0">
                    1
                  </span>
                  <span className="leading-relaxed">
                    <Trans
                      i18nKey="pwa.iosStep1"
                      ns="common"
                      components={{
                        icon: <Share className="inline w-3.5 h-3.5 text-teal-700 dark:text-teal-400 mx-0.5" />,
                        bold: <strong />,
                      }}
                    />
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-teal-700 text-white font-bold text-[11px] flex items-center justify-center shrink-0">
                    2
                  </span>
                  <span className="leading-relaxed">
                    <Trans
                      i18nKey="pwa.iosStep2"
                      ns="common"
                      components={{
                        icon: <PlusSquare className="inline w-3.5 h-3.5 text-teal-700 dark:text-teal-400 mx-0.5" />,
                        bold: <strong />,
                      }}
                    />
                  </span>
                </li>
              </ol>
            ) : (
              <div className="space-y-3 text-xs text-slate-700 dark:text-slate-200">
                {isInIframe && (
                  <p className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 text-amber-900 dark:text-amber-200 leading-relaxed">
                    <Trans
                      i18nKey="pwa.androidIframeWarning"
                      ns="common"
                      components={{ bold: <strong /> }}
                    />
                  </p>
                )}
                <ol className="space-y-3">
                  <li className="flex items-start gap-2.5">
                    <span className="w-5 h-5 rounded-full bg-teal-700 text-white font-bold text-[11px] flex items-center justify-center shrink-0">
                      1
                    </span>
                    <span className="leading-relaxed">
                      <Trans
                        i18nKey="pwa.androidStep1"
                        ns="common"
                        components={{ bold: <strong /> }}
                      />
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="w-5 h-5 rounded-full bg-teal-700 text-white font-bold text-[11px] flex items-center justify-center shrink-0">
                      2
                    </span>
                    <span className="leading-relaxed">
                      <Trans
                        i18nKey="pwa.androidStep2"
                        ns="common"
                        components={{
                          icon: <MoreVertical className="inline w-3.5 h-3.5 text-teal-700 dark:text-teal-400 mx-0.5" />,
                          bold: <strong />,
                        }}
                      />
                    </span>
                  </li>
                </ol>
              </div>
            )}

            <div className="flex items-center gap-2">
              {guideMode === 'android' && isInIframe && (
                <a
                  href={typeof window !== 'undefined' ? window.location.href : '/'}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 py-2 text-xs font-bold text-teal-800 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/50 border border-teal-200 dark:border-teal-800/70 rounded-xl flex items-center justify-center gap-1.5 transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>{t('pwa.openNewTab')}</span>
                </a>
              )}
              <button
                type="button"
                onClick={() => {
                  setGuideMode(null);
                  onActionComplete?.();
                }}
                className="flex-1 py-2 text-xs font-bold text-white bg-teal-700 hover:bg-teal-800 rounded-xl cursor-pointer transition-colors"
              >
                {t('pwa.gotIt')}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
