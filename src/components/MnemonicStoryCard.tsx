import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Edit3,
  Globe2,
  Layers3,
  Lightbulb,
  Loader2,
  RotateCcw,
  ThumbsUp,
  UserCheck,
} from 'lucide-react';
import { KanjiDecomposition } from '../types/radical';
import { useAuth } from '../context/AuthContext';
import {
  CloudMnemonicItem,
  fetchMnemonicBundle,
  MnemonicBundle,
  resolvePriorityMnemonic,
  savePersonalMnemonic,
  shareCommunityMnemonic,
  toggleMnemonicVote,
} from '../services/mnemonicService';
import { formatUserError } from '../utils/errorFormatter';

interface MnemonicStoryCardProps {
  decomposition: KanjiDecomposition;
  meaning?: string;
}

/**
 * Safely highlights constituent radical characters & Han-Viet keywords using React elements
 * (never raw HTML injection).
 */
function renderHighlightedStory(
  text: string,
  decomposition: KanjiDecomposition
): React.ReactNode {
  const tokens = Array.from(
    new Set(
      [
        ...decomposition.components.map((c) => c.radical),
        ...decomposition.components.map((c) => c.variant || ''),
        ...decomposition.components.map((c) => c.hanViet),
        decomposition.hanViet,
      ]
        .map((t) => (t || '').trim())
        .filter((t) => t.length >= 1)
    )
  ).sort((a, b) => b.length - a.length);

  if (tokens.length === 0 || !text) return text;

  const escaped = tokens.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const regex = new RegExp(`(${escaped.join('|')})`, 'g');
  const parts = text.split(regex);
  const tokenSet = new Set(tokens);

  return parts.map((part, idx) => {
    if (!tokenSet.has(part)) return <React.Fragment key={idx}>{part}</React.Fragment>;
    const isKanjiOrRadical = /^[\u2E80-\u9FFF]$/.test(part);
    return (
      <span
        key={idx}
        className={
          isKanjiOrRadical
            ? 'font-kanji font-bold text-amber-900 dark:text-amber-200 bg-amber-100/80 dark:bg-amber-900/45 px-1 rounded-sm mx-0.5'
            : 'font-bold text-amber-900 dark:text-amber-200'
        }
      >
        {part}
      </span>
    );
  });
}

