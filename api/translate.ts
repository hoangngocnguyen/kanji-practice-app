import dns from 'node:dns';
import { GoogleGenAI } from '@google/genai';
import { formatSafeServerError } from './_lib/errorFormatter.js';
import { requireAuth } from './_lib/auth.js';
import { enforceRateLimit, guardApiOriginAndOptions } from './_lib/security.js';

try {
  dns.setDefaultResultOrder('ipv4first');
} catch {
  // Ignore in runtimes that do not support setDefaultResultOrder
}

const MAX_GOOGLE_TEXT_LENGTH = 2000;
const MAX_GEMINI_TEXT_LENGTH = 1500;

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

/**
 * Serverless / Express translate handler
 * Supports:
 * 1. engine: 'google' (default) -> Google Translate via fast GTX endpoint (+ MyMemory fallback)
 * 2. engine: 'gemini' -> Gemini AI via @google/genai SDK (Requires authenticated session + strict quota)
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
      service: 'Kanji Stroke Tool - Multi-Engine Translation API',
      engines: ['google (default - fast & accurate)', 'gemini (AI contextual - auth required)'],
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
      limits: {
        googleMaxChars: MAX_GOOGLE_TEXT_LENGTH,
        geminiMaxChars: MAX_GEMINI_TEXT_LENGTH,
      },
    });
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Chỉ chấp nhận phương thức POST hoặc GET' });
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
    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
        timeout: 15000,
      },
    });

    const prompt = `Bạn là một dịch giả cao cấp chuyên ngữ Nhật - Việt. Hãy dịch chuẩn xác, tự nhiên và mượt mà văn bản tiếng Nhật sau đây sang tiếng Việt:
"${trimmedText}"

QUY TẮC BẮT BUỘC:
1. Trả về DUY NHẤT câu/đoạn dịch tiếng Việt hoàn chỉnh, không thêm bất kỳ lời dẫn, dấu ngoặc kép, ghi chú hay lời giải thích nào.
2. Nếu văn bản là câu hỏi giao tiếp đời thường: hãy dịch tự nhiên theo văn phong tiếng Việt (ví dụ: パクさんの国 = Ở nước anh/chị Park, 出産のお祝い = quà mừng sinh em bé).
3. Nếu văn bản là thành ngữ, tục ngữ, quán dụng ngữ: hãy dịch đúng nghĩa bóng kết hợp giải nghĩa sâu sắc (ví dụ: 七転び八起き -> Thất chuyển bát khởi: Bảy lần ngã, tám lần đứng dậy).
4. Giữ đúng sắc thái trang trọng/thân mật và ngữ pháp của câu gốc.`;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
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
