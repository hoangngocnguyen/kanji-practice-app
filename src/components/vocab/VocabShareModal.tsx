import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, Check, Copy, ExternalLink, Globe, Loader2, Share2, X } from 'lucide-react';
import { useVocab } from '../../context/VocabContext';
import { useAuth } from '../../context/AuthContext';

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
  const shareUrl = targetFolder.shareSlug
    ? `${window.location.origin}/share/${targetFolder.shareSlug}`
    : '';

  const handlePublishOrRepublish = async () => {
    setError(null);
    setStatusMsg(null);
    setBusy(true);
    try {
      const slug = await publishVocabFolderPublicly(targetFolder.id);
      const msg = targetFolder.isPublic
        ? 'Đã cập nhật bản chia sẻ mới nhất!'
        : 'Đã xuất bản bộ từ vựng công khai!';
      setStatusMsg(msg);
      onNotice?.(`${msg} (/share/${slug})`);
    } catch (err: any) {
      setError(err?.message || 'Không thể xuất bản chia sẻ bộ từ vựng.');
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
      setStatusMsg('Đã tắt chia sẻ công khai.');
      onNotice?.(`Đã tắt chia sẻ công khai "${targetFolder.name}".`);
    } catch (err: any) {
      setError(err?.message || 'Không thể tắt chia sẻ công khai.');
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
      setStatusMsg(`Link chia sẻ: ${shareUrl}`);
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
            <span className="truncate">Chia sẻ bộ từ vựng: {targetFolder.name}</span>
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-lg cursor-pointer shrink-0"
            aria-label="Đóng"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {!supabaseEnabled ? (
          <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 text-xs text-amber-900 dark:text-amber-200 space-y-1">
            <p className="font-bold">Chưa bật kết nối Cloud</p>
            <p>
              Tính năng chia sẻ công khai cần cấu hình Supabase. Bạn vẫn có thể dùng nút{' '}
              <strong>Xuất JSON</strong> để gửi trực tiếp cho bạn bè.
            </p>
          </div>
        ) : !user ? (
          <div className="space-y-4 text-xs text-slate-600 dark:text-slate-300">
            <p className="leading-relaxed">
              Vui lòng đăng nhập tài khoản để xuất bản liên kết chia sẻ công khai cho bộ từ vựng{' '}
              <strong className="text-slate-900 dark:text-slate-100">{targetFolder.name}</strong> ({totalCards} từ).
            </p>
            <button
              type="button"
              onClick={() => {
                onClose();
                openAuthModal('login');
              }}
              className="w-full py-2.5 bg-teal-700 hover:bg-teal-800 text-white font-bold rounded-xl cursor-pointer transition-colors min-h-[42px]"
            >
              Đăng nhập / Đăng ký tài khoản
            </button>
          </div>
        ) : (
          <div className="space-y-4 text-xs">
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="font-bold text-slate-900 dark:text-slate-100 truncate">{targetFolder.name}</div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
                  Bao gồm {totalCards} từ vựng &amp; ví dụ Cloze (không kèm tiến độ cá nhân)
                </div>
              </div>
              <span
                className={`text-[11px] font-bold shrink-0 ${
                  targetFolder.isPublic ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-400'
                }`}
              >
                {targetFolder.isPublic ? 'Đang công khai' : 'Riêng tư'}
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
                  Liên kết chia sẻ công khai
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
                        <span className="text-emerald-700 dark:text-emerald-400">Đã chép</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
                        <span>Chép</span>
                      </>
                    )}
                  </button>
                </div>
                <Link
                  to={`/share/${targetFolder.shareSlug}`}
                  onClick={onClose}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700 dark:text-teal-400 hover:text-teal-900 dark:hover:text-teal-200"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Mở trang chia sẻ cộng đồng</span>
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
                  Tắt chia sẻ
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
                  {targetFolder.isPublic ? 'Cập nhật bản chia sẻ' : 'Tạo link chia sẻ công khai'}
                </span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
