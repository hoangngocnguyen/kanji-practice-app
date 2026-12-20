import { getSupabaseAccessToken } from '../utils/supabaseClient';
import { formatUserError, readSafeApiError } from '../utils/errorFormatter';

export type MnemonicSourceType = 'personal' | 'community' | 'static' | 'fallback';

export interface CloudMnemonicItem {
  id: string;
  kanji: string;
  story: string;
  source: 'static' | 'ai' | 'community';
  authorId: string | null;
  authorName: string;
  votesCount: number;
  isFeatured: boolean;
  viewerVoted: boolean;
  isMine: boolean;
  createdAt: string;
}

export interface MnemonicBundle {
  kanji: string;
  cloudAvailable: boolean;
  personalStory: string | null;
  staticStory: string | null;
  communityStories: CloudMnemonicItem[];
}

export interface ResolvedMnemonic {
  story: string;
  sourceType: MnemonicSourceType;
  authorName?: string;
  votesCount?: number;
  activeCloudId?: string;
}

const LOCAL_KEY_PREFIX = 'mnemonic_story_';

let staticMnemonicsCache: Record<string, string> | null = null;
let staticMnemonicsPromise: Promise<Record<string, string>> | null = null;
const bundleCache = new Map<string, MnemonicBundle>();

export function getLocalPersonalMnemonic(kanji: string): string | null {
  try {
    const val = localStorage.getItem(`${LOCAL_KEY_PREFIX}${kanji}`);
    return val && val.trim() ? val.trim() : null;
  } catch {
    return null;
  }
}

export function setLocalPersonalMnemonic(kanji: string, story: string | null): void {
  try {
    if (story && story.trim()) {
      localStorage.setItem(`${LOCAL_KEY_PREFIX}${kanji}`, story.trim());
    } else {
      localStorage.removeItem(`${LOCAL_KEY_PREFIX}${kanji}`);
    }
  } catch {
    // Ignore storage quota errors
  }
}

export interface GeneratedAiMnemonic {
  kanji: string;
  lang: 'en' | 'vi';
  story: string;
  keyImagery?: string;
  radicalLinks?: string[];
}

