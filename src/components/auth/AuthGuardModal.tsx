import React, { useEffect } from 'react';
import { Cloud, Lock, LogIn, ShieldCheck, X } from 'lucide-react';
import { Trans, useTranslation } from 'react-i18next';
import { useAuth } from '../../context/AuthContext';
import { useLocale } from '../../context/LocaleContext';

export const AuthGuardModal: React.FC = () => {
  const { t } = useTranslation(['auth', 'common']);
  const { brandName } = useLocale();
  const { authGuardFeature, closeAuthGuard, openAuthModal } = useAuth();

  useEffect(() => {
    if (!authGuardFeature) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeAuthGuard();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [authGuardFeature, closeAuthGuard]);

  if (!authGuardFeature) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150"
      onClick={closeAuthGuard}
    >
      <div
        className="bg-white dark:bg-[#131c2e] rounded-2xl max-w-md w-full border border-slate-200 dark:border-slate-700/80 shadow-2xl overflow-hidden animate-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800/70 text-teal-700 dark:text-teal-400 flex items-center justify-center shrink-0">
              <Lock className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">
                {t('guard.title')}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t('guard.subtitle')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={closeAuthGuard}
            className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-700 rounded-lg transition-colors cursor-pointer"
            aria-label={t('common:close')}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-4 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
          <p>
            <Trans
              i18nKey="guard.body"
              ns="auth"
              values={{ feature: authGuardFeature, brand: brandName }}
              components={{
                bold: <strong className="text-slate-900 dark:text-slate-100" />,
              }}
            />
          </p>

          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700/80 space-y-2 text-xs text-slate-600 dark:text-slate-300">
            <div className="flex items-start gap-2">
              <Cloud className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0 mt-0.5" />
              <span>{t('guard.benefitCloud')}</span>
            </div>
            <div className="flex items-start gap-2">
              <ShieldCheck className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0 mt-0.5" />
              <span>{t('guard.benefitVersion')}</span>
            </div>
          </div>

          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={closeAuthGuard}
              className="px-4 py-2.5 text-xs font-semibold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl transition-colors cursor-pointer"
            >
              {t('guard.continueGuest')}
            </button>
            <button
              type="button"
              onClick={() => openAuthModal('login')}
              className="px-4 py-2.5 text-xs font-bold text-white bg-teal-700 hover:bg-teal-800 rounded-xl transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>{t('guard.signInOrUp')}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
