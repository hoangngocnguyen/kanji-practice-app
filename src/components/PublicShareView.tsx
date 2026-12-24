import React, { useEffect, useState, useMemo, useRef } from 'react';
import { useParams, useNavigate, useSearchParams, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Globe,
  Download,
  Play,
  ArrowLeft,
  Volume2,
  RotateCw,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  Check,
  Heart,
  UserPlus,
  UserCheck,
  Users,
  X,
  Folder,
  BookMarked,
  ChevronRight as ChevronRightIcon,
} from 'lucide-react';
import {
  fetchPublicSharedDeck,
  isSupabaseConfigured,
  PublicSharedDeckRecord,
} from '../utils/supabaseClient';
import { useDecks } from '../context/DeckContext';
import { useVocab, doesVocabCardMatchQuery } from '../context/VocabContext';
import { useAuth } from '../context/AuthContext';
import { useLocale } from '../context/LocaleContext';
import { usePageLoadingIndicator } from '../context/LoadingContext';
import { PublicShareViewSkeleton } from './PageSkeletons';
import { speakJapanese } from '../utils/speech';
import { cleanMeaningsList, cleanReadingsList } from '../utils/kanjiApi';
import {
  apiGetDeckCommunityMeta,
  apiRecordDeckDownload,
  apiToggleDeckLike,
  apiToggleFollowUser,
  DeckCommunityMeta,
} from '../services/communityService';
import { FolderKanjiItem, KanjiDeckExportBundle, StudyFolder } from '../types/deck';
import { VocabCard, VocabDeckExportBundle, VocabFolder } from '../types/vocab';
import { buildFolderTreeIndex } from '../utils/folderTree';
import { stripAnkiClozeTags } from '../utils/vocabParser';
import { FolderTreeExplorer } from './FolderTreeExplorer';
import { FolderKanjiTable } from './FolderKanjiTable';
import { UserAvatar } from './UserAvatar';
import { InteractiveKanjiText } from './vocab/InteractiveKanjiText';
import { useSelectionSafePointer } from '../utils/selectionInteraction';

interface GuestCard {
  id: string;
  type: 'kanji' | 'compound' | 'vocab';
  front: string;
  hanViet: string;
  reading: string;
  meaning: string;
  exampleJp?: string;
  exampleVi?: string;
}

type PracticeScope =
  | { kind: 'all'; title: string }
  | { kind: 'folder'; folderId: string; title: string; includeSubfolders: boolean };

function buildGuestCardsFromItems(items: FolderKanjiItem[]): GuestCard[] {
  const list: GuestCard[] = [];
  for (const item of items) {
    const cleanReadings = [
      ...cleanReadingsList(item.onReadings),
      ...cleanReadingsList(item.kunReadings),
    ];
    const cleanMeanings = cleanMeaningsList(item.meanings);

    list.push({
      id: `k-${item.id}`,
      type: 'kanji',
      front: item.kanji,
      hanViet: item.hanViet,
      reading: cleanReadings.join(', '),
      meaning: cleanMeanings.join(', '),
    });
    for (const cw of item.compoundWords || []) {
      list.push({
        id: `cw-${cw.id}`,
        type: 'compound',
        front: cw.word,
        hanViet: cw.hanViet,
        reading: cw.reading,
        meaning: cw.meaning,
      });
    }
  }
  return list;
}

function buildGuestCardsFromVocabCards(cards: VocabCard[]): GuestCard[] {
  return cards.map((c) => {
    const firstEx = c.examples?.[0];
    return {
      id: `v-${c.id}`,
      type: 'vocab',
      front: c.word,
      hanViet: c.hanViet || '',
      reading: c.reading || '',
      meaning: c.meaning || '',
      exampleJp: firstEx ? stripAnkiClozeTags(firstEx.jp) : undefined,
      exampleVi: firstEx?.vi || undefined,
    };
  });
}

