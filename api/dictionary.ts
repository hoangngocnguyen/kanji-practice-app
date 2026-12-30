import { GoogleGenAI } from '@google/genai';
import { formatSafeServerError } from './_lib/errorFormatter.js';
import { enforceRateLimit, guardApiOriginAndOptions } from './_lib/security.js';
import { getSupabaseAdmin, isServerSupabaseConfigured } from './_lib/supabaseAdmin.js';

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
  shortVi?: string;
  sensesVi?: string[];
  viSource?: string;
}

interface CachedViEntry {
  shortVi: string;
  sensesVi: string[];
  source: string;
  expiresAt: number;
}

interface CacheRecord {
  expiresAt: number;
  items: DictionaryProxyItem[];
}

interface TranslateRequestItem {
  word: string;
  reading: string;
  hanViet?: string;
  jlpt?: string;
  senses: Array<{
    glosses: string[];
    partsOfSpeech?: string[];
  }>;
}

const CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const VI_MEMORY_TTL_MS = 12 * 60 * 60 * 1000;
const MAX_CACHE_ENTRIES = 250;
const MAX_VI_CACHE_ENTRIES = 2000;
const MAX_BATCH_TRANSLATE_ITEMS = 8;

const memoryCache = new Map<string, CacheRecord>();
const viMemoryCache = new Map<string, CachedViEntry>();

let cachedAi: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  if (!cachedAi) {
    cachedAi = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
  }
  return cachedAi;
}

function buildWordKey(word: string, reading: string): string {
  return `${String(word || '').trim()}|${String(reading || '').trim()}`;
}

