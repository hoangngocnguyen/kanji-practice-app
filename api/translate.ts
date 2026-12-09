import dns from 'node:dns';
import { GoogleGenAI, Type } from '@google/genai';
import { formatSafeServerError } from './_lib/errorFormatter.js';
import { requireAuth } from './_lib/auth.js';
import { enforceRateLimit, guardApiOriginAndOptions } from './_lib/security.js';

try {
  dns.setDefaultResultOrder('ipv4first');
} catch {
  // Ignore in runtimes that do not support setDefaultResultOrder
}

const GEMINI_FLASH_MODEL = 'gemini-4-hydrogen';
const MAX_GOOGLE_TEXT_LENGTH = 2000;
const MAX_GEMINI_TEXT_LENGTH = 1500;
const MAX_GRAMMAR_TEXT_LENGTH = 800;
const MAX_SCAN_BASE64_LENGTH = 2_800_000;
const MAX_SCAN_HINT_LENGTH = 120;
const ALLOWED_IMAGE_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);

function createGeminiClient(apiKey: string, timeoutMs = 20000): GoogleGenAI {
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
      timeout: timeoutMs,
    },
  });
}

function clampStr(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

async function translateViaGoogleGtx(text: string, sourceLang = 'ja'): Promise<string | null> {
  try {
    const gtxUrl = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${encodeURIComponent(sourceLang)}&tl=vi&dt=t&q=${encodeURIComponent(text)}`;
    const res = await fetch(gtxUrl, {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
        Accept: 'application/json, text/plain, */*',
      },
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return null;
    const data = await res.json();
    if (Array.isArray(data) && Array.isArray(data[0])) {
      const joined = data[0]
        .map((chunk: any) => (chunk && chunk[0] ? chunk[0] : ''))
        .filter(Boolean)
        .join('')
        .trim();
      return joined || null;
    }
  } catch {
    return null;
  }
  return null;
}

async function translateViaMyMemory(text: string, sourceLang = 'ja'): Promise<string | null> {
  try {
    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=${encodeURIComponent(sourceLang)}|vi`;
    const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
    if (!res.ok) return null;
    const data = await res.json();
    const translated = data?.responseData?.translatedText?.trim();
    if (
      translated &&
      !translated.toUpperCase().includes('MYMEMORY WARNING') &&
      translated.toLowerCase() !== text.toLowerCase()
    ) {
      return translated;
    }
  } catch {
    return null;
  }
  return null;
}

async function handleAnalyzeGrammar(req: any, res: any) {
  if (
    !enforceRateLimit(req, res, {
      bucket: 'translate:grammar:ip',
      max: 20,
      windowMs: 60 * 1000,
      message: 'Bạn gửi yêu cầu phân tích ngữ pháp quá nhanh. Vui lòng chờ vài giây rồi thử lại.',
    })
  ) {
    return;
  }

  const auth = await requireAuth(req, res);
  if (!auth) return;

  if (
    !enforceRateLimit(req, res, {
      bucket: 'translate:grammar:minute',
      keySuffix: `user:${auth.user.id}`,
      max: 10,
      windowMs: 60 * 1000,
      message: 'Bạn đang dùng phân tích ngữ pháp AI hơi nhanh (tối đa 10 lượt/phút). Vui lòng đợi một lát.',
    })
  ) {
    return;
  }

  if (
    !enforceRateLimit(req, res, {
      bucket: 'translate:grammar:hourly',
      keySuffix: `user:${auth.user.id}`,
      max: 60,
      windowMs: 60 * 60 * 1000,
      message: 'Bạn đã đạt giới hạn 60 lượt phân tích ngữ pháp AI trong giờ này.',
    })
  ) {
    return;
  }

  const rawText = req.body?.text;
  if (!rawText || typeof rawText !== 'string' || !rawText.trim()) {
    return res.status(400).json({ error: 'Vui lòng nhập câu tiếng Nhật cần phân tích ngữ pháp.' });
  }

  const trimmedText = rawText.trim();
  if (trimmedText.length > MAX_GRAMMAR_TEXT_LENGTH) {
    return res.status(400).json({
      error: `Phân tích ngữ pháp hỗ trợ tối đa ${MAX_GRAMMAR_TEXT_LENGTH} ký tự mỗi lần (hiện tại ${trimmedText.length} ký tự).`,
      code: 'TEXT_TOO_LONG',
    });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(503).json({
      error: 'Máy chủ chưa cấu hình GEMINI_API_KEY để phân tích ngữ pháp AI.',
      code: 'NO_API_KEY',
    });
  }

  try {
    const ai = createGeminiClient(apiKey, 20000);
    const prompt = `Bạn là giảng viên tiếng Nhật chuyên nghiệp dạy cho người Việt. Hãy phân tích chi tiết cấu trúc ngữ pháp và từng từ/cụm từ trong câu tiếng Nhật sau:
"${trimmedText}"

YÊU CẦU:
1. "naturalTranslation": Dịch nghĩa tiếng Việt tự nhiên, sát ngữ cảnh.
2. "sentenceSummary": Giải thích ngắn gọn sắc thái (lịch sự/thân mật, ý định người nói, thì/thể chính) bằng tiếng Việt (1-2 câu).
3. "grammarPoints": Liệt kê các mẫu ngữ pháp quan trọng có trong câu (pattern, jlptLevel như N5/N4/N3/N2/N1, usage tóm tắt công thức, explanation giải thích ngắn gọn bằng tiếng Việt).
4. "tokens": Tách các từ/trợ từ quan trọng trong câu theo đúng thứ tự. Với mỗi token, trả về:
   - "surface": dạng xuất hiện trong câu (vd: 食べなければなりません)
   - "baseForm": dạng từ điển nguyên thể để lưu vào sổ từ vựng (vd: 食べる); với danh từ/trợ từ giữ nguyên
   - "reading": cách đọc Hiragana/Katakana của từ nguyên thể
   - "conjugation": thể chia trong câu (vd: Thể sai khiến bị động, Thể điều kiện + phải làm, Quá khứ lịch sự, hoặc "Từ gốc" nếu không chia)
   - "partOfSpeech": từ loại ngắn gọn bằng tiếng Việt (vd: Động từ nhóm 2, Tính từ -i, Danh từ, Trợ từ)
   - "hanViet": âm Hán-Việt viết hoa nếu từ chứa Kanji (vd: THỰC), để rỗng "" nếu thuần Kana
   - "meaning": nghĩa tiếng Việt ngắn gọn, rõ ràng`;

    const response = await ai.models.generateContent({
      model: GEMINI_FLASH_MODEL,
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            sentenceSummary: { type: Type.STRING },
            naturalTranslation: { type: Type.STRING },
            grammarPoints: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  pattern: { type: Type.STRING },
                  jlptLevel: { type: Type.STRING },
                  usage: { type: Type.STRING },
                  explanation: { type: Type.STRING },
                },
                required: ['pattern', 'jlptLevel', 'usage', 'explanation'],
              },
            },
            tokens: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  surface: { type: Type.STRING },
                  baseForm: { type: Type.STRING },
                  reading: { type: Type.STRING },
                  conjugation: { type: Type.STRING },
                  partOfSpeech: { type: Type.STRING },
                  hanViet: { type: Type.STRING },
                  meaning: { type: Type.STRING },
                },
                required: [
                  'surface',
                  'baseForm',
                  'reading',
                  'conjugation',
                  'partOfSpeech',
                  'meaning',
                ],
              },
            },
          },
          required: ['sentenceSummary', 'naturalTranslation', 'grammarPoints', 'tokens'],
        },
      },
    });

    const rawJson = response.text?.trim();
    if (!rawJson) {
      throw new Error('Không nhận được kết quả phân tích từ AI.');
    }

    const parsed = JSON.parse(rawJson);
    const grammarPoints = Array.isArray(parsed?.grammarPoints)
      ? parsed.grammarPoints
          .slice(0, 12)
          .map((g: any) => ({
            pattern: clampStr(g?.pattern, 80),
            jlptLevel: clampStr(g?.jlptLevel, 24) || 'Ngữ pháp',
            usage: clampStr(g?.usage, 140),
            explanation: clampStr(g?.explanation, 400),
          }))
          .filter((g: any) => g.pattern && g.explanation)
      : [];

    const tokens = Array.isArray(parsed?.tokens)
      ? parsed.tokens
          .slice(0, 40)
          .map((t: any) => ({
            surface: clampStr(t?.surface, 80),
            baseForm: clampStr(t?.baseForm, 80) || clampStr(t?.surface, 80),
            reading: clampStr(t?.reading, 80),
            conjugation: clampStr(t?.conjugation, 100) || 'Từ gốc',
            partOfSpeech: clampStr(t?.partOfSpeech, 60) || 'Từ vựng',
            hanViet: clampStr(t?.hanViet, 80).toUpperCase(),
            meaning: clampStr(t?.meaning, 180),
          }))
          .filter((t: any) => t.surface && t.meaning)
      : [];

    return res.status(200).json({
      analysis: {
        sentenceSummary: clampStr(parsed?.sentenceSummary, 400),
        naturalTranslation: clampStr(parsed?.naturalTranslation, 1200),
        grammarPoints,
        tokens,
      },
      model: GEMINI_FLASH_MODEL,
    });
  } catch (err: any) {
    console.error('Lỗi phân tích ngữ pháp AI:', err);
    return res.status(500).json({
      error: formatSafeServerError(err, 'Không thể phân tích ngữ pháp lúc này. Vui lòng thử lại sau.'),
    });
  }
}

