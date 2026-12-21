import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Trans, useTranslation } from 'react-i18next';
import { AlertCircle, Check, Copy, ExternalLink, Globe, Loader2, Share2, X } from 'lucide-react';
import { useVocab } from '../../context/VocabContext';
import { useAuth } from '../../context/AuthContext';
import { useLocale } from '../../context/LocaleContext';

interface VocabShareModalProps {
  isOpen: boolean;
  folderId: string | null;
  onClose: () => void;
  onNotice?: (message: string) => void;
}

export const VocabShareModal: React.FC<VocabShareModalProps> = ({
  isOpen,
  folderId,
  onClose,
  onNotice,
}) => {
  const { t } = useTranslation(['vocab', 'common']);
  const { toLocalePath } = useLocale();
  const {
    folders,
    getCardsForFolderRecursive,
    publishVocabFolderPublicly,
    unpublishVocabFolderPublicly,
  } = useVocab();
  const { user, supabaseEnabled, openAuthModal } = useAuth();

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  if (!isOpen || !folderId) return null;

  const targetFolder = folders.find((f) => f.id === folderId) || null;
  if (!targetFolder) return null;

  const totalCards = getCardsForFolderRecursive(targetFolder.id).length;
  const sharePath = targetFolder.shareSlug
    ? toLocalePath(`/share/${targetFolder.shareSlug}`)
    : '';
  const shareUrl = sharePath ? `${window.location.origin}${sharePath}` : '';

  const handlePublishOrRepublish = async () => {
    setError(null);
    setStatusMsg(null);
    setBusy(true);
    try {
      const slug = await publishVocabFolderPublicly(targetFolder.id);
      const msg = targetFolder.isPublic
        ? t('shareModal.updatedNotice')
        : t('shareModal.publishedNotice');
      setStatusMsg(msg);
      onNotice?.(`${msg} (${toLocalePath(`/share/${slug}`)})`);
    } catch (err: any) {
      setError(err?.message || t('shareModal.publishError'));
    } finally {
      setBusy(false);
    }
  };

  const handleUnpublish = async () => {
    setError(null);
    setStatusMsg(null);
    setBusy(true);
    try {
      await unpublishVocabFolderPublicly(targetFolder.id);
      setStatusMsg(t('shareModal.unpublished'));
      onNotice?.(t('shareModal.unpublishedNotice', { name: targetFolder.name }));
    } catch (err: any) {
      setError(err?.message || t('shareModal.unpublishError'));
    } finally {
      setBusy(false);
    }
  };

  const handleCopyShareUrl = async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 1800);
    } catch {
      setStatusMsg(t('shareModal.linkPrefix', { url: shareUrl }));
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-[#131c2e] rounded-2xl max-w-md w-full p-5 sm:p-6 border border-slate-200 dark:border-slate-700/80 shadow-xl space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3 gap-2">
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2 min-w-0">
            <Share2 className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0" />
            <span className="truncate">
              {t('shareModal.title', { name: targetFolder.name })}
            </span>
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-lg cursor-pointer shrink-0"
            aria-label={t('common:close')}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {!supabaseEnabled ? (
          <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 text-xs text-amber-900 dark:text-amber-200 space-y-1">
            <p className="font-bold">{t('shareModal.cloudDisabledTitle')}</p>
            <p>
              <Trans
                i18nKey="shareModal.cloudDisabledDesc"
                ns="vocab"
                components={{ bold: <strong /> }}
              />
            </p>
          </div>
        ) : !user ? (
          <div className="space-y-4 text-xs text-slate-600 dark:text-slate-300">
            <p className="leading-relaxed">
              <Trans
                i18nKey="shareModal.authPrompt"
                ns="vocab"
                values={{ name: targetFolder.name, count: totalCards }}
                components={{ bold: <strong className="text-slate-900 dark:text-slate-100" /> }}
              />
            </p>
            <button
              type="button"
              onClick={() => {
                onClose();
                openAuthModal('login');
              }}
              className="w-full py-2.5 bg-teal-700 hover:bg-teal-800 text-white font-bold rounded-xl cursor-pointer transition-colors min-h-[42px]"
            >
              {t('shareModal.signInOrUp')}
            </button>
          </div>
        ) : (
          <div className="space-y-4 text-xs">
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="font-bold text-slate-900 dark:text-slate-100 truncate">{targetFolder.name}</div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
                  {t('shareModal.deckSummary', { count: totalCards })}
                </div>
              </div>
              <span
                className={`text-[11px] font-bold shrink-0 ${
                  targetFolder.isPublic ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-400'
                }`}
              >
                {targetFolder.isPublic ? t('shareModal.statusPublic') : t('shareModal.statusPrivate')}
              </span>
            </div>

            {statusMsg && (
              <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800/70 text-emerald-800 dark:text-emerald-300 font-medium">
                {statusMsg}
              </div>
            )}

            {error && (
              <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/45 border border-rose-200 dark:border-rose-800/70 text-rose-700 dark:text-rose-400 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {targetFolder.isPublic && shareUrl && (
              <div className="space-y-2">
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                  {t('shareModal.publicLinkLabel')}
                </label>
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    readOnly
                    value={shareUrl}
                    onFocus={(e) => e.currentTarget.select()}
                    className="flex-1 min-w-0 px-3 py-2 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 rounded-xl text-slate-700 dark:text-slate-200"
                  />
                  <button
                    type="button"
                    onClick={() => void handleCopyShareUrl()}
                    className="px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-[#131c2e] hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700/80 rounded-xl inline-flex items-center gap-1 cursor-pointer shrink-0 min-h-[38px]"
                  >
                    {copiedLink ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                        <span className="text-emerald-700 dark:text-emerald-400">{t('common:copied')}</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
                        <span>{t('shareModal.copyShort')}</span>
                      </>
                    )}
                  </button>
                </div>
                <Link
                  to={sharePath}
                  onClick={onClose}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700 dark:text-teal-400 hover:text-teal-900 dark:hover:text-teal-200"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>{t('shareModal.openCommunityPage')}</span>
                </Link>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              {targetFolder.isPublic && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleUnpublish()}
                  className="px-3.5 py-2 text-xs font-semibold text-rose-700 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/45 hover:bg-rose-100 border border-rose-200 dark:border-rose-800/70 rounded-xl cursor-pointer disabled:opacity-50 min-h-[40px]"
                >
                  {t('shareModal.turnOffShare')}
                </button>
              )}
              <button
                type="button"
                disabled={busy}
                onClick={() => void handlePublishOrRepublish()}
                className="px-4 py-2 text-xs font-bold text-white bg-teal-700 hover:bg-teal-800 rounded-xl inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 min-h-[40px]"
              >
                {busy ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Globe className="w-3.5 h-3.5" />
                )}
                <span>
                  {targetFolder.isPublic
                    ? t('shareModal.updateShare')
                    : t('shareModal.createShare')}
                </span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