function sanitizeText(input: unknown, maxLen = 160): string {
  return String(input || '')
    .replace(/[<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

function isWikipediaJunkSense(partsOfSpeech?: string[], glosses?: string[]): boolean {
  if (Array.isArray(partsOfSpeech)) {
    for (const pos of partsOfSpeech) {
      if (/wikipedia\s+definition/i.test(String(pos || ''))) {
        return true;
      }
    }
  }
  if (Array.isArray(glosses) && glosses.length > 0) {
    if (/^wikipedia\s+definition$/i.test(String(glosses[0] || '').trim())) {
      return true;
    }
  }
  return false;
}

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

function setViMemoryEntry(key: string, entry: Omit<CachedViEntry, 'expiresAt'>): void {
  if (!key || !entry.shortVi) return;
  if (viMemoryCache.size >= MAX_VI_CACHE_ENTRIES) {
    const oldestKey = viMemoryCache.keys().next().value;
    if (oldestKey) viMemoryCache.delete(oldestKey);
  }
  viMemoryCache.set(key, {
    shortVi: sanitizeText(entry.shortVi, 140),
    sensesVi: (Array.isArray(entry.sensesVi) ? entry.sensesVi : [])
      .map((s) => sanitizeText(s, 220))
      .filter(Boolean)
      .slice(0, 8),
    source: entry.source || 'ai',
    expiresAt: Date.now() + VI_MEMORY_TTL_MS,
  });
}

function getViMemoryEntry(key: string): CachedViEntry | null {
  const hit = viMemoryCache.get(key);
  if (!hit) return null;
  if (hit.expiresAt <= Date.now()) {
    viMemoryCache.delete(key);
    return null;
  }
  return hit;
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

    const dedupeKey = buildWordKey(word, reading);
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);

    const senses = (Array.isArray(entry.senses) ? entry.senses : [])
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
      .filter((s) => s.glosses.length > 0 && !isWikipediaJunkSense(s.partsOfSpeech, s.glosses))
      .slice(0, 8);

    if (senses.length === 0) continue;

    const otherForms = jpList
      .slice(1, 5)
      .map((alt) => ({
        word: String(alt.word || alt.reading || '').trim(),
        reading: String(alt.reading || alt.word || '').trim(),
      }))
      .filter((alt) => alt.word && buildWordKey(alt.word, alt.reading) !== dedupeKey);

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

async function fetchViCacheFromSupabase(
  wordKeys: string[]
): Promise<Map<string, { shortVi: string; sensesVi: string[]; source: string }>> {
  const result = new Map<string, { shortVi: string; sensesVi: string[]; source: string }>();
  const uniqueKeys = Array.from(new Set(wordKeys.map((k) => k.trim()).filter(Boolean))).slice(0, 30);
  if (uniqueKeys.length === 0) return result;

  const missingKeys: string[] = [];
  for (const key of uniqueKeys) {
    const mem = getViMemoryEntry(key);
    if (mem) {
      result.set(key, {
        shortVi: mem.shortVi,
        sensesVi: mem.sensesVi,
        source: mem.source,
      });
    } else {
      missingKeys.push(key);
    }
  }

  if (missingKeys.length === 0 || !isServerSupabaseConfigured()) {
    return result;
  }

  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('dict_vi_cache')
      .select('word_key, short_vi, senses_vi, source')
      .in('word_key', missingKeys);

    if (error || !Array.isArray(data)) {
      return result;
    }

    for (const row of data) {
      const key = String(row?.word_key || '').trim();
      const shortVi = sanitizeText(row?.short_vi, 140);
      const sensesVi = Array.isArray(row?.senses_vi)
        ? row.senses_vi.map((s: unknown) => sanitizeText(s, 220)).filter(Boolean).slice(0, 8)
        : [];
      const source = String(row?.source || 'ai');
      if (!key || (!shortVi && sensesVi.length === 0)) continue;
      const finalShort = shortVi || sensesVi[0] || '';
      const entry = {
        shortVi: finalShort,
        sensesVi: sensesVi.length > 0 ? sensesVi : [finalShort],
        source,
      };
      result.set(key, entry);
      setViMemoryEntry(key, entry);
    }
  } catch {
    // Gracefully skip Supabase cache lookup if table isn't migrated yet or temporarily unreachable
  }

  return result;
}

async function saveViCacheToSupabase(
  rows: Array<{
    wordKey: string;
    word: string;
    reading: string;
    hanViet: string;
    jlpt: string;
    shortVi: string;
    sensesVi: string[];
  }>
): Promise<boolean> {
  if (rows.length === 0 || !isServerSupabaseConfigured()) return false;

  try {
    const supabase = getSupabaseAdmin();
    const keys = rows.map((r) => r.wordKey);

    // Avoid overwriting curated manual or viwiktionary entries with AI output
    const { data: existingData } = await supabase
      .from('dict_vi_cache')
      .select('word_key, source')
      .in('word_key', keys);

    const protectedKeys = new Set<string>();
    if (Array.isArray(existingData)) {
      for (const ex of existingData) {
        if (ex?.source === 'manual' || ex?.source === 'viwiktionary') {
          protectedKeys.add(String(ex.word_key));
        }
      }
    }

    const payload = rows
      .filter((r) => !protectedKeys.has(r.wordKey) && r.shortVi)
      .map((r) => ({
        word_key: r.wordKey,
        word: sanitizeText(r.word, 60),
        reading: sanitizeText(r.reading, 80),
        han_viet: sanitizeText(r.hanViet, 80),
        jlpt: /^N[1-5]$/.test(r.jlpt) ? r.jlpt : '',
        short_vi: sanitizeText(r.shortVi, 140),
        senses_vi: r.sensesVi.map((s) => sanitizeText(s, 220)).filter(Boolean).slice(0, 8),
        source: 'ai',
      }));

    if (payload.length === 0) return true;

    const { error } = await supabase
      .from('dict_vi_cache')
      .upsert(payload, { onConflict: 'word_key' });
    if (error) {
      console.warn('dict_vi_cache upsert skipped:', error.message);
      return false;
    }
    return true;
  } catch (err: any) {
    console.warn('dict_vi_cache upsert skipped:', err?.message || err);
    return false;
  }
}

function attachViCache(
  items: DictionaryProxyItem[],
  viMap: Map<string, { shortVi: string; sensesVi: string[]; source: string }>
): DictionaryProxyItem[] {
  if (viMap.size === 0) return items;
  return items.map((item) => {
    const hit = viMap.get(buildWordKey(item.word, item.reading));
    if (!hit) return item;
    return {
      ...item,
      shortVi: hit.shortVi,
      sensesVi: hit.sensesVi,
      viSource: hit.source,
    };
  });
}

function normalizeTranslatePayload(rawItems: unknown): TranslateRequestItem[] {
  if (!Array.isArray(rawItems)) return [];
  const clean: TranslateRequestItem[] = [];
  const seen = new Set<string>();

  for (const raw of rawItems.slice(0, MAX_BATCH_TRANSLATE_ITEMS)) {
    if (!raw || typeof raw !== 'object') continue;
    const obj = raw as Record<string, unknown>;
    const word = sanitizeText(obj.word, 60);
    const reading = sanitizeText(obj.reading || obj.word, 80);
    if (!word) continue;

    const key = buildWordKey(word, reading);
    if (seen.has(key)) continue;

    const rawSenses = Array.isArray(obj.senses) ? obj.senses : [];
    const senses = rawSenses
      .slice(0, 6)
      .map((s) => {
        const sObj = (s || {}) as Record<string, unknown>;
        const glosses = Array.isArray(sObj.glosses)
          ? sObj.glosses.map((g) => sanitizeText(g, 120)).filter(Boolean).slice(0, 5)
          : [];
        const partsOfSpeech = Array.isArray(sObj.partsOfSpeech)
          ? sObj.partsOfSpeech.map((p) => sanitizeText(p, 50)).filter(Boolean).slice(0, 3)
          : [];
        return { glosses, partsOfSpeech };
      })
      .filter((s) => s.glosses.length > 0 && !isWikipediaJunkSense(s.partsOfSpeech, s.glosses));

    if (senses.length === 0) continue;
    seen.add(key);

    clean.push({
      word,
      reading,
      hanViet: sanitizeText(obj.hanViet, 80),
      jlpt: /^N[1-5]$/.test(String(obj.jlpt || '')) ? String(obj.jlpt) : '',
      senses,
    });
  }

  return clean;
}

const DICT_CORS_OPTIONS = {
  methods: 'GET, POST, OPTIONS',
  headers: 'Content-Type',
  allowChromeExtension: true,
};

const MAX_OCR_BASE64_CHARS = 3_600_000; // ~2.6MB binary image max

function extractUniqueKanjiFromText(text: string): string[] {
  const matches = String(text || '').match(/[\u4e00-\u9faf\u3400-\u4dbf]/g) || [];
  return Array.from(new Set(matches)).slice(0, 60);
}

async function handleImageOcrPost(req: any, res: any) {
  const allowed = enforceRateLimit(req, res, {
    bucket: 'api:dictionary:ocr',
    max: 15,
    windowMs: 60 * 1000,
  });
  if (!allowed) return;

  const rawDataUrl = typeof req.body?.imageDataUrl === 'string' ? req.body.imageDataUrl.trim() : '';
  const match = rawDataUrl.match(/^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=\s]+)$/);
  if (!match) {
    return res.status(400).json({
      error: 'Định dạng ảnh không hợp lệ (chỉ hỗ trợ PNG, JPEG, WebP).',
      text: '',
      kanjis: [],
    });
  }

  const mimeType = match[1];
  const base64Data = match[2].replace(/\s+/g, '');
  if (!base64Data || base64Data.length > MAX_OCR_BASE64_CHARS) {
    return res.status(413).json({
      error: 'Ảnh quá lớn để nhận diện (tối đa khoảng 2.5 MB).',
      text: '',
      kanjis: [],
    });
  }

  const ai = getGeminiClient();
  if (!ai) {
    return res.status(503).json({
      error: 'Nhận diện chữ từ ảnh hiện chưa sẵn sàng trên máy chủ.',
      text: '',
      kanjis: [],
    });
  }

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      store: false,
      generation_config: { thinking_level: 'minimal' },
      system_instruction:
        'Bạn là bộ OCR tiếng Nhật cực kỳ chính xác. Chỉ trích xuất đúng văn bản tiếng Nhật (Kanji, Hiragana, Katakana, đọc được cả chữ dọc manga, phụ đề, biển hiệu, chữ viết tay) nhìn thấy trong ảnh. Không dịch, không giải thích, không thêm ký tự thừa.',
      input: [
        {
          type: 'image',
          mime_type: mimeType,
          data: base64Data,
        },
        {
          type: 'text',
          text: 'Trích xuất toàn bộ văn bản tiếng Nhật trong ảnh theo đúng thứ tự đọc. Trả về JSON.',
        },
      ],
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            text: { type: 'string', description: 'Exact Japanese text transcribed from the image.' },
          },
          required: ['text'],
        },
      },
    });

    const rawText = interaction.output_text?.trim() || '{}';
    const parsed = JSON.parse(rawText) as { text?: string };
    const text = sanitizeText(parsed?.text || '', 400);
    const kanjis = extractUniqueKanjiFromText(text);

    return res.status(200).json({ text, kanjis });
  } catch (err: any) {
    const status = Number(err?.status || err?.statusCode || 0);
    console.error('dictionary ocr error:', err?.message || err);
    if (status === 429) {
      return res.status(429).json({
        error: 'Đã chạm giới hạn lượt quét ảnh. Vui lòng thử lại sau ít phút.',
        text: '',
        kanjis: [],
      });
    }
    if (status === 403 || status === 401) {
      return res.status(502).json({
        error: 'Xác thực dịch vụ nhận diện ảnh thất bại trên máy chủ.',
        text: '',
        kanjis: [],
      });
    }
    return res.status(502).json({
      error: formatSafeServerError(err, 'Không thể nhận diện chữ trong ảnh lúc này.'),
      text: '',
      kanjis: [],
    });
  }
}