async function handleScanTextbook(req: any, res: any) {
  if (
    !enforceRateLimit(req, res, {
      bucket: 'translate:scan:ip',
      max: 10,
      windowMs: 60 * 1000,
      message: 'Bạn gửi yêu cầu quét trang sách quá nhanh. Vui lòng chờ một lát.',
    })
  ) {
    return;
  }

  const auth = await requireAuth(req, res);
  if (!auth) return;

  if (
    !enforceRateLimit(req, res, {
      bucket: 'translate:scan:minute',
      keySuffix: `user:${auth.user.id}`,
      max: 4,
      windowMs: 60 * 1000,
      message: 'Tối đa 4 lượt quét ảnh trang sách mỗi phút. Vui lòng đợi giây lát.',
    })
  ) {
    return;
  }

  if (
    !enforceRateLimit(req, res, {
      bucket: 'translate:scan:daily',
      keySuffix: `user:${auth.user.id}`,
      max: 25,
      windowMs: 24 * 60 * 60 * 1000,
      message: 'Bạn đã dùng hết hạn mức 25 lượt quét ảnh trang sách AI trong ngày hôm nay.',
    })
  ) {
    return;
  }

  const rawMime = typeof req.body?.mimeType === 'string' ? req.body.mimeType.trim().toLowerCase() : '';
  const rawBase64 = typeof req.body?.imageBase64 === 'string' ? req.body.imageBase64.trim() : '';
  const hint = clampStr(req.body?.hint, MAX_SCAN_HINT_LENGTH);

  if (!ALLOWED_IMAGE_MIMES.has(rawMime)) {
    return res.status(400).json({
      error: 'Định dạng ảnh không được hỗ trợ. Chỉ chấp nhận JPG, PNG hoặc WEBP.',
    });
  }

  const cleanBase64 = rawBase64.replace(/^data:[^;]+;base64,/, '');
  if (!cleanBase64 || cleanBase64.length > MAX_SCAN_BASE64_LENGTH) {
    return res.status(400).json({
      error: 'Ảnh quá lớn hoặc trống. Hệ thống hỗ trợ ảnh nén tối đa ~2MB.',
    });
  }

  if (!/^[A-Za-z0-9+/=]+$/.test(cleanBase64)) {
    return res.status(400).json({ error: 'Dữ liệu ảnh base64 không hợp lệ.' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(503).json({
      error: 'Máy chủ chưa cấu hình GEMINI_API_KEY để quét trang sách AI.',
      code: 'NO_API_KEY',
    });
  }

  try {
    const ai = createGeminiClient(apiKey, 30000);
    const hintLine = hint
      ? `Ngữ cảnh / giáo trình người dùng gợi ý: "${hint}".`
      : 'Tự động nhận diện bảng từ vựng hoặc đoạn văn học tiếng Nhật trong ảnh.';

    const prompt = `Bạn là chuyên gia biên soạn giáo trình tiếng Nhật - Việt. Hãy đọc kỹ hình ảnh trang sách / bảng từ vựng / bài đọc tiếng Nhật này và trích xuất danh sách từ vựng học tập chuẩn xác để tạo thẻ ôn tập (flashcard).
${hintLine}

QUY TẮC BẮT BUỘC:
1. Trích xuất tối đa 25 từ vựng quan trọng/hữu ích nhất trong ảnh (ưu tiên các từ mới, danh từ, động từ, tính từ, cụm từ đặc trưng). Bỏ qua số trang, tiêu đề rác.
2. Mỗi mục trong "items" phải gồm:
   - "word": từ tiếng Nhật (ưu tiên dạng Kanji chuẩn nếu trong ảnh có hoặc là từ quen thuộc, giữ nguyên dạng nguyên thể).
   - "reading": âm đọc Hiragana/Katakana chính xác (không để phiên âm Romaji).
   - "meaning": nghĩa tiếng Việt ngắn gọn, tự nhiên, chính xác theo ngữ cảnh trang sách.
   - "partOfSpeech": từ loại ngắn gọn bằng tiếng Việt (vd: Danh từ, Động từ nhóm 1, Tính từ -na).
   - "hanViet": âm Hán-Việt viết hoa nếu từ có chữ Hán (vd: ĐỒ THƯ QUÁN), hoặc rỗng "" nếu không có.
   - "note": ghi chú ngắn về cách dùng/ngữ cảnh nếu cần (có thể để rỗng).
   - "examples": tạo 1 câu ví dụ tiếng Nhật ngắn gọn tự nhiên (hoặc lấy nguyên câu xuất hiện trong ảnh nếu có) gồm "jp", "kana", "vi".
3. "pageSummary": 1 câu mô tả ngắn chủ đề của trang sách trong ảnh.`;

    const response = await ai.models.generateContent({
      model: GEMINI_FLASH_MODEL,
      contents: [
        {
          inlineData: {
            mimeType: rawMime,
            data: cleanBase64,
          },
        },
        { text: prompt },
      ],
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            pageSummary: { type: Type.STRING },
            items: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  word: { type: Type.STRING },
                  reading: { type: Type.STRING },
                  meaning: { type: Type.STRING },
                  partOfSpeech: { type: Type.STRING },
                  hanViet: { type: Type.STRING },
                  note: { type: Type.STRING },
                  examples: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        jp: { type: Type.STRING },
                        kana: { type: Type.STRING },
                        vi: { type: Type.STRING },
                      },
                      required: ['jp', 'vi'],
                    },
                  },
                },
                required: ['word', 'reading', 'meaning', 'examples'],
              },
            },
          },
          required: ['pageSummary', 'items'],
        },
      },
    });

    const rawJson = response.text?.trim();
    if (!rawJson) {
      throw new Error('Không trích xuất được từ vựng từ ảnh.');
    }

    const parsed = JSON.parse(rawJson);
    const items = Array.isArray(parsed?.items)
      ? parsed.items
          .slice(0, 30)
          .map((it: any) => {
            const word = clampStr(it?.word, 80);
            const meaning = clampStr(it?.meaning, 180);
            if (!word || !meaning) return null;
            const examples = Array.isArray(it?.examples)
              ? it.examples
                  .slice(0, 3)
                  .map((ex: any) => {
                    const jp = clampStr(ex?.jp, 260);
                    const vi = clampStr(ex?.vi, 260);
                    const kana = clampStr(ex?.kana, 260);
                    if (!jp || !vi) return null;
                    return { jp, kana: kana || undefined, vi };
                  })
                  .filter(Boolean)
              : [];
            return {
              word,
              reading: clampStr(it?.reading, 80),
              meaning,
              partOfSpeech: clampStr(it?.partOfSpeech, 60) || undefined,
              hanViet: clampStr(it?.hanViet, 80).toUpperCase() || undefined,
              note: clampStr(it?.note, 240) || undefined,
              examples,
            };
          })
          .filter(Boolean)
      : [];

    return res.status(200).json({
      scanResult: {
        pageSummary: clampStr(parsed?.pageSummary, 240),
        items,
      },
      model: GEMINI_FLASH_MODEL,
    });
  } catch (err: any) {
    console.error('Lỗi quét trang sách AI:', err);
    return res.status(500).json({
      error: formatSafeServerError(
        err,
        'Không thể phân tích trang sách lúc này. Hãy thử ảnh rõ nét hơn hoặc thử lại sau.'
      ),
    });
  }
}

