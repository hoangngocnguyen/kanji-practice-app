import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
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
  Wand2,
} from 'lucide-react';
import { KanjiDecomposition } from '../types/radical';
import { useAuth } from '../context/AuthContext';
import { useTranslation } from 'react-i18next';
import { useLocale } from '../context/LocaleContext';
import { getRadicalDisplayName } from '../data/radicalsEn';
import { getEnglishMeaningsSync } from '../services/kanjiEnService';
import {
  CloudMnemonicItem,
  fetchMnemonicBundle,
  GeneratedAiMnemonic,
  generateAiMnemonic,
  getCachedAiMnemonic,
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
 * Safely highlights constituent radical characters & keywords using React elements
 * (never raw HTML injection).
 */
function renderHighlightedStory(
  text: string,
  decomposition: KanjiDecomposition,
  isEn: boolean
): React.ReactNode {
  const tokens = Array.from(
    new Set(
      [
        ...decomposition.components.map((c) => c.radical),
        ...decomposition.components.map((c) => c.variant || ''),
        ...(isEn ? [] : decomposition.components.map((c) => c.hanViet)),
        ...(isEn ? [] : [decomposition.hanViet]),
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
  meaning,
}) => {
  const { user, requireAuthOrGuard } = useAuth();
  const { isEn, locale } = useLocale();
  const { t } = useTranslation(['kanji', 'common']);

  const [bundle, setBundle] = useState<MnemonicBundle | null>(null);
  const [isLoadingBundle, setIsLoadingBundle] = useState<boolean>(true);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [votingId, setVotingId] = useState<string | null>(null);

  const [aiMnemonic, setAiMnemonic] = useState<GeneratedAiMnemonic | null>(null);
  const [isGeneratingAi, setIsGeneratingAi] = useState<boolean>(false);
  const [aiError, setAiError] = useState<string | null>(null);

  const [isEditing, setIsEditing] = useState<boolean>(false);
  const [tempStory, setTempStory] = useState<string>('');
  const [shareToCommunity, setShareToCommunity] = useState<boolean>(false);
  const [showVariants, setShowVariants] = useState<boolean>(false);

  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'error' | 'info';
    text: string;
  } | null>(null);

  useEffect(() => {
    setAiMnemonic(getCachedAiMnemonic(decomposition.kanji, locale));
    setAiError(null);
  }, [decomposition.kanji, locale]);

  useEffect(() => {
    let active = true;
    setIsLoadingBundle(true);
    setIsEditing(false);
    setStatusMessage(null);

    if (isEn) {
      // Do not display Vietnamese static/community stories in English mode
      setBundle(null);
      setIsLoadingBundle(false);
      return () => {
        active = false;
      };
    }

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
  }, [decomposition.kanji, user?.id, isEn]);

  const resolved = useMemo(() => {
    if (isEn) {
      return {
        story: aiMnemonic?.story || '',
        sourceType: aiMnemonic ? ('static' as const) : ('fallback' as const),
      };
    }
    return resolvePriorityMnemonic(
      bundle,
      decomposition.kanji,
      decomposition.mnemonicStory
    );
  }, [isEn, aiMnemonic, bundle, decomposition.kanji, decomposition.mnemonicStory]);

  const activeCloudStory = useMemo(() => {
    if (isEn || !resolved.activeCloudId || !bundle) return null;
    return (
      bundle.communityStories.find((s) => s.id === resolved.activeCloudId) ||
      null
    );
  }, [isEn, bundle, resolved.activeCloudId]);

  const handleGenerateAiMnemonic = async () => {
    setIsGeneratingAi(true);
    setAiError(null);
    try {
      const enList = getEnglishMeaningsSync(decomposition.kanji);
      const meanings =
        enList.length > 0
          ? enList
          : meaning
            ? meaning.split(/[,;·]/).map((s) => s.trim()).filter(Boolean)
            : [];
      const radicals = decomposition.components.map((c) => {
        const enName = getRadicalDisplayName(c, 'en');
        return enName ? `${c.radical} (${enName})` : c.radical;
      });
      const result = await generateAiMnemonic({
        kanji: decomposition.kanji,
        lang: locale,
        meanings,
        radicals,
      });
      setAiMnemonic(result);
    } catch (err: unknown) {
      setAiError(formatUserError(err, t('mnemonic.aiError')));
    } finally {
      setIsGeneratingAi(false);
    }
  };

  const handleStartEdit = () => {
    setTempStory(resolved.story);
    setShareToCommunity(false);
    setStatusMessage(null);
    setIsEditing(true);
  };

  const handleInsertRadical = (radical: string, label: string) => {
    const snippet = label ? `${radical} (${label})` : radical;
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
        text: t('mnemonic.minLengthError'),
      });
      return;
    }

    if (shareToCommunity && !user) {
      requireAuthOrGuard(t('mnemonic.shareAuthAction'), () => {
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
            text: t('mnemonic.shareMinLengthError'),
          });
        } else {
          await shareCommunityMnemonic(decomposition.kanji, clean);
          sharedOk = true;
        }
      }

      if (!isEn) {
        const refreshed = await fetchMnemonicBundle(decomposition.kanji, {
          bypassCache: true,
        });
        setBundle(refreshed);
      }
      setIsEditing(false);

      if (sharedOk) {
        setStatusMessage({
          type: 'success',
          text: t('mnemonic.savedAndShared'),
        });
        setShowVariants(true);
      } else if (!shareToCommunity || clean.length >= 10) {
        setStatusMessage({
          type: 'success',
          text: personalRes.cloudSaved
            ? t('mnemonic.savedCloud')
            : t('mnemonic.savedLocal'),
        });
      }
    } catch (err: unknown) {
      setStatusMessage({
        type: 'error',
        text: formatUserError(err, t('mnemonic.saveError')),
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
      if (!isEn) {
        const refreshed = await fetchMnemonicBundle(decomposition.kanji, {
          bypassCache: true,
        });
        setBundle(refreshed);
      }
      setIsEditing(false);
      setStatusMessage({
        type: 'info',
        text: t('mnemonic.resetDone'),
      });
    } catch (err: unknown) {
      setStatusMessage({
        type: 'error',
        text: formatUserError(err, t('mnemonic.resetError')),
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleVote = async (item: CloudMnemonicItem) => {
    if (!user) {
      requireAuthOrGuard(t('mnemonic.voteAuthAction'), () => {});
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
        text: formatUserError(err, t('mnemonic.voteError')),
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
        text: t('mnemonic.usePersonalDone'),
      });
    } catch (err: unknown) {
      setStatusMessage({
        type: 'error',
        text: formatUserError(err, t('mnemonic.saveError')),
      });
    } finally {
      setIsSaving(false);
    }
  };

  const sourceMetaParts = useMemo(() => {
    if (isEn) {
      return aiMnemonic
        ? [t('mnemonic.sourceAi'), t('mnemonic.sourceCached')]
        : [t('mnemonic.sourceVisual')];
    }
    switch (resolved.sourceType) {
      case 'personal':
        return [
          t('mnemonic.sourcePersonal'),
          user ? t('mnemonic.sourceCloud') : t('mnemonic.sourceLocal'),
        ];
      case 'community':
        return [
          t('mnemonic.sourceCommunity'),
          resolved.authorName || t('mnemonic.defaultMember'),
          t('mnemonic.votesHelpful', { count: resolved.votesCount ?? 0 }),
        ];
      case 'static':
        return [t('mnemonic.sourceStatic'), t('mnemonic.sourceStaticDesc')];
      default:
        return [t('mnemonic.sourceFallback'), t('mnemonic.sourceFallbackDesc')];
    }
  }, [isEn, aiMnemonic, resolved, user, t]);

  const variantItems = isEn ? [] : bundle?.communityStories || [];
  const hasStaticExtra = Boolean(
    !isEn && bundle?.staticStory && bundle.staticStory !== resolved.story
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
              {t('mnemonic.title', {
                char: decomposition.kanji,
                hvSuffix: !isEn && decomposition.hanViet ? ` (${decomposition.hanViet})` : '',
              })}
            </h4>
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
          {!isEditing && isEn && (
            <button
              type="button"
              onClick={handleGenerateAiMnemonic}
              disabled={isGeneratingAi}
              className="px-3 py-1.5 text-xs font-bold text-white bg-teal-700 hover:bg-teal-800 rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer shadow-2xs disabled:opacity-60"
            >
              {isGeneratingAi ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Wand2 className="w-3.5 h-3.5" />
              )}
              <span>
                {isGeneratingAi
                  ? t('mnemonicAiGenerating')
                  : aiMnemonic
                    ? t('mnemonic.aiRegenerate')
                    : t('mnemonicAiGenerate')}
              </span>
            </button>
          )}

          {!isEditing && !isEn && (
            <button
              type="button"
              onClick={handleStartEdit}
              disabled={isSaving}
              className="px-2.5 py-1.5 text-xs font-bold text-amber-900 dark:text-amber-200 hover:text-amber-950 bg-amber-100 dark:bg-amber-900/45 hover:bg-amber-200 border border-amber-300 dark:border-amber-700/80 rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer shadow-2xs disabled:opacity-60"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>{t('mnemonic.editButton')}</span>
            </button>
          )}

          {isEditing && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleSaveEdit}
                disabled={isSaving}
                className="px-2.5 py-1.5 text-xs font-bold text-emerald-950 dark:text-emerald-100 bg-emerald-100 dark:bg-emerald-900/45 hover:bg-emerald-200 dark:hover:bg-emerald-900/70 border border-emerald-300 dark:border-emerald-700/80 rounded-xl transition-colors flex items-center gap-1 cursor-pointer shadow-2xs disabled:opacity-60"
              >
                {isSaving ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-700 dark:text-emerald-400" />
                ) : (
                  <Check className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                )}
                <span>{t('common:save')}</span>
              </button>

              {resolved.sourceType === 'personal' && (
                <button
                  type="button"
                  onClick={handleResetPersonal}
                  disabled={isSaving}
                  className="p-1.5 text-xs text-amber-800 dark:text-amber-300 hover:text-amber-950 bg-amber-100 dark:bg-amber-900/45 hover:bg-amber-200 border border-amber-300 dark:border-amber-700/80 rounded-xl transition-colors cursor-pointer disabled:opacity-60"
                  title={t('mnemonic.resetTooltip')}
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
                {t('common:cancel')}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Story Content Area */}
      {isEn ? (
        <div className="mt-3 p-4 bg-white/95 dark:bg-[#131c2e] rounded-xl border border-amber-200/80 dark:border-amber-800/70 text-[15px] text-amber-950 dark:text-amber-100 leading-relaxed shadow-2xs space-y-3">
          {isGeneratingAi ? (
            <div className="space-y-2 py-2 flex items-center gap-2.5 text-sm text-teal-700 dark:text-teal-400">
              <Loader2 className="w-4 h-4 animate-spin shrink-0" />
              <span>{t('mnemonic.aiLoading', { char: decomposition.kanji })}</span>
            </div>
          ) : aiError ? (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-rose-700 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/45 border border-rose-200 dark:border-rose-800/70 rounded-xl p-3">
              <div className="flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{aiError}</span>
              </div>
              <button
                type="button"
                onClick={handleGenerateAiMnemonic}
                className="px-3 py-1.5 rounded-lg bg-white dark:bg-[#131c2e] border border-rose-300 dark:border-rose-700 font-bold text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-900/40 shrink-0 cursor-pointer"
              >
                {t('common:retry')}
              </button>
            </div>
          ) : aiMnemonic ? (
            <div className="space-y-2.5">
              <p className="font-medium leading-relaxed">
                {renderHighlightedStory(aiMnemonic.story, decomposition, true)}
              </p>
              {aiMnemonic.keyImagery && (
                <div className="text-xs text-amber-900/85 dark:text-amber-200 bg-amber-50 dark:bg-amber-950/50 border border-amber-200/70 dark:border-amber-800/60 rounded-lg px-3 py-2">
                  <strong className="font-bold">{t('mnemonic.keyImagery')}</strong> {aiMnemonic.keyImagery}
                </div>
              )}
              {aiMnemonic.radicalLinks && aiMnemonic.radicalLinks.length > 0 && (
                <ul className="space-y-1 text-xs text-slate-600 dark:text-slate-300 pt-1">
                  {aiMnemonic.radicalLinks.map((link, idx) => (
                    <li key={idx} className="flex items-start gap-1.5">
                      <span className="text-teal-700 dark:text-teal-400 font-bold">•</span>
                      <span>{link}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ) : (
            <div className="text-sm text-slate-600 dark:text-slate-300 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <span>
                {t('mnemonic.aiPromptPrefix')}{' '}
                <strong className="font-kanji text-slate-900 dark:text-slate-100">{decomposition.kanji}</strong>.
              </span>
            </div>
          )}
        </div>
      ) : !isEditing ? (
        <div className="mt-3 p-3.5 bg-white/95 dark:bg-[#131c2e] rounded-xl border border-amber-200/80 dark:border-amber-800/70 text-[15px] text-amber-950 dark:text-amber-100 leading-relaxed font-sans shadow-2xs">
          {isLoadingBundle && resolved.sourceType === 'fallback' ? (
            <div className="space-y-2 animate-pulse py-1">
              <div className="h-3.5 bg-amber-100 dark:bg-amber-900/45 rounded w-5/6" />
              <div className="h-3.5 bg-amber-100/70 dark:bg-amber-900/45 rounded w-2/3" />
            </div>
          ) : (
            <div className="flex flex-col gap-2.5">
              <p className="font-medium leading-relaxed">
                {renderHighlightedStory(resolved.story, decomposition, false)}
              </p>

              {(activeCloudStory ||
                resolved.sourceType === 'personal' ||
                totalAlternativeCount > 0) && (
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-amber-100 dark:border-amber-900/40 text-xs">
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
                          {activeCloudStory.viewerVoted ? t('mnemonic.liked') : t('mnemonic.helpful')} ·{' '}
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
                        <span>{t('mnemonic.resetButton')}</span>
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
                        {t('mnemonic.showAlternatives', { count: totalAlternativeCount })}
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
            placeholder={t('mnemonic.placeholder')}
          />

          {decomposition.components.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-amber-900 dark:text-amber-200">
              <span className="font-semibold text-amber-800 dark:text-amber-300">{t('mnemonic.quickInsert')}</span>
              {decomposition.components.map((comp, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleInsertRadical(comp.radical, comp.hanViet)}
                  className="px-2 py-0.5 rounded-md bg-white dark:bg-[#131c2e] hover:bg-amber-100 border border-amber-300/80 dark:border-amber-700/80 text-amber-950 dark:text-amber-100 font-medium cursor-pointer transition-colors"
                >
                  + {comp.radical} ({comp.hanViet || t('mnemonic.radicalFallback')})
                </button>
              ))}
            </div>
          )}

          <label className="flex items-start gap-2 p-2.5 rounded-xl bg-white/80 dark:bg-[#131c2e] border border-amber-200/90 dark:border-amber-800/70 text-xs text-amber-950 dark:text-amber-100 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={shareToCommunity}
              onChange={(e) => {
                if (e.target.checked && !user) {
                  requireAuthOrGuard(t('mnemonic.shareAuthAction'), () => {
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
                {t('mnemonic.shareCheckboxTitle')}
              </strong>
              <span className="block text-[11px] text-amber-800/80 dark:text-amber-300 mt-0.5">
                {user
                  ? t('mnemonic.shareCheckboxSignedIn')
                  : t('mnemonic.shareCheckboxGuest')}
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

      {/* Community & Alternative Stories Switcher (VI only) */}
      {!isEn && showVariants && !isEditing && (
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
                    <span>{t('mnemonicCommunity')}</span>
                    <span aria-hidden="true">·</span>
                    <span>{item.authorName}</span>
                    {item.isMine && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-teal-700 dark:text-teal-400">{t('mnemonic.yours')}</span>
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
                        {item.viewerVoted ? t('mnemonic.liked') : t('mnemonic.helpful')} · {item.votesCount}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleUseAsPersonal(item.story)}
                      disabled={isSaving}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-amber-100 dark:bg-amber-900/45 hover:bg-amber-200 text-amber-900 dark:text-amber-200 border border-amber-300/80 dark:border-amber-700/80 cursor-pointer"
                    >
                      <UserCheck className="w-3 h-3" />
                      <span>{t('mnemonic.useForMe')}</span>
                    </button>
                  </div>
                </div>
                <p className="text-xs sm:text-[13px] text-slate-800 dark:text-slate-100 leading-relaxed">
                  {renderHighlightedStory(item.story, decomposition, false)}
                </p>
              </div>
            ))}

          {hasStaticExtra && bundle?.staticStory && (
            <div className="p-3 rounded-xl bg-white/85 dark:bg-[#131c2e] border border-amber-200/80 dark:border-amber-800/70 space-y-2">
              <div className="flex items-center justify-between gap-2 text-[11px] text-amber-800/85 dark:text-amber-300 font-semibold">
                <span>{t('mnemonic.staticHeader')}</span>
                <button
                  type="button"
                  onClick={() => handleUseAsPersonal(bundle.staticStory!)}
                  disabled={isSaving}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-amber-100 dark:bg-amber-900/45 hover:bg-amber-200 text-amber-900 dark:text-amber-200 border border-amber-300/80 dark:border-amber-700/80 cursor-pointer"
                >
                  <UserCheck className="w-3 h-3" />
                  <span>{t('mnemonic.useForMe')}</span>
                </button>
              </div>
              <p className="text-xs sm:text-[13px] text-slate-800 dark:text-slate-100 leading-relaxed">
                {renderHighlightedStory(bundle.staticStory, decomposition, false)}
              </p>
            </div>
          )}
        </div>
      )}

      {/* Constituent Radicals Strip */}
      <div className="mt-3 pt-3 border-t border-amber-200/80 dark:border-amber-800/70 flex items-center gap-2 flex-wrap text-xs text-amber-900 dark:text-amber-200">
        <span className="flex items-center gap-1 font-bold text-amber-800 dark:text-amber-300">
          <Layers3 className="w-3.5 h-3.5 text-amber-600" />
          {t('mnemonic.radicalsLabel')}
        </span>
        {decomposition.components.map((comp, i) => {
          const label = isEn ? getRadicalDisplayName(comp, 'en') : comp.hanViet || '';
          return (
            <span
              key={i}
              className="px-2 py-0.5 rounded-lg bg-white dark:bg-[#131c2e] border border-amber-200/90 dark:border-amber-800/70 text-amber-950 dark:text-amber-100 font-medium shadow-2xs"
              title={isEn ? label : comp.meaning || comp.positionName || ''}
            >
              <span className="font-kanji font-bold">{comp.radical}</span>
              {label ? ` (${label})` : ''}
            </span>
          );
        })}
      </div>
    </div>
  );
};
