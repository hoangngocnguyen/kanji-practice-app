import React, { useEffect } from 'react';
import { X, ExternalLink, ShieldCheck, CheckCircle2, AlertTriangle, Database, Code } from 'lucide-react';
import { Trans, useTranslation } from 'react-i18next';

interface LicenseModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const LicenseModal: React.FC<LicenseModalProps> = ({ isOpen, onClose }) => {
  const { t } = useTranslation(['common']);

  useEffect(() => {
    if (!isOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  const handleBackdropClick = (event: React.MouseEvent<HTMLDivElement>) => {
    if (event.target === event.currentTarget) {
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-2.5 sm:p-4"
      onClick={handleBackdropClick}
    >
      <div
        className="bg-white dark:bg-[#131c2e] rounded-xl sm:rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700/80 max-w-2xl w-full max-h-[94vh] sm:max-h-[90vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200"
        onClick={(event) => event.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-3.5 sm:py-4.5 border-b border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="p-2 bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300 rounded-xl border border-teal-200 dark:border-teal-800/70 shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-bold text-slate-800 dark:text-slate-100 truncate">
                {t('common:licenseModal.title')}
              </h3>
              <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 hidden sm:block">
                {t('common:licenseModal.subtitle')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('common:close')}
            className="p-1.5 sm:p-2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-700 rounded-xl transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 sm:space-y-5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
          {/* Section 1: KanjiVG (CC BY-SA 3.0) */}
          <div className="border border-emerald-200 dark:border-emerald-800/70 bg-emerald-50/40 dark:bg-emerald-950/50 rounded-2xl p-4.5 space-y-2.5">
            <div className="flex items-center gap-2 text-emerald-900 dark:text-emerald-200 font-bold text-sm">
              <Code className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
              <span>{t('common:licenseModal.section1Title')}</span>
            </div>
            <ul className="list-disc list-inside space-y-1.5 pl-1 text-slate-700 dark:text-slate-200">
              <li>
                <Trans
                  ns="common"
                  i18nKey="licenseModal.section1Work"
                  components={{
                    bold: <strong />,
                    bold2: <span className="font-semibold" />,
                  }}
                />
              </li>
              <li>
                <Trans
                  ns="common"
                  i18nKey="licenseModal.section1Author"
                  components={{
                    bold: <strong />,
                    bold2: <span className="font-semibold text-slate-900 dark:text-slate-100" />,
                  }}
                />
              </li>
              <li>
                <Trans
                  ns="common"
                  i18nKey="licenseModal.section1Website"
                  components={{
                    bold: <strong />,
                    link: (
                      <a
                        href="https://kanjivg.tagaini.net/"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-teal-700 dark:text-teal-400 hover:underline font-semibold inline-flex items-center gap-0.5"
                      />
                    ),
                    icon: <ExternalLink className="w-2.5 h-2.5" />,
                  }}
                />
              </li>
              <li>
                <Trans
                  ns="common"
                  i18nKey="licenseModal.section1License"
                  components={{
                    bold: <strong />,
                    link: (
                      <a
                        href="https://creativecommons.org/licenses/by-sa/3.0/"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-teal-700 dark:text-teal-400 hover:underline font-semibold inline-flex items-center gap-0.5"
                      />
                    ),
                    icon: <ExternalLink className="w-2.5 h-2.5" />,
                  }}
                />
              </li>
              <li>
                <Trans
                  ns="common"
                  i18nKey="licenseModal.section1ShareAlike"
                  components={{ bold: <strong /> }}
                />
              </li>
            </ul>
          </div>

          {/* Section 2: kanjiapi.dev & EDRDG */}
          <div className="border border-amber-200 dark:border-amber-800/70 bg-amber-50/40 dark:bg-amber-950/40 rounded-2xl p-4.5 space-y-2.5">
            <div className="flex items-center gap-2 text-amber-900 dark:text-amber-200 font-bold text-sm">
              <Database className="w-4 h-4 text-amber-700 dark:text-amber-400" />
              <span>{t('common:licenseModal.section2Title')}</span>
            </div>
            <ul className="list-disc list-inside space-y-1.5 pl-1 text-slate-700 dark:text-slate-200">
              <li>
                <Trans
                  ns="common"
                  i18nKey="licenseModal.section2Api"
                  components={{
                    bold: <strong />,
                    link: (
                      <a
                        href="https://kanjiapi.dev/"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-amber-800 dark:text-amber-300 hover:underline font-semibold inline-flex items-center gap-0.5"
                      />
                    ),
                    icon: <ExternalLink className="w-2.5 h-2.5" />,
                  }}
                />
              </li>
              <li>
                <Trans
                  ns="common"
                  i18nKey="licenseModal.section2Source"
                  components={{ bold: <strong /> }}
                />
              </li>
              <li>
                <Trans
                  ns="common"
                  i18nKey="licenseModal.section2License"
                  components={{ bold: <strong /> }}
                />
              </li>
            </ul>
          </div>

          {/* Section 3: Application Source Code */}
          <div className="border border-teal-200 dark:border-teal-800/70 bg-teal-50/40 dark:bg-teal-950/60 rounded-2xl p-4.5 space-y-2.5">
            <div className="flex items-center gap-2 text-teal-900 dark:text-teal-200 font-bold text-sm">
              <CheckCircle2 className="w-4 h-4 text-teal-700 dark:text-teal-400" />
              <span>{t('common:licenseModal.section3Title')}</span>
            </div>
            <p>
              <Trans
                ns="common"
                i18nKey="licenseModal.section3Para1"
                components={{ bold: <strong /> }}
              />
            </p>
            <p>{t('common:licenseModal.section3Para2')}</p>
          </div>

          {/* Section 4: Disclaimer */}
          <div className="border border-slate-200 dark:border-slate-700/80 bg-slate-50 dark:bg-slate-900 rounded-2xl p-4 space-y-2">
            <div className="flex items-center gap-2 text-slate-800 dark:text-slate-100 font-bold text-xs">
              <AlertTriangle className="w-4 h-4 text-amber-500" />
              <span>{t('common:licenseModal.section4Title')}</span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {t('common:licenseModal.section4Body')}
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 flex items-center justify-between">
          <span className="text-[11px] text-slate-400">
            {t('common:licenseModal.footerNote')}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-teal-800 hover:bg-teal-900 text-white rounded-xl text-xs font-bold cursor-pointer transition-colors shadow-sm"
          >
            {t('common:licenseModal.understandClose')}
          </button>
        </div>
      </div>
    </div>
  );
};