/**
 * Serverless / Express translate & AI study assistant handler
 * Supports:
 * 1. action: 'translate' (default) -> Google Translate GTX / MyMemory / Gemini AI
 * 2. action: 'analyze_grammar' -> AI Grammar & Conjugation Breakdown (auth required)
 * 3. action: 'scan_textbook' -> Multimodal AI Textbook Page -> Vocab Flashcards (auth required)
 */
export default async function handler(req: any, res: any) {
  if (
    guardApiOriginAndOptions(req, res, {
      methods: 'GET, POST, OPTIONS',
      headers: 'Content-Type, Authorization',
    }) === 'handled'
  ) {
    return;
  }

  if (req.method === 'GET') {
    if (
      !enforceRateLimit(req, res, {
        bucket: 'translate:info',
        max: 30,
        windowMs: 60 * 1000,
      })
    ) {
      return;
    }

    return res.status(200).json({
      status: 'online',
      service: 'Kanji Stroke Tool - Multi-Engine Translation & AI Study API',
      engines: ['google (default - fast & accurate)', 'gemini (AI contextual - auth required)'],
      actions: ['translate', 'analyze_grammar', 'scan_textbook'],
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
      limits: {
        googleMaxChars: MAX_GOOGLE_TEXT_LENGTH,
        geminiMaxChars: MAX_GEMINI_TEXT_LENGTH,
        grammarMaxChars: MAX_GRAMMAR_TEXT_LENGTH,
      },
    });
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Chỉ chấp nhận phương thức POST hoặc GET' });
  }

  const action = typeof req.body?.action === 'string' ? req.body.action.trim() : 'translate';

  if (action === 'analyze_grammar') {
    return handleAnalyzeGrammar(req, res);
  }
  if (action === 'scan_textbook') {
    return handleScanTextbook(req, res);
  }

  // Anti-DDoS IP rate limit for translation requests
  if (
    !enforceRateLimit(req, res, {
      bucket: 'translate:ip',
      max: 25,
      windowMs: 60 * 1000,
      message: 'Bạn gửi yêu cầu dịch quá nhanh. Vui lòng chờ vài giây rồi thử lại.',
    })
  ) {
    return;
  }

  const rawText = req.body?.text;
  const requestedEngine = req.body?.engine === 'gemini' ? 'gemini' : 'google';

  if (!rawText || typeof rawText !== 'string' || !rawText.trim()) {
    return res.status(400).json({ error: 'Vui lòng cung cấp văn bản tiếng Nhật cần dịch' });
  }

  const trimmedText = rawText.trim();
  const maxAllowedLen =
    requestedEngine === 'gemini' ? MAX_GEMINI_TEXT_LENGTH : MAX_GOOGLE_TEXT_LENGTH;

  if (trimmedText.length > maxAllowedLen) {
    return res.status(400).json({
      error: `Văn bản dịch tối đa ${maxAllowedLen} ký tự mỗi lần (hiện tại ${trimmedText.length} ký tự).`,
      code: 'TEXT_TOO_LONG',
    });
  }

  // 1. ENGINE 1: GOOGLE TRANSLATE (Free, never falls through to paid Gemini AI)
  if (requestedEngine === 'google') {
    const gtxTranslated = await translateViaGoogleGtx(trimmedText, 'ja');
    if (gtxTranslated) {
      return res.status(200).json({
        translatedText: gtxTranslated,
        engine: 'google',
        source: 'Google Translate',
      });
    }

    const mmFallback = await translateViaMyMemory(trimmedText, 'ja');
    if (mmFallback) {
      return res.status(200).json({
        translatedText: mmFallback,
        engine: 'google',
        source: 'MyMemory Translate',
      });
    }

    return res.status(503).json({
      error: 'Dịch vụ dịch thuật hiện đang bận. Vui lòng thử lại sau ít giây.',
    });
  }

  // 2. ENGINE 2: GEMINI AI (Requires authenticated user + per-user rate/quota caps)
  const auth = await requireAuth(req, res);
  if (!auth) return;

  if (
    !enforceRateLimit(req, res, {
      bucket: 'translate:gemini:minute',
      keySuffix: `user:${auth.user.id}`,
      max: 12,
      windowMs: 60 * 1000,
      message: 'Bạn đang dùng Gemini AI hơi nhanh (tối đa 12 lượt/phút). Vui lòng đợi một lát.',
    })
  ) {
    return;
  }

  if (
    !enforceRateLimit(req, res, {
      bucket: 'translate:gemini:hourly',
      keySuffix: `user:${auth.user.id}`,
      max: 80,
      windowMs: 60 * 60 * 1000,
      message: 'Bạn đã đạt giới hạn lượt dịch Gemini AI trong giờ này. Bạn vẫn có thể dùng Google Dịch.',
    })
  ) {
    return;
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    const gtxFallback = await translateViaGoogleGtx(trimmedText, 'ja');
    if (gtxFallback) {
      return res.status(200).json({
        translatedText: gtxFallback,
        engine: 'google',
        source: 'Google Translate (Tự động chuyển do máy chủ chưa cấu hình Gemini)',
      });
    }

    return res.status(503).json({
      error: 'Chưa cấu hình GEMINI_API_KEY trên máy chủ.',
      code: 'NO_API_KEY',
    });
  }

  try {
    const ai = createGeminiClient(apiKey, 15000);

    const prompt = `Bạn là một dịch giả cao cấp chuyên ngữ Nhật - Việt. Hãy dịch chuẩn xác, tự nhiên và mượt mà văn bản tiếng Nhật sau đây sang tiếng Việt:
"${trimmedText}"

QUY TẮC BẮT BUỘC:
1. Trả về DUY NHẤT câu/đoạn dịch tiếng Việt hoàn chỉnh, không thêm bất kỳ lời dẫn, dấu ngoặc kép, ghi chú hay lời giải thích nào.
2. Nếu văn bản là câu hỏi giao tiếp đời thường: hãy dịch tự nhiên theo văn phong tiếng Việt (ví dụ: パクさんの国 = Ở nước anh/chị Park, 出産のお祝い = quà mừng sinh em bé).
3. Nếu văn bản là thành ngữ, tục ngữ, quán dụng ngữ: hãy dịch đúng nghĩa bóng kết hợp giải nghĩa sâu sắc (ví dụ: 七転び八起き -> Thất chuyển bát khởi: Bảy lần ngã, tám lần đứng dậy).
4. Giữ đúng sắc thái trang trọng/thân mật và ngữ pháp của câu gốc.`;

    const response = await ai.models.generateContent({
      model: GEMINI_FLASH_MODEL,
      contents: prompt,
    });

    const translatedText = response.text?.trim() || '';
    if (!translatedText) {
      throw new Error('Không thể tạo bản dịch phù hợp.');
    }

    return res.status(200).json({
      translatedText,
      engine: 'gemini',
      source: 'Gemini AI',
    });
  } catch (err: any) {
    console.error('Lỗi khi gọi Gemini AI, đang thử Google Translate dự phòng:', err);
    const gtxFallback = await translateViaGoogleGtx(trimmedText, 'ja');
    if (gtxFallback) {
      return res.status(200).json({
        translatedText: gtxFallback,
        engine: 'google',
        source: 'Google Translate (Dự phòng tự động)',
      });
    }

    return res.status(500).json({
      error: formatSafeServerError(err, 'Không thể dịch văn bản lúc này. Vui lòng thử lại sau.'),
    });
  }
}