export const MnemonicStoryCard: React.FC<MnemonicStoryCardProps> = ({
  decomposition,
}) => {
  const { user, requireAuthOrGuard } = useAuth();

  const [bundle, setBundle] = useState<MnemonicBundle | null>(null);
  const [isLoadingBundle, setIsLoadingBundle] = useState<boolean>(true);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [votingId, setVotingId] = useState<string | null>(null);

  const [isEditing, setIsEditing] = useState<boolean>(false);
  const [tempStory, setTempStory] = useState<string>('');
  const [shareToCommunity, setShareToCommunity] = useState<boolean>(false);
  const [showVariants, setShowVariants] = useState<boolean>(false);

  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'error' | 'info';
    text: string;
  } | null>(null);

  useEffect(() => {
    let active = true;
    setIsLoadingBundle(true);
    setIsEditing(false);
    setStatusMessage(null);

    fetchMnemonicBundle(decomposition.kanji)
      .then((res) => {
        if (!active) return;
        setBundle(res);
      })
      .finally(() => {
        if (active) setIsLoadingBundle(false);
      });

    return () => {
      active = false;
    };
  }, [decomposition.kanji, user?.id]);

  const resolved = useMemo(
    () =>
      resolvePriorityMnemonic(
        bundle,
        decomposition.kanji,
        decomposition.mnemonicStory
      ),
    [bundle, decomposition.kanji, decomposition.mnemonicStory]
  );

  const activeCloudStory = useMemo(() => {
    if (!resolved.activeCloudId || !bundle) return null;
    return (
      bundle.communityStories.find((s) => s.id === resolved.activeCloudId) ||
      null
    );
  }, [bundle, resolved.activeCloudId]);

  const handleStartEdit = () => {
    setTempStory(resolved.story);
    setShareToCommunity(false);
    setStatusMessage(null);
    setIsEditing(true);
  };

  const handleInsertRadical = (radical: string, hv: string) => {
    const snippet = hv ? `${radical} (${hv})` : radical;
    setTempStory((prev) => {
      const trimmed = prev.trimEnd();
      return trimmed ? `${trimmed} ${snippet}` : snippet;
    });
  };

  const handleSaveEdit = async () => {
    const clean = tempStory.trim();
    if (clean.length < 5) {
      setStatusMessage({
        type: 'error',
        text: 'Mẹo nhớ cần tối thiểu 5 ký tự để dễ ghi nhớ.',
      });
      return;
    }

    if (shareToCommunity && !user) {
      requireAuthOrGuard('chia sẻ mẹo nhớ lên cộng đồng', () => {
        setShareToCommunity(true);
      });
      return;
    }

    setIsSaving(true);
    setStatusMessage(null);

    try {
      const personalRes = await savePersonalMnemonic(decomposition.kanji, clean);

      let sharedOk = false;
      if (shareToCommunity && user) {
        if (clean.length < 10) {
          setStatusMessage({
            type: 'error',
            text: 'Đã lưu bản riêng, nhưng để chia sẻ cộng đồng cần tối thiểu 10 ký tự.',
          });
        } else {
          await shareCommunityMnemonic(decomposition.kanji, clean);
          sharedOk = true;
        }
      }

      const refreshed = await fetchMnemonicBundle(decomposition.kanji, {
        bypassCache: true,
      });
      setBundle(refreshed);
      setIsEditing(false);

      if (sharedOk) {
        setStatusMessage({
          type: 'success',
          text: 'Đã lưu mẹo riêng và chia sẻ lên kho cộng đồng.',
        });
        setShowVariants(true);
      } else if (!shareToCommunity || clean.length >= 10) {
        setStatusMessage({
          type: 'success',
          text: personalRes.cloudSaved
            ? 'Đã lưu mẹo riêng và đồng bộ lên tài khoản.'
            : 'Đã áp dụng ngay cho riêng bạn trên thiết bị này.',
        });
      }
    } catch (err: unknown) {
      setStatusMessage({
        type: 'error',
        text: formatUserError(err, 'Không thể lưu mẹo nhớ lúc này. Vui lòng thử lại.'),
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleResetPersonal = async () => {
    setIsSaving(true);
    setStatusMessage(null);
    try {
      await savePersonalMnemonic(decomposition.kanji, null);
      const refreshed = await fetchMnemonicBundle(decomposition.kanji, {
        bypassCache: true,
      });
      setBundle(refreshed);
      setIsEditing(false);
      setStatusMessage({
        type: 'info',
        text: 'Đã khôi phục về câu chuyện chung mặc định.',
      });
    } catch (err: unknown) {
      setStatusMessage({
        type: 'error',
        text: formatUserError(err, 'Không thể khôi phục mặc định lúc này.'),
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleVote = async (item: CloudMnemonicItem) => {
    if (!user) {
      requireAuthOrGuard('bình chọn mẹo nhớ hay', () => {});
      return;
    }

    setVotingId(item.id);
    setStatusMessage(null);
    try {
      const res = await toggleMnemonicVote(decomposition.kanji, item.id);
      setBundle((prev) => {
        if (!prev) return prev;
        const updated = prev.communityStories
          .map((storyItem) =>
            storyItem.id === res.mnemonicId
              ? {
                  ...storyItem,
                  viewerVoted: res.voted,
                  votesCount: res.votesCount,
                }
              : storyItem
          )
          .sort((a, b) => b.votesCount - a.votesCount);
        return { ...prev, communityStories: updated };
      });
    } catch (err: unknown) {
      setStatusMessage({
        type: 'error',
        text: formatUserError(err, 'Không thể cập nhật lượt bình chọn lúc này.'),
      });
    } finally {
      setVotingId(null);
    }
  };

  const handleUseAsPersonal = async (storyText: string) => {
    setIsSaving(true);
    setStatusMessage(null);
    try {
      await savePersonalMnemonic(decomposition.kanji, storyText);
      const refreshed = await fetchMnemonicBundle(decomposition.kanji, {
        bypassCache: true,
      });
      setBundle(refreshed);
      setStatusMessage({
        type: 'success',
        text: 'Đã đặt làm mẹo nhớ riêng của bạn.',
      });
    } catch (err: unknown) {
      setStatusMessage({
        type: 'error',
        text: formatUserError(err, 'Không thể lưu mẹo nhớ lúc này.'),
      });
    } finally {
      setIsSaving(false);
    }
  };

  const sourceMetaParts = useMemo(() => {
    switch (resolved.sourceType) {
      case 'personal':
        return [
          'Bản riêng của bạn',
          user ? 'Đồng bộ Cloud' : 'Lưu trên máy',
        ];
      case 'community':
        return [
          'Cộng đồng chia sẻ',
          resolved.authorName || 'Thành viên',
          `${resolved.votesCount ?? 0} hữu ích`,
        ];
      case 'static':
        return ['Kho chuẩn', 'Ghép bộ thủ & Hán-Việt'];
      default:
        return ['Ghép bộ cơ bản', 'Bạn có thể sửa và chia sẻ mẹo riêng'];
    }
  }, [resolved, user]);

  const variantItems = bundle?.communityStories || [];
  const hasStaticExtra = Boolean(
    bundle?.staticStory && bundle.staticStory !== resolved.story
  );
  const totalAlternativeCount =
    variantItems.filter((item) => item.id !== resolved.activeCloudId).length +
    (hasStaticExtra ? 1 : 0);

  return (
    <div className="bg-amber-50/90 dark:bg-amber-950/40 border border-amber-200/90 dark:border-amber-800/70 rounded-2xl p-5 shadow-xs relative overflow-hidden">
      <div className="absolute top-0 right-0 w-32 h-32 bg-amber-200/25 rounded-full blur-2xl pointer-events-none" />

      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3 mb-3 relative">
        <div className="flex items-start gap-2.5 min-w-0">
          <div className="p-2 bg-amber-100 dark:bg-amber-900/45 text-amber-800 dark:text-amber-300 border border-amber-300/90 dark:border-amber-700/80 rounded-xl shrink-0">
            <Lightbulb className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h4 className="text-sm font-extrabold text-amber-950 dark:text-amber-100 leading-snug">
              Mẹo nhớ chữ {decomposition.kanji}
              {decomposition.hanViet ? ` (${decomposition.hanViet})` : ''}
            </h4>
            {/* Zero-pill unboxed metadata with middle-dot separators */}
            <p className="text-xs text-amber-800/85 dark:text-amber-300 font-medium mt-0.5 flex flex-wrap items-center gap-1.5">
              {sourceMetaParts.map((part, i) => (
                <React.Fragment key={i}>
                  {i > 0 && <span aria-hidden="true">·</span>}
                  <span>{part}</span>
                </React.Fragment>
              ))}
            </p>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          {!isEditing ? (
            <button
              type="button"
              onClick={handleStartEdit}
              disabled={isSaving}
              className="px-2.5 py-1.5 text-xs font-bold text-amber-900 dark:text-amber-200 hover:text-amber-950 bg-amber-100 dark:bg-amber-900/45 hover:bg-amber-200 border border-amber-300 dark:border-amber-700/80 rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer shadow-2xs disabled:opacity-60"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Sửa mẹo nhớ</span>
            </button>
          ) : (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleSaveEdit}
                disabled={isSaving}
                className="px-2.5 py-1.5 text-xs font-bold text-emerald-950 bg-emerald-100 dark:bg-emerald-900/45 hover:bg-emerald-200 border border-emerald-300 rounded-xl transition-colors flex items-center gap-1 cursor-pointer shadow-2xs disabled:opacity-60"
              >
                {isSaving ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-700 dark:text-emerald-400" />
                ) : (
                  <Check className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                )}
                <span>Lưu cho tôi</span>
              </button>

              {resolved.sourceType === 'personal' && (
                <button
                  type="button"
                  onClick={handleResetPersonal}
                  disabled={isSaving}
                  className="p-1.5 text-xs text-amber-800 dark:text-amber-300 hover:text-amber-950 bg-amber-100 dark:bg-amber-900/45 hover:bg-amber-200 border border-amber-300 dark:border-amber-700/80 rounded-xl transition-colors cursor-pointer disabled:opacity-60"
                  title="Xóa bản cá nhân & quay về mẹo chung"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              )}

              <button
                type="button"
                onClick={() => setIsEditing(false)}
                disabled={isSaving}
                className="px-2.5 py-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white bg-white dark:bg-[#131c2e] border border-slate-200 dark:border-slate-700/80 rounded-xl transition-colors cursor-pointer"
              >
                Hủy
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Story Content Area */}
      {!isEditing ? (
        <div className="mt-3 p-3.5 bg-white/95 dark:bg-[#131c2e] rounded-xl border border-amber-200/80 dark:border-amber-800/70 text-[15px] text-amber-950 dark:text-amber-100 leading-relaxed font-sans shadow-2xs">
          {isLoadingBundle && resolved.sourceType === 'fallback' ? (
            <div className="space-y-2 animate-pulse py-1">
              <div className="h-3.5 bg-amber-100 dark:bg-amber-900/45 rounded w-5/6" />
              <div className="h-3.5 bg-amber-100/70 dark:bg-amber-900/45 rounded w-2/3" />
            </div>
          ) : (
            <div className="flex flex-col gap-2.5">
              <p className="font-medium leading-relaxed">
                {renderHighlightedStory(resolved.story, decomposition)}
              </p>

              {/* Inline quick upvote for active cloud story + personal reset link */}
              {(activeCloudStory ||
                resolved.sourceType === 'personal' ||
                totalAlternativeCount > 0) && (
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-amber-100 text-xs">
                  <div className="flex items-center gap-3">
                    {activeCloudStory && (
                      <button
                        type="button"
                        onClick={() => handleVote(activeCloudStory)}
                        disabled={votingId === activeCloudStory.id}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border font-semibold transition-colors cursor-pointer ${
                          activeCloudStory.viewerVoted
                            ? 'bg-teal-50 dark:bg-teal-950/60 border-teal-300 dark:border-teal-700/80 text-teal-800 dark:text-teal-300'
                            : 'bg-slate-50 dark:bg-slate-900 hover:bg-amber-50 dark:hover:bg-amber-950/50 border-slate-200 dark:border-slate-700/80 text-slate-700 dark:text-slate-200'
                        }`}
                      >
                        {votingId === activeCloudStory.id ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <ThumbsUp className="w-3.5 h-3.5" />
                        )}
                        <span>
                          {activeCloudStory.viewerVoted ? 'Đã thích' : 'Hữu ích'} ·{' '}
                          {activeCloudStory.votesCount}
                        </span>
                      </button>
                    )}

                    {resolved.sourceType === 'personal' && (
                      <button
                        type="button"
                        onClick={handleResetPersonal}
                        disabled={isSaving}
                        className="inline-flex items-center gap-1 text-amber-800 dark:text-amber-300 hover:text-amber-950 font-semibold underline underline-offset-2 cursor-pointer"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>Quay về mẹo chung</span>
                      </button>
                    )}
                  </div>

                  {totalAlternativeCount > 0 && (
                    <button
                      type="button"
                      onClick={() => setShowVariants((prev) => !prev)}
                      className="inline-flex items-center gap-1 font-bold text-amber-800 dark:text-amber-300 hover:text-amber-950 cursor-pointer"
                    >
                      <span>
                        Xem {totalAlternativeCount} gợi ý khác từ cộng đồng & kho chuẩn
                      </span>
                      {showVariants ? (
                        <ChevronUp className="w-3.5 h-3.5" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5" />
                      )}
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      ) : (
        <div className="mt-3 space-y-2.5">
          <textarea
            value={tempStory}
            onChange={(e) => setTempStory(e.target.value)}
            rows={3}
            maxLength={400}
            className="w-full p-3 bg-white dark:bg-[#131c2e] border border-amber-400 rounded-xl text-sm text-slate-900 dark:text-slate-100 placeholder-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 resize-none font-medium shadow-2xs"
            placeholder="Viết câu chuyện ngắn liên kết các bộ thủ và âm Hán-Việt..."
          />

          {/* Quick insert radical tokens */}
          {decomposition.components.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-amber-900 dark:text-amber-200">
              <span className="font-semibold text-amber-800 dark:text-amber-300">Chèn nhanh bộ thủ:</span>
              {decomposition.components.map((comp, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleInsertRadical(comp.radical, comp.hanViet)}
                  className="px-2 py-0.5 rounded-md bg-white dark:bg-[#131c2e] hover:bg-amber-100 border border-amber-300/80 dark:border-amber-700/80 text-amber-950 dark:text-amber-100 font-medium cursor-pointer transition-colors"
                >
                  + {comp.radical} ({comp.hanViet || 'Bộ'})
                </button>
              ))}
            </div>
          )}

          {/* Share to community toggle */}
          <label className="flex items-start gap-2 p-2.5 rounded-xl bg-white/80 dark:bg-[#131c2e] border border-amber-200/90 dark:border-amber-800/70 text-xs text-amber-950 dark:text-amber-100 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={shareToCommunity}
              onChange={(e) => {
                if (e.target.checked && !user) {
                  requireAuthOrGuard('chia sẻ mẹo nhớ lên cộng đồng', () => {
                    setShareToCommunity(true);
                  });
                  return;
                }
                setShareToCommunity(e.target.checked);
              }}
              className="mt-0.5 rounded border-amber-400 text-teal-700 dark:text-teal-400 focus:ring-teal-500"
            />
            <span className="leading-snug">
              <strong className="inline-flex items-center gap-1">
                <Globe2 className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
                Chia sẻ lên kho cộng đồng
              </strong>
              <span className="block text-[11px] text-amber-800/80 dark:text-amber-300 mt-0.5">
                {user
                  ? 'Bản của bạn được áp dụng ngay lập tức và hiển thị công khai để mọi người cùng bình chọn.'
                  : 'Cần đăng nhập để đăng lên kho chung (bạn vẫn có thể lưu dùng riêng ngay trên máy này).'}
              </span>
            </span>
          </label>
        </div>
      )}

      {/* Status feedback banner */}
      {statusMessage && (
        <div
          className={`mt-2.5 px-3 py-2 rounded-xl text-xs font-medium border ${
            statusMessage.type === 'error'
              ? 'bg-rose-50 dark:bg-rose-950/45 border-rose-200 dark:border-rose-800/70 text-rose-800 dark:text-rose-300'
              : statusMessage.type === 'success'
                ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800/70 text-emerald-800 dark:text-emerald-300'
                : 'bg-white dark:bg-[#131c2e] border-amber-200 dark:border-amber-800/70 text-amber-900 dark:text-amber-200'
          }`}
        >
          {statusMessage.text}
        </div>
      )}

      {/* Community & Alternative Stories Switcher */}
      {showVariants && !isEditing && (
        <div className="mt-3 space-y-2 pt-2 border-t border-amber-200/80 dark:border-amber-800/70">
          {variantItems
            .filter((item) => item.id !== resolved.activeCloudId)
            .map((item) => (
              <div
                key={item.id}
                className="p-3 rounded-xl bg-white/85 dark:bg-[#131c2e] border border-amber-200/80 dark:border-amber-800/70 space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-amber-800/85 dark:text-amber-300 font-semibold">
                  <span className="flex items-center gap-1.5">
                    <span>Cộng đồng</span>
                    <span aria-hidden="true">·</span>
                    <span>{item.authorName}</span>
                    {item.isMine && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-teal-700 dark:text-teal-400">Của bạn</span>
                      </>
                    )}
                  </span>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleVote(item)}
                      disabled={votingId === item.id}
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border transition-colors cursor-pointer ${
                        item.viewerVoted
                          ? 'bg-teal-50 dark:bg-teal-950/60 border-teal-300 dark:border-teal-700/80 text-teal-800 dark:text-teal-300'
                          : 'bg-slate-50 dark:bg-slate-900 hover:bg-amber-50 dark:hover:bg-amber-950/50 border-slate-200 dark:border-slate-700/80 text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      <ThumbsUp className="w-3 h-3" />
                      <span>
                        {item.viewerVoted ? 'Đã thích' : 'Hữu ích'} · {item.votesCount}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleUseAsPersonal(item.story)}
                      disabled={isSaving}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-amber-100 dark:bg-amber-900/45 hover:bg-amber-200 text-amber-900 dark:text-amber-200 border border-amber-300/80 dark:border-amber-700/80 cursor-pointer"
                    >
                      <UserCheck className="w-3 h-3" />
                      <span>Dùng cho tôi</span>
                    </button>
                  </div>
                </div>
                <p className="text-xs sm:text-[13px] text-slate-800 dark:text-slate-100 leading-relaxed">
                  {renderHighlightedStory(item.story, decomposition)}
                </p>
              </div>
            ))}

          {hasStaticExtra && bundle?.staticStory && (
            <div className="p-3 rounded-xl bg-white/85 dark:bg-[#131c2e] border border-amber-200/80 dark:border-amber-800/70 space-y-2">
              <div className="flex items-center justify-between gap-2 text-[11px] text-amber-800/85 dark:text-amber-300 font-semibold">
                <span>Kho chuẩn · Hệ thống biên soạn</span>
                <button
                  type="button"
                  onClick={() => handleUseAsPersonal(bundle.staticStory!)}
                  disabled={isSaving}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-amber-100 dark:bg-amber-900/45 hover:bg-amber-200 text-amber-900 dark:text-amber-200 border border-amber-300/80 dark:border-amber-700/80 cursor-pointer"
                >
                  <UserCheck className="w-3 h-3" />
                  <span>Dùng cho tôi</span>
                </button>
              </div>
              <p className="text-xs sm:text-[13px] text-slate-800 dark:text-slate-100 leading-relaxed">
                {renderHighlightedStory(bundle.staticStory, decomposition)}
              </p>
            </div>
          )}
        </div>
      )}

      {/* Constituent Radicals Strip (clean, high-contrast reference) */}
      <div className="mt-3 pt-3 border-t border-amber-200/80 dark:border-amber-800/70 flex items-center gap-2 flex-wrap text-xs text-amber-900 dark:text-amber-200">
        <span className="flex items-center gap-1 font-bold text-amber-800 dark:text-amber-300">
          <Layers3 className="w-3.5 h-3.5 text-amber-600" />
          Bộ thủ cấu thành:
        </span>
        {decomposition.components.map((comp, i) => (
          <span
            key={i}
            className="px-2 py-0.5 rounded-lg bg-white dark:bg-[#131c2e] border border-amber-200/90 dark:border-amber-800/70 text-amber-950 dark:text-amber-100 font-medium shadow-2xs"
            title={comp.meaning || comp.positionName || ''}
          >
            <span className="font-kanji font-bold">{comp.radical}</span>
            {comp.hanViet ? ` (${comp.hanViet})` : ''}
          </span>
        ))}
      </div>
    </div>
  );
};
