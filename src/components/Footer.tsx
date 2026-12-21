import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useLocale } from '../context/LocaleContext';

interface FooterProps {
  onOpenLicenseModal?: () => void;
}

export const Footer: React.FC<FooterProps> = ({ onOpenLicenseModal }) => {
  const { t } = useTranslation('common');
  const { brandName, toLocalePath, isEn } = useLocale();

  return (
    <footer className="mt-5 sm:mt-8 border-t border-slate-200/80 dark:border-slate-700/80 py-3 sm:py-4 text-slate-500 dark:text-slate-400 w-full space-y-2 sm:space-y-2.5">
      <nav
        aria-label={t('footer.catalogAria')}
        className="hidden sm:flex items-center justify-center lg:justify-start flex-wrap gap-x-2.5 gap-y-1 text-xs font-medium text-slate-500 dark:text-slate-400 pb-2 border-b border-slate-200/60 dark:border-slate-700/80"
      >
        <span className="font-semibold text-slate-600 dark:text-slate-300">
          {t('footer.kanjiDictionary')}
        </span>
        {(['n5', 'n4', 'n3', 'n2', 'n1'] as const).map((lvl, idx) => (
          <React.Fragment key={lvl}>
            {idx > 0 && (
              <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">
                ·
              </span>
            )}
            <Link
              to={toLocalePath(`/jlpt/${lvl}`)}
              className="hover:text-teal-700 dark:hover:text-teal-300 font-semibold transition-colors whitespace-nowrap"
            >
              JLPT {lvl.toUpperCase()}
            </Link>
          </React.Fragment>
        ))}
        <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">
          ·
        </span>
        <Link
          to={toLocalePath(isEn ? '/radicals' : '/bo-thu')}
          className="hover:text-teal-700 dark:hover:text-teal-300 font-semibold transition-colors whitespace-nowrap"
        >
          {t('footer.radicalsLink')}
        </Link>
      </nav>

      <div className="w-full flex flex-col lg:flex-row items-center justify-between gap-1 sm:gap-2.5 text-[11px] sm:text-[13px]">
        <p className="text-center lg:text-left leading-snug">
          © {new Date().getFullYear()}{' '}
          <strong className="font-semibold text-slate-700 dark:text-slate-200">
            {brandName}
          </strong>
          <span className="mx-1.5 text-slate-300 dark:text-slate-600" aria-hidden="true">·</span>
          <span>Hoang Ngoc Nguyen</span>
        </p>

        <nav
          aria-label={t('footer.legalAria')}
          className="flex items-center justify-center flex-nowrap gap-x-2 sm:gap-x-2.5 overflow-x-auto max-w-full"
        >
          {onOpenLicenseModal && (
            <>
              <button
                type="button"
                onClick={onOpenLicenseModal}
                className="inline-flex items-center gap-1 py-0.5 text-slate-600 dark:text-slate-300 hover:text-teal-700 dark:hover:text-teal-300 font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <ShieldCheck className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-teal-700 dark:text-teal-400 shrink-0" />
                <span className="sm:hidden">{t('footer.licenseShort')}</span>
                <span className="hidden sm:inline">{t('footer.licenseFull')}</span>
              </button>
              <span className="text-slate-300 dark:text-slate-600 shrink-0" aria-hidden="true">·</span>
            </>
          )}

          <a
            href="https://kanjivg.tagaini.net/"
            target="_blank"
            rel="noopener noreferrer"
            className="py-0.5 hover:text-teal-700 dark:hover:text-teal-300 transition-colors whitespace-nowrap shrink-0"
          >
            KanjiVG
          </a>
          <span className="text-slate-300 dark:text-slate-600 shrink-0" aria-hidden="true">·</span>
          <a
            href="https://kanjiapi.dev/"
            target="_blank"
            rel="noopener noreferrer"
            className="py-0.5 hover:text-teal-700 dark:hover:text-teal-300 transition-colors whitespace-nowrap shrink-0"
          >
            kanjiapi.dev
          </a>
          <span className="text-slate-300 dark:text-slate-600 shrink-0" aria-hidden="true">·</span>
          <a
            href="https://opensource.org/licenses/MIT"
            target="_blank"
            rel="noopener noreferrer"
            className="py-0.5 hover:text-teal-700 dark:hover:text-teal-300 transition-colors whitespace-nowrap shrink-0"
          >
            <span className="sm:hidden">MIT</span>
            <span className="hidden sm:inline">{t('footer.mitLicenseFull')}</span>
          </a>
        </nav>
      </div>
    </footer>
  );
};