export function getCachedAiMnemonic(kanji: string, lang: 'en' | 'vi'): GeneratedAiMnemonic | null {
  try {
    const raw = localStorage.getItem(`mnemonic_ai_${lang}_${kanji}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed.story === 'string' && parsed.story.trim() ? parsed : null;
  } catch {
    return null;
  }
}

export async function generateAiMnemonic(params: {
  kanji: string;
  lang: 'en' | 'vi';
  meanings: string[];
  on?: string[];
  kun?: string[];
  radicals?: string[];
}): Promise<GeneratedAiMnemonic> {
  const res = await fetch('/api/mnemonics-ai', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data?.story) {
    throw new Error(
      data?.error ||
        (params.lang === 'en'
          ? 'Could not generate AI mnemonic. Please try again.'
          : 'Không thể tạo mẹo nhớ AI. Vui lòng thử lại.')
    );
  }
  const result: GeneratedAiMnemonic = {
    kanji: params.kanji,
    lang: params.lang,
    story: String(data.story).trim(),
    keyImagery: data.keyImagery ? String(data.keyImagery).trim() : '',
    radicalLinks: Array.isArray(data.radicalLinks) ? data.radicalLinks : [],
  };
  try {
    localStorage.setItem(`mnemonic_ai_${params.lang}_${params.kanji}`, JSON.stringify(result));
  } catch {
    // ignore quota error
  }
  return result;
}

export function getStaticMnemonicSync(kanji: string): string | null {
  if (!staticMnemonicsCache) return null;
  return staticMnemonicsCache[kanji] || null;
}

export async function preloadStaticMnemonics(): Promise<Record<string, string>> {
  if (staticMnemonicsCache) return staticMnemonicsCache;
  if (staticMnemonicsPromise) return staticMnemonicsPromise;

  staticMnemonicsPromise = fetch('/data/kanji_mnemonics_static.json')
    .then(async (res) => {
      if (!res.ok) return {};
      const data = await res.json();
      if (data && typeof data === 'object') {
        staticMnemonicsCache = data as Record<string, string>;
        return staticMnemonicsCache;
      }
      return {};
    })
    .catch(() => ({}))
    .finally(() => {
      staticMnemonicsPromise = null;
    });

  return staticMnemonicsPromise;
}

async function mnemonicApiFetch<T>(
  url: string,
  options: RequestInit & { requireAuth?: boolean } = {}
): Promise<T> {
  const { requireAuth = false, ...fetchOptions } = options;
  const token = await getSupabaseAccessToken();

  if (requireAuth && !token) {
    throw new Error('Vui lòng đăng nhập tài khoản để thực hiện tính năng cộng đồng hoặc đồng bộ Cloud.');
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((fetchOptions.headers as Record<string, string>) || {}),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(url, {
    ...fetchOptions,
    cache: 'no-store',
    headers,
  });

  if (!res.ok) {
    const safeMsg = await readSafeApiError(
      res,
      'Không thể kết nối máy chủ lúc này. Vui lòng thử lại sau.'
    );
    throw new Error(safeMsg);
  }

  return (await res.json()) as T;
}

export async function fetchMnemonicBundle(
  kanji: string,
  options: { bypassCache?: boolean } = {}
): Promise<MnemonicBundle> {
  if (!options.bypassCache && bundleCache.has(kanji)) {
    const cached = bundleCache.get(kanji)!;
    const localOverride = getLocalPersonalMnemonic(kanji);
    return {
      ...cached,
      personalStory: cached.personalStory || localOverride,
    };
  }

  const staticMap = await preloadStaticMnemonics();
  const staticStory = staticMap[kanji] || null;
  const localPersonal = getLocalPersonalMnemonic(kanji);

  try {
    const cloud = await mnemonicApiFetch<{
      kanji: string;
      cloudAvailable: boolean;
      communityStories: CloudMnemonicItem[];
      personalStory: string | null;
    }>(`/api/mnemonics?kanji=${encodeURIComponent(kanji)}`, { method: 'GET' });

    if (cloud.personalStory) {
      setLocalPersonalMnemonic(kanji, cloud.personalStory);
    }

    const bundle: MnemonicBundle = {
      kanji,
      cloudAvailable: Boolean(cloud.cloudAvailable),
      personalStory: cloud.personalStory || localPersonal,
      staticStory,
      communityStories: Array.isArray(cloud.communityStories) ? cloud.communityStories : [],
    };
    bundleCache.set(kanji, bundle);
    return bundle;
  } catch {
    return {
      kanji,
      cloudAvailable: false,
      personalStory: localPersonal,
      staticStory,
      communityStories: [],
    };
  }
}

export function resolvePriorityMnemonic(
  bundle: MnemonicBundle | null,
  kanji: string,
  fallbackStory: string
): ResolvedMnemonic {
  const localPersonal = getLocalPersonalMnemonic(kanji);
  const personal = bundle?.personalStory || localPersonal;
  if (personal) {
    return {
      story: personal,
      sourceType: 'personal',
    };
  }

  const topCloud = bundle?.communityStories?.[0];
  if (topCloud) {
    return {
      story: topCloud.story,
      sourceType: 'community',
      authorName: topCloud.authorName,
      votesCount: topCloud.votesCount,
      activeCloudId: topCloud.id,
    };
  }

  const staticStory = bundle?.staticStory || getStaticMnemonicSync(kanji);
  if (staticStory) {
    return {
      story: staticStory,
      sourceType: 'static',
    };
  }

  return {
    story: fallbackStory,
    sourceType: 'fallback',
  };
}

export async function resolveBestMnemonicText(
  kanji: string,
  fallbackStory: string
): Promise<string> {
  const local = getLocalPersonalMnemonic(kanji);
  if (local) return local;

  const staticMap = await preloadStaticMnemonics();
  if (staticMap[kanji]) {
    const cached = bundleCache.get(kanji);
    if (cached?.communityStories?.[0]?.story) {
      return cached.communityStories[0].story;
    }
    return staticMap[kanji];
  }

  const bundle = await fetchMnemonicBundle(kanji);
  return resolvePriorityMnemonic(bundle, kanji, fallbackStory).story;
}

export async function savePersonalMnemonic(
  kanji: string,
  story: string | null
): Promise<{ cloudSaved: boolean; notice?: string }> {
  const clean = story ? story.trim() : null;
  setLocalPersonalMnemonic(kanji, clean);
  bundleCache.delete(kanji);

  const token = await getSupabaseAccessToken();
  if (!token) {
    return { cloudSaved: false };
  }

  try {
    const res = await mnemonicApiFetch<{
      ok: boolean;
      cloudSaved: boolean;
      notice?: string;
    }>('/api/mnemonics', {
      method: 'POST',
      requireAuth: true,
      body: JSON.stringify(
        clean
          ? { action: 'save_personal', kanji, story: clean }
          : { action: 'save_personal', kanji, reset: true }
      ),
    });
    return { cloudSaved: res.cloudSaved, notice: res.notice };
  } catch (err: unknown) {
    return {
      cloudSaved: false,
      notice: formatUserError(err, 'Đã lưu trên máy, chưa thể đồng bộ lên Cloud lúc này.'),
    };
  }
}

export async function shareCommunityMnemonic(
  kanji: string,
  story: string
): Promise<{ mnemonic: CloudMnemonicItem; duplicate?: boolean }> {
  const res = await mnemonicApiFetch<{
    ok: boolean;
    duplicate?: boolean;
    mnemonic: CloudMnemonicItem;
  }>('/api/mnemonics', {
    method: 'POST',
    requireAuth: true,
    body: JSON.stringify({
      action: 'share_community',
      kanji,
      story: story.trim(),
    }),
  });

  bundleCache.delete(kanji);
  return { mnemonic: res.mnemonic, duplicate: res.duplicate };
}

export async function toggleMnemonicVote(
  kanji: string,
  mnemonicId: string
): Promise<{ mnemonicId: string; voted: boolean; votesCount: number }> {
  const res = await mnemonicApiFetch<{
    ok: boolean;
    mnemonicId: string;
    voted: boolean;
    votesCount: number;
  }>('/api/mnemonics', {
    method: 'POST',
    requireAuth: true,
    body: JSON.stringify({
      action: 'vote',
      mnemonicId,
    }),
  });

  bundleCache.delete(kanji);
  return {
    mnemonicId: res.mnemonicId,
    voted: res.voted,
    votesCount: res.votesCount,
  };
}