async function handleBatchTranslatePost(req: any, res: any) {
  const allowed = enforceRateLimit(req, res, {
    bucket: 'api:dictionary:vi',
    max: 24,
    windowMs: 60 * 1000,
  });
  if (!allowed) return;

  const items = normalizeTranslatePayload(req.body?.items);
  if (items.length === 0) {
    return res.status(400).json({
      error: 'Không có mục từ hợp lệ để dịch.',
      translations: {},
    });
  }

  const wordKeys = items.map((it) => buildWordKey(it.word, it.reading));
  const cachedMap = await fetchViCacheFromSupabase(wordKeys);

  const translations: Record<string, { shortVi: string; sensesVi: string[]; source: string }> = {};
  const toTranslate: TranslateRequestItem[] = [];

  for (const item of items) {
    const key = buildWordKey(item.word, item.reading);
    const hit = cachedMap.get(key);
    if (hit) {
      translations[key] = hit;
    } else {
      toTranslate.push(item);
    }
  }

  if (toTranslate.length === 0) {
    return res.status(200).json({
      translations,
      cachedCount: items.length,
      translatedCount: 0,
    });
  }

  const ai = getGeminiClient();
  if (!ai) {
    return res.status(503).json({
      error: 'Dịch nghĩa tiếng Việt tự động hiện chưa sẵn sàng trên máy chủ.',
      translations,
      cachedCount: Object.keys(translations).length,
      translatedCount: 0,
    });
  }

  const compactPromptPayload = toTranslate.map((item, idx) => ({
    id: idx,
    word: item.word,
    reading: item.reading,
    hanViet: item.hanViet || '',
    senses: item.senses.map((s) => ({
      pos: s.partsOfSpeech?.slice(0, 2).join(', ') || '',
      en: s.glosses.join('; '),
    })),
  }));

  const systemInstruction = [
    'Bạn là biên tập viên từ điển Nhật–Việt chuẩn xác, súc tích.',
    'Nhiệm vụ: dịch các mục từ tiếng Nhật (kèm nghĩa gốc tiếng Anh từ JMdict và gợi ý âm Hán-Việt) sang tiếng Việt tự nhiên, ngắn gọn theo phong cách từ điển.',
    'Quy tắc bắt buộc:',
    '1. "shortVi": 1–3 nghĩa tiếng Việt cốt lõi, ngắn gọn (dưới 50 ký tự), phân tách bằng dấu phẩy. Ví dụ: "phát hiện, khám phá".',
    '2. "sensesVi": mảng chuỗi tiếng Việt có ĐÚNG số phần tử bằng mảng "senses" đầu vào, mỗi phần tử tương ứng đúng 1 sense.',
    '3. Giữ nguyên tên riêng/khái niệm lịch sử chuẩn tiếng Việt (ví dụ Age of Discovery -> Thời đại Khám phá).',
    '4. Không lặp lại nguyên văn tiếng Anh nếu có từ tiếng Việt tự nhiên tương đương. Không thêm ngoặc giải thích dài dòng hay thẻ HTML.',
    '5. Tận dụng âm Hán-Việt để chọn từ vựng sát nghĩa, tránh dịch máy ngô nghê.',
  ].join('\n');

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: JSON.stringify(compactPromptPayload),
      system_instruction: systemInstruction,
      store: false,
      generation_config: { thinking_level: 'minimal' },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            entries: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  id: { type: 'integer' },
                  shortVi: { type: 'string' },
                  sensesVi: {
                    type: 'array',
                    items: { type: 'string' },
                  },
                },
                required: ['id', 'shortVi', 'sensesVi'],
              },
            },
          },
          required: ['entries'],
        },
      },
    });

    const rawText = interaction.output_text?.trim() || '';
    if (!rawText) {
      throw new Error('Empty translation response.');
    }

    const parsed = JSON.parse(rawText) as {
      entries?: Array<{
        id?: number;
        shortVi?: string;
        sensesVi?: string[];
      }>;
    };

    const parsedEntries = Array.isArray(parsed?.entries) ? parsed.entries : [];
    const rowsToSave: Array<{
      wordKey: string;
      word: string;
      reading: string;
      hanViet: string;
      jlpt: string;
      shortVi: string;
      sensesVi: string[];
    }> = [];

    let translatedCount = 0;

    for (const entry of parsedEntries) {
      const idx = Number(entry?.id);
      if (!Number.isInteger(idx) || idx < 0 || idx >= toTranslate.length) continue;
      const src = toTranslate[idx];
      const key = buildWordKey(src.word, src.reading);
      const shortVi = sanitizeText(entry?.shortVi, 140);
      const sensesVi = Array.isArray(entry?.sensesVi)
        ? entry.sensesVi.map((s) => sanitizeText(s, 220)).filter(Boolean).slice(0, src.senses.length)
        : [];
      const finalShort = shortVi || sensesVi[0] || '';
      if (!finalShort) continue;
      const finalSenses = sensesVi.length > 0 ? sensesVi : [finalShort];

      const record = { shortVi: finalShort, sensesVi: finalSenses, source: 'ai' };
      translations[key] = record;
      setViMemoryEntry(key, record);
      rowsToSave.push({
        wordKey: key,
        word: src.word,
        reading: src.reading,
        hanViet: src.hanViet || '',
        jlpt: src.jlpt || '',
        shortVi: finalShort,
        sensesVi: finalSenses,
      });
      translatedCount += 1;
    }

    // Persist to Supabase shared cache so future lookups across all users hit Tier 2 (0 AI cost)
    const persistedToSupabase = await saveViCacheToSupabase(rowsToSave);

    return res.status(200).json({
      translations,
      cachedCount: items.length - toTranslate.length,
      translatedCount,
      persistedToSupabase,
    });
  } catch (err: any) {
    const status = Number(err?.status || err?.statusCode || 0);
    console.error('dictionary batch translate error:', err?.message || err);
    if (status === 429) {
      return res.status(429).json({
        error: 'Đã chạm giới hạn lượt dịch tự động. Vui lòng thử lại sau ít phút.',
        translations,
      });
    }
    if (status === 403 || status === 401) {
      return res.status(502).json({
        error: 'Xác thực dịch vụ dịch AI thất bại trên máy chủ.',
        translations,
      });
    }
    return res.status(502).json({
      error: formatSafeServerError(err, 'Không thể dịch nghĩa tiếng Việt lúc này.'),
      translations,
    });
  }
}

