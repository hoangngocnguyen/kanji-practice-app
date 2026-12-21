import React, { useState } from 'react';
import {
  Scissors,
  Layers,
  Zap,
  PenTool,
  ExternalLink,
  Copy,
  Check,
  HelpCircle,
  Laptop,
} from 'lucide-react';
import { Trans, useTranslation } from 'react-i18next';
import { useLocale } from '../context/LocaleContext';
import { ExtensionExporter } from './ExtensionExporter';

export const ExtensionDownloadView: React.FC = () => {
  const { t } = useTranslation(['srs', 'common']);
  const { isEn } = useLocale();
  const [copiedLink, setCopiedLink] = useState<boolean>(false);

  const handleCopyExtensionsUrl = () => {
    navigator.clipboard.writeText('chrome://extensions');
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-150">
      {/* 1. Main Exporter & Download Banner */}
      <ExtensionExporter />

      {/* 2. Key Features Grid */}
      <div className="bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200 dark:border-slate-700/80 shadow-xs p-5 sm:p-6 space-y-4">
        <div className="border-b border-slate-100 dark:border-slate-800 pb-3">
          <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Zap className="w-5 h-5 text-teal-700 dark:text-teal-400" />
            <span>{t('srs:extensionDownload.featuresTitle')}</span>
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            {t('srs:extensionDownload.featuresSubtitle')}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-900 space-y-2">
            <div className="flex items-center gap-2 text-teal-800 dark:text-teal-300 font-bold text-sm">
              <Scissors className="w-4 h-4 text-teal-600" />
              <span>{t('srs:extensionDownload.feat1Title')}</span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              <Trans
                ns="srs"
                i18nKey="extensionDownload.feat1Desc"
                components={{
                  code1: (
                    <code className="bg-white dark:bg-[#131c2e] border border-slate-200 dark:border-slate-700/80 px-1.5 py-0.5 rounded font-mono text-slate-900 dark:text-slate-100 font-bold" />
                  ),
                  code2: (
                    <code className="bg-white dark:bg-[#131c2e] border border-slate-200 dark:border-slate-700/80 px-1.5 py-0.5 rounded font-mono text-slate-900 dark:text-slate-100 font-bold" />
                  ),
                }}
              />
            </p>
          </div>

          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-900 space-y-2">
            <div className="flex items-center gap-2 text-teal-800 dark:text-teal-300 font-bold text-sm">
              <Layers className="w-4 h-4 text-teal-600" />
              <span>{t('srs:extensionDownload.feat2Title')}</span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              {t('srs:extensionDownload.feat2Desc')}
            </p>
          </div>

          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-900 space-y-2">
            <div className="flex items-center gap-2 text-teal-800 dark:text-teal-300 font-bold text-sm">
              <PenTool className="w-4 h-4 text-teal-600" />
              <span>{t('srs:extensionDownload.feat3Title')}</span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              {t('srs:extensionDownload.feat3Desc')}
            </p>
          </div>

          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-900 space-y-2">
            <div className="flex items-center gap-2 text-teal-800 dark:text-teal-300 font-bold text-sm">
              <ExternalLink className="w-4 h-4 text-teal-600" />
              <span>{t('srs:extensionDownload.feat4Title')}</span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              <Trans
                ns="srs"
                i18nKey="extensionDownload.feat4Desc"
                components={{
                  bold1: <strong />,
                  bold2: <strong />,
                  code: (
                    <code className="bg-white dark:bg-[#131c2e] border border-slate-200 dark:border-slate-700/80 px-1 rounded font-mono text-slate-900 dark:text-slate-100">
                      {isEn ? '{{c1::word}}' : '{{c1::từ}}'}
                    </code>
                  ),
                }}
              />
            </p>
          </div>
        </div>
      </div>

      {/* 3. Step-by-Step Installation Guide */}
      <div className="bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200 dark:border-slate-700/80 shadow-xs p-5 sm:p-6 space-y-4">
        <div className="border-b border-slate-100 dark:border-slate-800 pb-3">
          <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Laptop className="w-5 h-5 text-teal-700 dark:text-teal-400" />
            <span>{t('srs:extensionDownload.installTitle')}</span>
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            {t('srs:extensionDownload.installSubtitle')}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Step 1 */}
          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/60 dark:bg-slate-900 space-y-2">
            <div className="flex items-center gap-2">
              <span className="w-7 h-7 rounded-lg bg-teal-100 dark:bg-teal-900/50 text-teal-800 dark:text-teal-300 font-bold text-xs flex items-center justify-center">
                1
              </span>
              <span className="font-bold text-sm text-slate-800 dark:text-slate-100">
                {t('srs:extensionDownload.step1Title')}
              </span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              <Trans
                ns="srs"
                i18nKey="extensionDownload.step1Desc"
                components={{ bold1: <strong />, bold2: <strong /> }}
              />
            </p>
          </div>

          {/* Step 2 */}
          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/60 dark:bg-slate-900 space-y-2">
            <div className="flex items-center gap-2">
              <span className="w-7 h-7 rounded-lg bg-teal-100 dark:bg-teal-900/50 text-teal-800 dark:text-teal-300 font-bold text-xs flex items-center justify-center">
                2
              </span>
              <span className="font-bold text-sm text-slate-800 dark:text-slate-100">
                {t('srs:extensionDownload.step2Title')}
              </span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              {t('srs:extensionDownload.step2Intro')}
            </p>
            <div className="flex items-center gap-2 bg-white dark:bg-[#131c2e] px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700/80 font-mono text-xs">
              <span className="text-teal-900 dark:text-teal-200 font-bold flex-1 select-all">chrome://extensions</span>
              <button
                type="button"
                onClick={handleCopyExtensionsUrl}
                className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer p-0.5"
                title={t('common:copy')}
              >
                {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-normal">
              <Trans
                ns="srs"
                i18nKey="extensionDownload.step2Note"
                components={{ bold: <strong /> }}
              />
            </p>
          </div>

          {/* Step 3 */}
          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/60 dark:bg-slate-900 space-y-2">
            <div className="flex items-center gap-2">
              <span className="w-7 h-7 rounded-lg bg-teal-100 dark:bg-teal-900/50 text-teal-800 dark:text-teal-300 font-bold text-xs flex items-center justify-center">
                3
              </span>
              <span className="font-bold text-sm text-slate-800 dark:text-slate-100">
                {t('srs:extensionDownload.step3Title')}
              </span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              <Trans
                ns="srs"
                i18nKey="extensionDownload.step3Desc"
                components={{ bold: <strong /> }}
              />
            </p>
          </div>
        </div>
      </div>

      {/* 4. Keyboard Shortcuts & Compatibility Note */}
      <div className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-600 dark:text-slate-300">
        <div className="flex items-center gap-2">
          <HelpCircle className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0" />
          <span>
            <Trans
              ns="srs"
              i18nKey="extensionDownload.shortcutNote"
              components={{
                bold: <strong />,
                kbd1: (
                  <kbd className="px-1.5 py-0.5 bg-white dark:bg-[#131c2e] border border-slate-300 dark:border-slate-600 rounded font-mono font-bold text-slate-900 dark:text-slate-100" />
                ),
                kbd2: (
                  <kbd className="px-1.5 py-0.5 bg-white dark:bg-[#131c2e] border border-slate-300 dark:border-slate-600 rounded font-mono font-bold text-slate-900 dark:text-slate-100" />
                ),
              }}
            />
          </span>
        </div>
        <div className="text-slate-500 dark:text-slate-400">
          {t('srs:extensionDownload.compatNote')}
        </div>
      </div>
    </div>
  );
};

