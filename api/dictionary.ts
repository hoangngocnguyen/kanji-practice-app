import { formatSafeServerError } from './_lib/errorFormatter.js';
import { enforceRateLimit } from './_lib/security.js';

interface JishoJapaneseEntry {
  word?: string;
  reading?: string;
}

interface JishoSense {
  english_definitions?: string[];
  parts_of_speech?: string[];
  info?: string[];
  tags?: string[];
}

interface JishoRawEntry {
  slug?: string;
  is_common?: boolean;
  tags?: string[];
  jlpt?: string[];
  japanese?: JishoJapaneseEntry[];
  senses?: JishoSense[];
}

export interface DictionaryProxyItem {
  slug: string;
  word: string;
  reading: string;
  isCommon: boolean;
  jlpt: string;
  senses: Array<{
    glosses: string[];
    partsOfSpeech: string[];
    info?: string;
  }>;
  otherForms: Array<{
    word: string;
    reading: string;
  }>;
}

interface CacheRecord {
  expiresAt: number;
  items: DictionaryProxyItem[];
}

const CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const MAX_CACHE_ENTRIES = 250;
const memoryCache = new Map<string, CacheRecord>();

function normalizeJlptTag(tags?: string[]): string {
  if (!Array.isArray(tags) || tags.length === 0) return '';
  for (const tag of tags) {
    const match = String(tag || '').match(/jlpt-n([1-5])/i);
    if (match) return `N${match[1]}`;
  }
  return '';
}

function setCacheEntry(key: string, items: DictionaryProxyItem[]): void {
  if (memoryCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = memoryCache.keys().next().value;
    if (oldestKey) memoryCache.delete(oldestKey);
  }
  memoryCache.set(key, {
    expiresAt: Date.now() + CACHE_TTL_MS,
    items,
  });
}

function transformJishoEntries(rawList: JishoRawEntry[]): DictionaryProxyItem[] {
  const results: DictionaryProxyItem[] = [];
  const seen = new Set<string>();

  for (const entry of rawList.slice(0, 20)) {
    const jpList = Array.isArray(entry.japanese) ? entry.japanese : [];
    const primary = jpList[0];
    if (!primary) continue;

    const word = String(primary.word || primary.reading || '').trim();
    const reading = String(primary.reading || primary.word || '').trim();
    if (!word) continue;

    const dedupeKey = `${word}|${reading}`;
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);

    const senses = (Array.isArray(entry.senses) ? entry.senses : [])
      .slice(0, 8)
      .map((s) => {
        const glosses = Array.isArray(s.english_definitions)
          ? s.english_definitions.map((g) => String(g).trim()).filter(Boolean)
          : [];
        const partsOfSpeech = Array.isArray(s.parts_of_speech)
          ? s.parts_of_speech.map((p) => String(p).trim()).filter(Boolean)
          : [];
        const infoList = Array.isArray(s.info)
          ? s.info.map((i) => String(i).trim()).filter(Boolean)
          : [];
        return {
          glosses,
          partsOfSpeech,
          ...(infoList.length > 0 ? { info: infoList.join('; ') } : {}),
        };
      })
      .filter((s) => s.glosses.length > 0);

    if (senses.length === 0) continue;

    const otherForms = jpList
      .slice(1, 5)
      .map((alt) => ({
        word: String(alt.word || alt.reading || '').trim(),
        reading: String(alt.reading || alt.word || '').trim(),
      }))
      .filter((alt) => alt.word && `${alt.word}|${alt.reading}` !== dedupeKey);

    results.push({
      slug: String(entry.slug || `${word}-${reading}`),
      word,
      reading,
      isCommon: Boolean(entry.is_common),
      jlpt: normalizeJlptTag(entry.jlpt),
      senses,
      otherForms,
    });
  }

  return results;
}

export default async function handler(req: any, res: any) {
  if (req.method === 'OPTIONS') {
    res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    return res.status(204).end();
  }

  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const allowed = enforceRateLimit(req, res, {
    bucket: 'api:dictionary',
    max: 60,
    windowMs: 60 * 1000,
  });
  if (!allowed) return;

  const rawQ = Array.isArray(req.query?.q) ? req.query.q[0] : req.query?.q;
  const query = String(rawQ || '').trim();

  if (!query) {
    return res.status(400).json({ error: 'Thiếu từ khóa tra cứu.' });
  }
  if (query.length > 80) {
    return res.status(400).json({ error: 'Từ khóa tra cứu quá dài (tối đa 80 ký tự).' });
  }

  const cacheKey = query.toLowerCase();
  const cached = memoryCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    res.setHeader('Cache-Control', 'public, s-maxage=86400, stale-while-revalidate=604800');
    return res.status(200).json({
      query,
      cached: true,
      items: cached.items,
    });
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 6500);

  try {
    const upstreamUrl = `https://jisho.org/api/v1/search/words?keyword=${encodeURIComponent(query)}`;
    const upstreamRes = await fetch(upstreamUrl, {
      method: 'GET',
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
        'User-Agent': 'LuyenKanjiDictionary/1.0',
      },
    });

    if (!upstreamRes.ok) {
      return res.status(502).json({
        error: 'Nguồn từ điển mở tạm thời không phản hồi, vui lòng thử lại sau.',
        items: [],
      });
    }

    const data = await upstreamRes.json();
    const rawList: JishoRawEntry[] = Array.isArray(data?.data) ? data.data : [];
    const items = transformJishoEntries(rawList);

    setCacheEntry(cacheKey, items);
    res.setHeader('Cache-Control', 'public, s-maxage=86400, stale-while-revalidate=604800');
    return res.status(200).json({
      query,
      cached: false,
      items,
    });
  } catch (err: any) {
    if (err?.name === 'AbortError') {
      return res.status(504).json({
        error: 'Kết nối từ điển mở bị quá thời gian chờ.',
        items: [],
      });
    }
    return res.status(502).json({
      error: formatSafeServerError(err, 'Không thể tải dữ liệu từ điển mở.'),
      items: [],
    });
  } finally {
    clearTimeout(timeout);
  }
}