export default async function handler(req: any, res: any) {
  if (guardApiOriginAndOptions(req, res, DICT_CORS_OPTIONS) === 'handled') {
    return;
  }

  if (req.method === 'POST') {
    if (String(req.body?.mode || '').toLowerCase() === 'ocr') {
      return handleImageOcrPost(req, res);
    }
    return handleBatchTranslatePost(req, res);
  }

  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET, POST, OPTIONS');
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
  const rawLang = Array.isArray(req.query?.lang) ? req.query.lang[0] : req.query?.lang;
  const wantVi = String(rawLang || '').toLowerCase() === 'vi';

  if (!query) {
    return res.status(400).json({ error: 'Thiếu từ khóa tra cứu.' });
  }
  if (query.length > 80) {
    return res.status(400).json({ error: 'Từ khóa tra cứu quá dài (tối đa 80 ký tự).' });
  }

  const setDictionaryCacheHeader = (items: DictionaryProxyItem[]) => {
    if (!wantVi) {
      res.setHeader('Cache-Control', 'public, s-maxage=86400, stale-while-revalidate=604800');
      return;
    }
    const topItems = items.slice(0, 5);
    const allTopHaveVi =
      topItems.length > 0 && topItems.every((it) => Boolean(it.shortVi || it.sensesVi?.length));
    res.setHeader(
      'Cache-Control',
      allTopHaveVi ? 'public, s-maxage=3600, stale-while-revalidate=86400' : 'no-store'
    );
  };

  const cacheKey = query.toLowerCase();
  const cached = memoryCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    let items = cached.items;
    if (wantVi && items.length > 0) {
      const viMap = await fetchViCacheFromSupabase(
        items.map((it) => buildWordKey(it.word, it.reading))
      );
      items = attachViCache(items, viMap);
    }
    setDictionaryCacheHeader(items);
    return res.status(200).json({
      query,
      cached: true,
      items,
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
    const baseItems = transformJishoEntries(rawList);

    setCacheEntry(cacheKey, baseItems);

    let items = baseItems;
    if (wantVi && baseItems.length > 0) {
      const viMap = await fetchViCacheFromSupabase(
        baseItems.map((it) => buildWordKey(it.word, it.reading))
      );
      items = attachViCache(baseItems, viMap);
    }

    setDictionaryCacheHeader(items);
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