export const PublicShareView: React.FC = () => {
  const { t } = useTranslation(['srs', 'common']);
  const { showHanViet, toLocalePath } = useLocale();
  const { slug } = useParams<{ slug: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { importDeckBundle } = useDecks();
  const { importVocabBundle } = useVocab();
  const { user, displayName, avatarUrl, openAuthGuard } = useAuth();

  const [record, setRecord] = useState<PublicSharedDeckRecord | null>(null);
  const [meta, setMeta] = useState<DeckCommunityMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [savedSuccess, setSavedSuccess] = useState(false);

  const [showLikers, setShowLikers] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // Latest-intent refs for rapid optimistic toggling without UI locking
  const likeSeqRef = useRef(0);
  const followSeqRef = useRef(0);

  // Guest in-memory flashcard mode
  const [isPracticing, setIsPracticing] = useState(false);
  const [practiceScope, setPracticeScope] = useState<PracticeScope | null>(null);
  const [cardIndex, setCardIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const cardPointer = useSelectionSafePointer();

  useEffect(() => {
    let active = true;
    async function load() {
      if (!slug) {
        setError(t('srs:publicShare.invalidSlug'));
        setLoading(false);
        return;
      }
      if (!isSupabaseConfigured()) {
        setError(t('srs:publicShare.supabaseMissing'));
        setLoading(false);
        return;
      }

      setLoading(true);
      setError(null);
      setActionError(null);
      try {
        const [data, metaData] = await Promise.all([
          fetchPublicSharedDeck(slug),
          apiGetDeckCommunityMeta(slug).catch(() => null),
        ]);
        if (!active) return;
        if (!data) {
          setError(t('srs:publicShare.notFound'));
        } else {
          setRecord(data);
          if (metaData) {
            setMeta(metaData);
          }
        }
      } catch (err: any) {
        if (!active) return;
        setError(err?.message || t('srs:publicShare.loadError'));
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [slug, user?.id, t]);

  const isVocabBundle = useMemo(() => {
    if (!record) return false;
    return (
      record.deck_type === 'vocab' ||
      (record.bundle as VocabDeckExportBundle | undefined)?.appName === 'NekoKanjiVocab'
    );
  }, [record]);

  const kanjiBundle = !isVocabBundle
    ? (record?.bundle as KanjiDeckExportBundle | undefined) || null
    : null;
  const vocabBundle = isVocabBundle
    ? (record?.bundle as VocabDeckExportBundle | undefined) || null
    : null;

  const normalizedFolders: StudyFolder[] = useMemo(() => {
    if (!kanjiBundle) return [];
    const rawFolders = kanjiBundle.folders || [];
    if (rawFolders.length > 0) return rawFolders;
    // Fallback virtual folder for legacy bundles without folder metadata
    return [
      {
        id: kanjiBundle.rootFolderId || 'shared-root',
        parentId: null,
        name: record?.title || t('srs:publicShare.defaultKanjiTitle'),
        sortOrder: 0,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      },
    ];
  }, [kanjiBundle, record?.title, t]);

  const normalizedItems: FolderKanjiItem[] = useMemo(() => {
    if (!kanjiBundle) return [];
    const items = kanjiBundle.items || [];
    if ((kanjiBundle.folders || []).length > 0 || normalizedFolders.length === 0) {
      return items;
    }
    const fallbackId = normalizedFolders[0].id;
    return items.map((it) => ({ ...it, folderId: fallbackId }));
  }, [kanjiBundle, normalizedFolders]);

  const folderTree = useMemo(
    () =>
      buildFolderTreeIndex(
        normalizedFolders,
        normalizedItems,
        kanjiBundle?.rootFolderId
      ),
    [normalizedFolders, normalizedItems, kanjiBundle?.rootFolderId]
  );

  // Vocab normalization helpers
  const normalizedVocabFolders: VocabFolder[] = useMemo(() => {
    if (!vocabBundle) return [];
    const rawFolders = vocabBundle.folders || [];
    if (rawFolders.length > 0) return rawFolders;
    return [
      {
        id: vocabBundle.rootFolderId || 'shared-vocab-root',
        parentId: null,
        name: record?.title || t('srs:publicShare.defaultVocabTitle'),
        sortOrder: 0,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      },
    ];
  }, [vocabBundle, record?.title, t]);

  const normalizedVocabCards: VocabCard[] = useMemo(() => {
    if (!vocabBundle) return [];
    const rawCards = vocabBundle.cards || [];
    if ((vocabBundle.folders || []).length > 0 || normalizedVocabFolders.length === 0) {
      return rawCards;
    }
    const fallbackId = normalizedVocabFolders[0].id;
    return rawCards.map((c) => ({ ...c, folderId: fallbackId }));
  }, [vocabBundle, normalizedVocabFolders]);

  const vocabFolderMap = useMemo(
    () => new Map(normalizedVocabFolders.map((f) => [f.id, f])),
    [normalizedVocabFolders]
  );

  const getVocabCardsRecursive = useMemo(() => {
    const childrenMap = new Map<string | null, VocabFolder[]>();
    normalizedVocabFolders.forEach((f) => {
      const list = childrenMap.get(f.parentId) || [];
      list.push(f);
      childrenMap.set(f.parentId, list);
    });
    return (fid: string): VocabCard[] => {
      const ids = new Set<string>([fid]);
      const queue = [fid];
      while (queue.length > 0) {
        const cur = queue.shift()!;
        const kids = childrenMap.get(cur) || [];
        kids.forEach((k) => {
          if (!ids.has(k.id)) {
            ids.add(k.id);
            queue.push(k.id);
          }
        });
      }
      return normalizedVocabCards.filter((c) => ids.has(c.folderId));
    };
  }, [normalizedVocabFolders, normalizedVocabCards]);

  useEffect(() => {
    setSearchQuery('');
    setIsPracticing(false);
    setPracticeScope(null);
  }, [slug]);

  const folderParam = searchParams.get('folder');
  const activeFolderId = useMemo(() => {
    if (!folderParam) return null;
    if (isVocabBundle) {
      return vocabFolderMap.has(folderParam) ? folderParam : null;
    }
    return folderTree.folderMap.has(folderParam) ? folderParam : null;
  }, [folderParam, isVocabBundle, vocabFolderMap, folderTree.folderMap]);

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }, [activeFolderId]);

  const openFolderDetail = (folderId: string) => {
    const next = new URLSearchParams(searchParams);
    next.set('folder', folderId);
    setSearchParams(next);
  };

  const backToFolderTree = () => {
    const next = new URLSearchParams(searchParams);
    next.delete('folder');
    setSearchParams(next);
  };

  const allGuestCards: GuestCard[] = useMemo(
    () =>
      isVocabBundle
        ? buildGuestCardsFromVocabCards(normalizedVocabCards)
        : buildGuestCardsFromItems(normalizedItems),
    [isVocabBundle, normalizedVocabCards, normalizedItems]
  );

  const practiceCards: GuestCard[] = useMemo(() => {
    if (!practiceScope || practiceScope.kind === 'all') {
      return allGuestCards;
    }
    if (isVocabBundle) {
      const scoped = practiceScope.includeSubfolders
        ? getVocabCardsRecursive(practiceScope.folderId)
        : normalizedVocabCards.filter((c) => c.folderId === practiceScope.folderId);
      return buildGuestCardsFromVocabCards(scoped);
    }
    const scopedItems = practiceScope.includeSubfolders
      ? folderTree.getItemsRecursive(practiceScope.folderId)
      : folderTree.getItemsDirect(practiceScope.folderId);
    return buildGuestCardsFromItems(scopedItems);
  }, [
    practiceScope,
    allGuestCards,
    isVocabBundle,
    getVocabCardsRecursive,
    normalizedVocabCards,
    folderTree,
  ]);

  const startPracticeAll = () => {
    if (!record || allGuestCards.length === 0) return;
    setPracticeScope({ kind: 'all', title: record.title });
    setCardIndex(0);
    setIsFlipped(false);
    setIsPracticing(true);
  };

  const startPracticeFolder = (folderId: string, includeSubfolders = true) => {
    if (isVocabBundle) {
      const folder = vocabFolderMap.get(folderId);
      const list = includeSubfolders
        ? getVocabCardsRecursive(folderId)
        : normalizedVocabCards.filter((c) => c.folderId === folderId);
      if (list.length === 0) return;
      setPracticeScope({
        kind: 'folder',
        folderId,
        title: folder?.name || record?.title || t('srs:publicShare.defaultVocabFolder'),
        includeSubfolders,
      });
      setCardIndex(0);
      setIsFlipped(false);
      setIsPracticing(true);
      return;
    }

    const folder = folderTree.folderMap.get(folderId);
    const items = includeSubfolders
      ? folderTree.getItemsRecursive(folderId)
      : folderTree.getItemsDirect(folderId);
    if (items.length === 0) return;
    setPracticeScope({
      kind: 'folder',
      folderId,
      title: folder?.name || record?.title || t('srs:publicShare.defaultFolder'),
      includeSubfolders,
    });
    setCardIndex(0);
    setIsFlipped(false);
    setIsPracticing(true);
  };

  useEffect(() => {
    if (!isPracticing || practiceCards.length === 0) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setCardIndex((i) => Math.max(0, i - 1));
        setIsFlipped(false);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setCardIndex((i) => Math.min(practiceCards.length - 1, i + 1));
        setIsFlipped(false);
      } else if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        setIsFlipped((f) => !f);
      } else if (e.key === 'Escape') {
        e.preventDefault();
        setIsPracticing(false);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isPracticing, practiceCards.length]);

  const handleSaveToMyDecks = async () => {
    if (!record?.bundle || !slug) return;
    if (isVocabBundle && vocabBundle) {
      importVocabBundle(vocabBundle, null);
    } else if (kanjiBundle) {
      importDeckBundle(kanjiBundle, null, true);
    }
    setSavedSuccess(true);

    // Record download on backend once per browser session per slug
    const sessionKey = `kanji_share_dl_${slug}`;
    let alreadyRecorded = false;
    try {
      alreadyRecorded = sessionStorage.getItem(sessionKey) === '1';
      if (!alreadyRecorded) sessionStorage.setItem(sessionKey, '1');
    } catch {}

    if (!alreadyRecorded) {
      try {
        const res = await apiRecordDeckDownload(slug);
        setMeta((prev) =>
          prev ? { ...prev, downloadsCount: res.downloadsCount } : prev
        );
      } catch {
        // Non-blocking for user import
      }
    }

    setTimeout(() => {
      navigate(toLocalePath(isVocabBundle ? '/vocab' : '/decks'));
    }, 800);
  };

  const handleToggleLike = () => {
    if (!slug || !record) return;
    if (!user) {
      openAuthGuard(t('srs:publicShare.authLikeReason'));
      return;
    }

    const baseMeta: DeckCommunityMeta = meta ?? {
      slug,
      likesCount: record.likes_count ?? 0,
      downloadsCount: record.downloads_count ?? 0,
      viewerLiked: false,
      likedBy: [],
      author: {
        id: record.owner_id,
        displayName: record.author_name || t('srs:publicShare.memberFallback'),
        avatarUrl: null,
        followersCount: 0,
        isFollowing: false,
      },
    };

    const prevMetaSnapshot = meta;
    const nextLiked = !baseMeta.viewerLiked;
    const nextLikesCount = Math.max(0, baseMeta.likesCount + (nextLiked ? 1 : -1));
    const filteredLikedBy = baseMeta.likedBy.filter((l) => l.id !== user.id);
    const nextLikedBy = nextLiked
      ? [
          {
            id: user.id,
            displayName: displayName || t('srs:publicShare.memberFallback'),
            avatarUrl: avatarUrl || null,
            likedAt: new Date().toISOString(),
          },
          ...filteredLikedBy,
        ]
      : filteredLikedBy;

    // 1. Instant Optimistic UI (<16ms)
    setActionError(null);
    setMeta({
      ...baseMeta,
      viewerLiked: nextLiked,
      likesCount: nextLikesCount,
      likedBy: nextLikedBy,
    });

    // 2. Background persistence with latest-intent guard
    const reqSeq = ++likeSeqRef.current;
    void apiToggleDeckLike(slug, nextLiked)
      .then((res) => {
        if (likeSeqRef.current !== reqSeq) return;
        setMeta((curr) =>
          curr
            ? {
                ...curr,
                viewerLiked: res.liked,
                likesCount: res.likesCount,
                likedBy: res.likedBy,
              }
            : curr
        );
      })
      .catch((err: any) => {
        if (likeSeqRef.current !== reqSeq) return;
        setMeta(prevMetaSnapshot);
        setActionError(err?.message || t('srs:publicShare.likeError'));
      });
  };

  const handleToggleFollow = () => {
    if (!record) return;
    const authorId = meta?.author.id || record.owner_id;
    if (!authorId) return;
    if (!user) {
      openAuthGuard(t('srs:publicShare.authFollowReason'));
      return;
    }
    if (user.id === authorId) return;

    const baseMeta: DeckCommunityMeta = meta ?? {
      slug: record.slug,
      likesCount: record.likes_count ?? 0,
      downloadsCount: record.downloads_count ?? 0,
      viewerLiked: false,
      likedBy: [],
      author: {
        id: authorId,
        displayName: record.author_name || t('srs:publicShare.memberFallback'),
        avatarUrl: null,
        followersCount: 0,
        isFollowing: false,
      },
    };

    const prevMetaSnapshot = meta;
    const nextFollowing = !baseMeta.author.isFollowing;
    const nextFollowersCount = Math.max(
      0,
      baseMeta.author.followersCount + (nextFollowing ? 1 : -1)
    );

    // 1. Instant Optimistic UI (<16ms)
    setActionError(null);
    setMeta({
      ...baseMeta,
      author: {
        ...baseMeta.author,
        isFollowing: nextFollowing,
        followersCount: nextFollowersCount,
      },
    });

    // 2. Background persistence with latest-intent guard
    const reqSeq = ++followSeqRef.current;
    void apiToggleFollowUser(authorId, nextFollowing)
      .then((res) => {
        if (followSeqRef.current !== reqSeq) return;
        setMeta((curr) =>
          curr
            ? {
                ...curr,
                author: {
                  ...curr.author,
                  isFollowing: res.isFollowing,
                  followersCount: res.followersCount,
                },
              }
            : curr
        );
      })
      .catch((err: any) => {
        if (followSeqRef.current !== reqSeq) return;
        setMeta(prevMetaSnapshot);
        setActionError(err?.message || t('srs:publicShare.followError'));
      });
  };

  usePageLoadingIndicator('public-share', loading);

  if (loading) {
    return <PublicShareViewSkeleton />;
  }

  if (error || !record) {
    return (
      <div className="max-w-xl mx-auto bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200 dark:border-slate-700/80 p-8 text-center space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-rose-50 dark:bg-rose-950/45 border border-rose-200 dark:border-rose-800/70 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto">
          <AlertCircle className="w-6 h-6" />
        </div>
        <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">{t('srs:publicShare.errorHeading')}</h2>
        <p className="text-xs text-slate-600 dark:text-slate-300">{error}</p>
        <Link
          to={toLocalePath('/decks')}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-teal-700 hover:bg-teal-800 rounded-xl transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>{t('srs:publicShare.backToMyDecks')}</span>
        </Link>
      </div>
    );
  }

  if (isPracticing && practiceCards.length > 0) {
    const safeIdx = Math.min(cardIndex, practiceCards.length - 1);
    const current = practiceCards[safeIdx];
    return (
      <div className="max-w-2xl mx-auto space-y-4">
        <div className="bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200 dark:border-slate-700/80 p-4 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setIsPracticing(false)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:text-teal-800 dark:hover:text-teal-300 cursor-pointer min-h-[36px] shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{t('srs:publicShare.backToDeck')}</span>
          </button>
          <span className="text-xs font-semibold text-slate-800 dark:text-slate-100 truncate text-center">
            {practiceScope?.title || record.title}
          </span>
          <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400 shrink-0">
            {safeIdx + 1} / {practiceCards.length}
          </span>
        </div>

        <div
          onPointerDown={cardPointer.onPointerDown}
          onPointerCancel={cardPointer.onPointerCancel}
          onClick={(e) => {
            if (cardPointer.shouldSuppressClick(e)) return;
            setIsFlipped((f) => !f);
          }}
          className="bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200 dark:border-slate-700/80 shadow-sm min-h-[300px] p-6 sm:p-8 flex flex-col justify-between cursor-pointer select-text selection:bg-teal-100 dark:selection:bg-teal-900/60 selection:text-teal-950 dark:selection:text-teal-100"
        >
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span className="font-semibold text-teal-800 dark:text-teal-300">
              {current.type === 'vocab'
                ? t('srs:publicShare.cardTypeVocab')
                : current.type === 'kanji'
                ? t('srs:publicShare.cardTypeKanji')
                : t('srs:publicShare.cardTypeCompound')}
            </span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                speakJapanese(current.reading || current.front);
              }}
              className="p-2 text-slate-400 hover:text-teal-700 dark:hover:text-teal-300 rounded-lg cursor-pointer min-h-[36px] min-w-[36px] flex items-center justify-center"
              title={t('common:listen')}
              aria-label={t('common:listen')}
            >
              <Volume2 className="w-4 h-4" />
            </button>
          </div>

          {!isFlipped ? (
            <div className="py-10 text-center space-y-3">
              <div className="font-kanji font-black text-5xl sm:text-6xl text-slate-900 dark:text-slate-100">
                {current.front}
              </div>
              <p className="text-xs text-slate-400 select-none">
                {t('srs:publicShare.flipHint')}
              </p>
            </div>
          ) : (
            <div className="py-6 text-center space-y-3">
              <div className="font-kanji font-black text-4xl text-teal-900 dark:text-teal-200">{current.front}</div>
              {showHanViet && current.hanViet && (
                <div className="text-sm font-bold text-teal-700 dark:text-teal-400">{current.hanViet}</div>
              )}
              {current.reading && (
                <div className="font-mono text-sm text-slate-700 dark:text-slate-200">{current.reading}</div>
              )}
              <div className="text-base font-semibold text-slate-900 dark:text-slate-100 pt-1">
                {current.meaning || '—'}
              </div>
              {current.exampleJp && (
                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 max-w-md mx-auto text-xs space-y-0.5">
                  <div className="font-kanji text-slate-800 dark:text-slate-100 font-medium">{current.exampleJp}</div>
                  {current.exampleVi && (
                    <div className="text-slate-500 dark:text-slate-400">{current.exampleVi}</div>
                  )}
                </div>
              )}
            </div>
          )}

          <div className="text-center text-[11px] text-slate-400 flex items-center justify-center gap-1 select-none">
            <RotateCw className="w-3 h-3" />
            <span>{t('srs:publicShare.flipBtn')}</span>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            disabled={safeIdx === 0}
            onClick={() => {
              setCardIndex((i) => Math.max(0, i - 1));
              setIsFlipped(false);
            }}
            className="flex-1 py-2.5 min-h-[44px] bg-white dark:bg-[#131c2e] border border-slate-200 dark:border-slate-700/80 hover:bg-slate-50 dark:hover:bg-slate-800/70 disabled:opacity-40 rounded-xl text-xs font-semibold flex items-center justify-center gap-1 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>{t('srs:publicShare.prevCardBtn')}</span>
          </button>
          <button
            type="button"
            disabled={safeIdx >= practiceCards.length - 1}
            onClick={() => {
              setCardIndex((i) => Math.min(practiceCards.length - 1, i + 1));
              setIsFlipped(false);
            }}
            className="flex-1 py-2.5 min-h-[44px] bg-teal-700 hover:bg-teal-800 disabled:opacity-40 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1 cursor-pointer"
          >
            <span>{t('srs:publicShare.nextCardBtn')}</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  }

  const authorId = meta?.author.id || record.owner_id;
  const authorName = meta?.author.displayName || record.author_name;
  const likesCount = meta?.likesCount ?? record.likes_count ?? 0;
  const downloadsCount = meta?.downloadsCount ?? record.downloads_count ?? 0;
  const likedBy = meta?.likedBy || [];
  const viewerLiked = Boolean(meta?.viewerLiked);
  const isSelfAuthor = Boolean(user && authorId && user.id === authorId);

  if (activeFolderId) {
    if (isVocabBundle) {
      const activeVocabFolder = vocabFolderMap.get(activeFolderId);
      const scopedVocab = getVocabCardsRecursive(activeFolderId).filter((c) =>
        searchQuery.trim() ? doesVocabCardMatchQuery(c, searchQuery) : true
      );
      return (
        <div className="w-full space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <button
              type="button"
              onClick={backToFolderTree}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-teal-800 dark:hover:text-teal-300 transition-colors cursor-pointer min-h-[36px]"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>{t('srs:publicShare.backToTopicList')}</span>
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={scopedVocab.length === 0}
                onClick={() => startPracticeFolder(activeFolderId, true)}
                className="px-3.5 py-2 text-xs font-semibold text-teal-800 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/50 border border-teal-200 dark:border-teal-800/70 rounded-xl flex items-center gap-1.5 cursor-pointer whitespace-nowrap min-h-[36px]"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>{t('srs:publicShare.studyFlashcard')}</span>
              </button>
              <button
                type="button"
                onClick={() => void handleSaveToMyDecks()}
                className="px-3.5 py-2 text-xs font-bold text-white bg-teal-700 hover:bg-teal-800 rounded-xl flex items-center gap-1.5 cursor-pointer whitespace-nowrap min-h-[36px]"
              >
                {savedSuccess ? <Check className="w-3.5 h-3.5" /> : <Download className="w-3.5 h-3.5" />}
                <span>{savedSuccess ? t('srs:publicShare.savedBtn') : t('srs:publicShare.saveToMyVocab')}</span>
              </button>
            </div>
          </div>

          <div className="bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200/90 dark:border-slate-700/80 overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  {activeVocabFolder?.name || record.title}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
                  {t('srs:publicShare.vocabCountInTopic', { count: scopedVocab.length })}
                </p>
              </div>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t('srs:publicShare.filterVocabPlaceholder')}
                className="px-3 py-2 text-xs border border-slate-200 dark:border-slate-700/80 rounded-xl w-full sm:w-64 focus:outline-none focus:border-teal-600"
              />
            </div>

            {scopedVocab.length === 0 ? (
              <div className="p-10 text-center text-xs text-slate-500 dark:text-slate-400">
                {t('srs:publicShare.noMatchingVocab')}
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {scopedVocab.map((c) => {
                  const firstEx = c.examples?.[0];
                  return (
                    <div
                      key={c.id}
                      className="p-4 flex items-start justify-between gap-3 hover:bg-slate-50/50 dark:hover:bg-slate-800/70 transition-colors"
                    >
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-baseline gap-2">
                          <span className="font-kanji font-bold text-lg text-slate-900 dark:text-slate-100">
                            <InteractiveKanjiText
                              text={c.word}
                              stripCloze={false}
                              kanjiClassName="hover:text-teal-700 dark:hover:text-teal-300 hover:bg-teal-50 dark:hover:bg-teal-950/60 rounded px-0.5 transition-colors cursor-pointer underline decoration-teal-300/70 decoration-2 underline-offset-4"
                            />
                          </span>
                          {c.reading && (
                            <span className="font-kanji text-xs text-teal-700 dark:text-teal-400 font-semibold">
                              {c.reading}
                            </span>
                          )}
                          {showHanViet && c.hanViet && (
                            <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase">
                              {c.hanViet}
                            </span>
                          )}
                          <span className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                            — {c.meaning}
                          </span>
                        </div>
                        {firstEx && (
                          <div className="text-xs text-slate-600 dark:text-slate-300 space-y-0.5">
                            <div className="font-kanji leading-relaxed">
                              <InteractiveKanjiText
                                text={firstEx.jp}
                                highlightTargets={[c.word, c.reading || '']}
                                kanjiClassName="hover:text-teal-700 dark:hover:text-teal-300 hover:bg-teal-50 dark:hover:bg-teal-950/60 rounded px-0.5 transition-colors cursor-pointer underline decoration-teal-300/60 underline-offset-2"
                              />
                            </div>
                            {firstEx.vi && <div className="text-slate-500 dark:text-slate-400">{firstEx.vi}</div>}
                          </div>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => speakJapanese(c.reading || c.word)}
                        className="p-2 rounded-lg text-slate-400 hover:text-teal-700 dark:hover:text-teal-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
                        title={t('common:listen')}
                      >
                        <Volume2 className="w-4 h-4" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      );
    }

    return (
      <div className="w-full space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <button
            type="button"
            onClick={backToFolderTree}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-teal-800 dark:hover:text-teal-300 transition-colors cursor-pointer min-h-[36px]"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{t('srs:publicShare.backToFolderList')}</span>
          </button>

          <div className="flex items-center gap-2">
            <span className="hidden sm:inline text-xs text-slate-500 dark:text-slate-400 truncate max-w-[260px]">
              {t('srs:publicShare.deckLabel')}{' '}
              <strong className="text-slate-800 dark:text-slate-100">{record.title}</strong>
            </span>
            <button
              type="button"
              onClick={() => void handleSaveToMyDecks()}
              className="px-3.5 py-2 text-xs font-bold text-white bg-teal-700 hover:bg-teal-800 rounded-xl flex items-center gap-1.5 cursor-pointer whitespace-nowrap min-h-[36px] active:scale-95"
            >
              {savedSuccess ? <Check className="w-3.5 h-3.5" /> : <Download className="w-3.5 h-3.5" />}
              <span>{savedSuccess ? t('srs:publicShare.savedBtn') : t('srs:publicShare.saveToMyFolders')}</span>
            </button>
          </div>
        </div>

        <FolderKanjiTable
          onStartReview={() => startPracticeFolder(activeFolderId, true)}
          onSelectFolder={openFolderDetail}
          readOnlyBundle={{
            folders: normalizedFolders,
            items: normalizedItems,
            rootFolderId: kanjiBundle?.rootFolderId || normalizedFolders[0]?.id || '',
            selectedFolderId: activeFolderId,
            searchQuery,
            onClearSearch: () => setSearchQuery(''),
            onStartPractice: (folderId, includeSubfolders) =>
              startPracticeFolder(folderId, includeSubfolders),
          }}
        />
      </div>
    );
  }

  return (
    <div className="w-full space-y-5">
      <div className="bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200/90 dark:border-slate-700/80 p-4 sm:p-6 space-y-4">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
          <div className="space-y-2 min-w-0">
            <div className="flex items-center flex-wrap gap-x-2 gap-y-1.5 text-xs text-teal-800 dark:text-teal-300 font-semibold">
              <span className="inline-flex items-center gap-1.5">
                {isVocabBundle ? (
                  <BookMarked className="w-4 h-4 shrink-0" />
                ) : (
                  <Globe className="w-4 h-4 shrink-0" />
                )}
                <span>
                  {isVocabBundle
                    ? t('srs:publicShare.communityVocabBadge')
                    : t('srs:publicShare.communityKanjiBadge')}
                </span>
              </span>
              {authorId && (
                <>
                  <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">·</span>
                  <div className="inline-flex items-center flex-wrap gap-1.5">
                    <span className="text-slate-500 dark:text-slate-400 font-normal">
                      {t('srs:publicShare.authorLabel')}
                    </span>
                    <Link
                      to={toLocalePath(`/u/${authorId}`)}
                      className="inline-flex items-center gap-1.5 font-bold text-slate-900 dark:text-slate-100 hover:text-teal-700 dark:hover:text-teal-300 transition-colors"
                    >
                      <UserAvatar
                        name={authorName}
                        avatarUrl={meta?.author.avatarUrl}
                        sizeClass="w-5 h-5"
                        textSizeClass="text-[10px]"
                      />
                      <span>{authorName}</span>
                    </Link>
                    {meta && (
                      <Link
                        to={toLocalePath(`/u/${authorId}`)}
                        className="text-slate-400 hover:text-teal-700 dark:hover:text-teal-300 font-normal tabular-nums"
                      >
                        {t('srs:publicShare.followersCount', { count: meta.author.followersCount })}
                      </Link>
                    )}
                    {!isSelfAuthor && (
                      <button
                        type="button"
                        onClick={handleToggleFollow}
                        className={`px-2.5 py-1 text-[11px] font-semibold rounded-lg border transition-colors inline-flex items-center gap-1 cursor-pointer whitespace-nowrap min-h-[30px] active:scale-95 ${
                          meta?.author.isFollowing
                            ? 'bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300 border-teal-200 dark:border-teal-800/70 hover:bg-teal-100 dark:hover:bg-teal-900/50'
                            : 'bg-white dark:bg-[#131c2e] text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700/80 hover:bg-slate-50 dark:hover:bg-slate-800/70 hover:border-teal-300 dark:hover:border-teal-700'
                        }`}
                      >
                        {meta?.author.isFollowing ? (
                          <>
                            <UserCheck className="w-3 h-3" />
                            <span>{t('srs:publicShare.followingBtn')}</span>
                          </>
                        ) : (
                          <>
                            <UserPlus className="w-3 h-3" />
                            <span>{t('srs:publicShare.followBtn')}</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </>
              )}
            </div>

            <h1 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-100 break-words">
              {record.title}
            </h1>

            <div className="flex items-center flex-wrap gap-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {isVocabBundle ? (
                <>
                  <span>{t('srs:publicShare.foldersCount', { count: normalizedVocabFolders.length })}</span>
                  <span aria-hidden="true">·</span>
                  <span>{t('srs:publicShare.vocabCount', { count: normalizedVocabCards.length })}</span>
                </>
              ) : (
                <>
                  <span>{t('srs:publicShare.foldersCount', { count: normalizedFolders.length })}</span>
                  <span aria-hidden="true">·</span>
                  <span>{t('srs:publicShare.kanjiCount', { count: normalizedItems.length })}</span>
                  <span aria-hidden="true">·</span>
                  <span>{t('srs:publicShare.flashcardsCount', { count: allGuestCards.length })}</span>
                </>
              )}
              <span aria-hidden="true">·</span>
              <span>{t('srs:publicShare.downloadsCount', { count: downloadsCount })}</span>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => setShowLikers((v) => !v)}
                className="inline-flex items-center gap-1 text-slate-600 dark:text-slate-300 hover:text-rose-600 font-medium cursor-pointer"
                title={t('srs:publicShare.viewLikersTitle')}
              >
                <span>{t('srs:publicShare.likesCount', { count: likesCount })}</span>
              </button>
            </div>
          </div>

          <div className="flex items-center flex-wrap gap-2 shrink-0">
            <button
              type="button"
              onClick={handleToggleLike}
              className={`px-3.5 py-2 text-xs font-semibold rounded-xl border transition-colors flex items-center gap-1.5 cursor-pointer tabular-nums whitespace-nowrap min-h-[40px] active:scale-95 ${
                viewerLiked
                  ? 'bg-rose-50 dark:bg-rose-950/45 text-rose-700 dark:text-rose-400 border-rose-200 dark:border-rose-800/70 hover:bg-rose-100'
                  : 'bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700/80 hover:bg-rose-50/70 dark:hover:bg-rose-950/50 hover:text-rose-700'
              }`}
            >
              <Heart
                className={`w-3.5 h-3.5 ${
                  viewerLiked ? 'fill-rose-500 text-rose-500' : 'text-slate-500 dark:text-slate-400'
                }`}
              />
              <span>{viewerLiked ? t('srs:publicShare.likedBtn') : t('srs:publicShare.likeBtn')}</span>
              <span>({likesCount})</span>
            </button>

            <button
              type="button"
              disabled={allGuestCards.length === 0}
              onClick={startPracticeAll}
              className="px-3.5 sm:px-4 py-2 text-xs font-semibold text-teal-800 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/50 border border-teal-200 dark:border-teal-800/70 rounded-xl flex items-center gap-1.5 cursor-pointer whitespace-nowrap min-h-[40px] active:scale-95"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>{t('srs:publicShare.studyAllBtn')}</span>
            </button>

            <button
              type="button"
              onClick={() => void handleSaveToMyDecks()}
              className="px-3.5 sm:px-4 py-2 text-xs font-bold text-white bg-teal-700 hover:bg-teal-800 rounded-xl flex items-center gap-1.5 cursor-pointer whitespace-nowrap min-h-[40px] active:scale-95"
            >
              {savedSuccess ? <Check className="w-4 h-4" /> : <Download className="w-4 h-4" />}
              <span>
                {savedSuccess
                  ? t('srs:publicShare.savedBtn')
                  : isVocabBundle
                  ? t('srs:publicShare.saveToMyVocab')
                  : t('srs:publicShare.saveToMyFolders')}
              </span>
            </button>
          </div>
        </div>

        {actionError && (
          <div className="px-3 py-2 rounded-xl bg-rose-50 dark:bg-rose-950/45 border border-rose-200 dark:border-rose-800/70 text-xs text-rose-700 dark:text-rose-400 flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span>{actionError}</span>
            </span>
            <button
              type="button"
              onClick={() => setActionError(null)}
              className="text-rose-500 hover:text-rose-700 p-0.5 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Who liked this shared deck */}
        {(showLikers || likedBy.length > 0) && (
          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
            <button
              type="button"
              onClick={() => setShowLikers((v) => !v)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white cursor-pointer min-h-[32px]"
            >
              <Users className="w-3.5 h-3.5 text-rose-500" />
              <span className="tabular-nums">
                {likedBy.length > 0
                  ? t('srs:publicShare.likedBySummary', { count: likedBy.length })
                  : t('srs:publicShare.noLikesSummary')}
              </span>
            </button>

            {showLikers && likedBy.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {likedBy.map((liker) => (
                  <Link
                    key={liker.id}
                    to={toLocalePath(`/u/${liker.id}`)}
                    className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-900 hover:bg-teal-50 dark:hover:bg-teal-950/60 border border-slate-200 dark:border-slate-700/80 hover:border-teal-200 text-xs transition-colors"
                  >
                    <UserAvatar
                      name={liker.displayName}
                      avatarUrl={liker.avatarUrl}
                      sizeClass="w-5 h-5"
                      textSizeClass="text-[10px]"
                    />
                    <span className="font-semibold text-slate-800 dark:text-slate-100">{liker.displayName}</span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Hierarchical Folder Structure Tree */}
      {isVocabBundle ? (
        <div className="bg-white dark:bg-[#131c2e] rounded-2xl border border-slate-200/90 dark:border-slate-700/80 overflow-hidden">
          <div className="p-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3 flex-wrap">
            <span className="text-xs font-bold text-slate-800 dark:text-slate-100">
              {t('srs:publicShare.vocabTreeHeading')}
            </span>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('srs:publicShare.searchVocabPlaceholder')}
              className="px-3 py-1.5 text-xs border border-slate-200 dark:border-slate-700/80 rounded-xl w-full sm:w-64 focus:outline-none focus:border-teal-600"
            />
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {normalizedVocabFolders.map((vf) => {
              const count = getVocabCardsRecursive(vf.id).length;
              return (
                <div
                  key={vf.id}
                  onClick={() => openFolderDetail(vf.id)}
                  className="px-4 py-3 flex items-center justify-between gap-3 hover:bg-slate-50/80 dark:hover:bg-slate-800/70 cursor-pointer transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-8 h-8 rounded-xl bg-teal-50 dark:bg-teal-950/60 border border-teal-100 dark:border-teal-800/70 text-teal-700 dark:text-teal-400 flex items-center justify-center shrink-0">
                      <Folder className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {vf.name}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        {t('srs:publicShare.vocabCount', { count })}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0" onClick={(e) => e.stopPropagation()}>
                    {count > 0 && (
                      <button
                        type="button"
                        onClick={() => startPracticeFolder(vf.id, true)}
                        className="px-2.5 py-1.5 text-xs font-semibold text-teal-800 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/50 border border-teal-200 dark:border-teal-800/70 rounded-lg cursor-pointer"
                      >
                        {t('srs:publicShare.studyTryBtn')}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => openFolderDetail(vf.id)}
                      className="p-1.5 text-slate-400 hover:text-teal-700 dark:hover:text-teal-300 cursor-pointer"
                      aria-label={t('srs:publicShare.openFolderAria', { name: vf.name })}
                    >
                      <ChevronRightIcon className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {normalizedVocabCards.length > 0 && (
            <div className="border-t border-slate-200 dark:border-slate-700/80">
              <div className="px-4 py-2.5 bg-slate-50/80 dark:bg-slate-900 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {t('srs:publicShare.vocabListHeader', {
                  count: searchQuery.trim()
                    ? normalizedVocabCards.filter((c) => doesVocabCardMatchQuery(c, searchQuery)).length
                    : normalizedVocabCards.length,
                })}
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-[540px] overflow-y-auto">
                {normalizedVocabCards
                  .filter((c) => (searchQuery.trim() ? doesVocabCardMatchQuery(c, searchQuery) : true))
                  .slice(0, 80)
                  .map((c) => {
                    const firstEx = c.examples?.[0];
                    return (
                      <div
                        key={c.id}
                        className="px-4 py-3 flex items-start justify-between gap-3 hover:bg-slate-50/50 dark:hover:bg-slate-800/70"
                      >
                        <div className="min-w-0 flex-1 space-y-0.5">
                          <div className="flex flex-wrap items-baseline gap-2">
                            <span className="font-kanji font-bold text-base text-slate-900 dark:text-slate-100">
                              <InteractiveKanjiText
                                text={c.word}
                                stripCloze={false}
                                kanjiClassName="hover:text-teal-700 dark:hover:text-teal-300 hover:bg-teal-50 dark:hover:bg-teal-950/60 rounded px-0.5 transition-colors cursor-pointer underline decoration-teal-300/70 decoration-2 underline-offset-4"
                              />
                            </span>
                            {c.reading && (
                              <span className="font-kanji text-xs text-teal-700 dark:text-teal-400 font-semibold">
                                {c.reading}
                              </span>
                            )}
                            {showHanViet && c.hanViet && (
                              <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase">
                                {c.hanViet}
                              </span>
                            )}
                            <span className="text-xs sm:text-sm text-slate-800 dark:text-slate-100 font-medium">
                              — {c.meaning}
                            </span>
                          </div>
                          {firstEx && (
                            <div className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                              <InteractiveKanjiText
                                text={firstEx.jp}
                                highlightTargets={[c.word, c.reading || '']}
                                kanjiClassName="hover:text-teal-700 dark:hover:text-teal-300 hover:bg-teal-50 dark:hover:bg-teal-950/60 rounded px-0.5 transition-colors cursor-pointer underline decoration-teal-300/60 underline-offset-2"
                              />{' '}
                              {firstEx.vi ? `— ${firstEx.vi}` : ''}
                            </div>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => speakJapanese(c.reading || c.word)}
                          className="p-1.5 text-slate-400 hover:text-teal-700 dark:hover:text-teal-300 rounded-lg cursor-pointer shrink-0"
                          title={t('common:listen')}
                        >
                          <Volume2 className="w-4 h-4" />
                        </button>
                      </div>
                    );
                  })}
              </div>
            </div>
          )}
        </div>
      ) : (
        <FolderTreeExplorer
          folders={normalizedFolders}
          items={normalizedItems}
          rootFolderId={kanjiBundle?.rootFolderId || normalizedFolders[0]?.id || ''}
          onSelectFolder={openFolderDetail}
          onPracticeFolder={(folderId) => startPracticeFolder(folderId, true)}
          searchQuery={searchQuery}
          onSearchQueryChange={setSearchQuery}
        />
      )}
    </div>
  );
};
