import { GoogleGenAI } from '@google/genai';
import { enforceRateLimit, guardApiOriginAndOptions } from './_lib/security.js';

const KANJI_CHAR_REGEX = /^[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]$/;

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

function cleanStrList(raw: unknown, maxItems = 8, maxLen = 60): string[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((item) => String(item || '').replace(/[<>]/g, '').trim().slice(0, maxLen))
    .filter(Boolean)
    .slice(0, maxItems);
}

export default async function handler(req: any, res: any) {
  if (guardApiOriginAndOptions(req, res) === 'handled') {
    return;
  }

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST, OPTIONS');
    return res.status(405).json({ error: 'Method not allowed.' });
  }

  if (
    !enforceRateLimit(req, res, {
      bucket: 'mnemonics:ai',
      max: 20,
      windowMs: 60 * 1000,
    })
  ) {
    return;
  }

  const body = req.body || {};
  const kanji = typeof body.kanji === 'string' ? body.kanji.trim() : '';
  const lang = body.lang === 'vi' ? 'vi' : 'en';
  if (!KANJI_CHAR_REGEX.test(kanji)) {
    return res.status(400).json({
      error: lang === 'en' ? 'Invalid Kanji character.' : 'Chữ Kanji không hợp lệ.',
    });
  }

  const ai = getGeminiClient();
  if (!ai) {
    return res.status(503).json({
      error:
        lang === 'en'
          ? 'AI mnemonic generation is currently unavailable (server API key not configured).'
          : 'Tính năng tạo mẹo nhớ AI hiện tạm thời chưa sẵn sàng trên máy chủ.',
    });
  }

  const meanings = cleanStrList(body.meanings, 6, 80);
  const on = cleanStrList(body.on, 6, 30);
  const kun = cleanStrList(body.kun, 6, 30);
  const radicals = cleanStrList(body.radicals, 8, 60);

  const systemInstruction =
    lang === 'en'
      ? 'You are a concise, memorable Japanese Kanji educator inspired by Heisig/WaniKani mnemonics. Write vivid, concrete 2-3 sentence stories in clear natural English that weave every provided radical component directly into the core meaning. Never mention Vietnamese or Han-Viet. Avoid fluff.'
      : 'Bạn là giảng viên Kanji súc tích, sáng tạo. Viết một câu chuyện mẹo nhớ 2-3 câu sinh động bằng tiếng Việt tự nhiên, kết nối trực tiếp các bộ thủ thành phần với nghĩa cốt lõi của chữ Hán. Tránh lan man.';

  const prompt =
    lang === 'en'
      ? `Create a mnemonic story for the Japanese kanji ${kanji}.
Core meanings: ${meanings.join(', ') || 'Unknown'}
On'yomi: ${on.join(', ') || 'None'}
Kun'yomi: ${kun.join(', ') || 'None'}
Component radicals: ${radicals.join(', ') || 'Analyze its visual shape'}

Return JSON with:
- "story": 2-3 vivid sentences connecting the component radicals to the meaning.
- "keyImagery": a short 3-7 word visual hook.
- "radicalLinks": short list linking each component to its role in the story.`
      : `Tạo mẹo nhớ cho chữ Kanji ${kanji}.
Nghĩa chính: ${meanings.join(', ') || 'Chưa rõ'}
Âm On: ${on.join(', ') || 'Không có'}
Âm Kun: ${kun.join(', ') || 'Không có'}
Bộ thủ thành phần: ${radicals.join(', ') || 'Phân tích theo hình dáng chữ'}

Trả về JSON gồm:
- "story": 2-3 câu mẹo nhớ sinh động gắn liền với các bộ thủ.
- "keyImagery": cụm từ hình ảnh cốt lõi ngắn gọn (3-7 từ).
- "radicalLinks": danh sách ngắn giải thích vai trò từng bộ thủ trong câu chuyện.`;

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: prompt,
      system_instruction: systemInstruction,
      store: false,
      generation_config: { thinking_level: 'low' },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            story: { type: 'string' },
            keyImagery: { type: 'string' },
            radicalLinks: {
              type: 'array',
              items: { type: 'string' },
            },
          },
          required: ['story'],
        },
      },
    });

    const rawText = interaction.output_text?.trim() || '';
    if (!rawText) {
      throw new Error('Empty AI response.');
    }

    const parsed = JSON.parse(rawText) as {
      story?: string;
      keyImagery?: string;
      radicalLinks?: string[];
    };

    const story = String(parsed.story || '').trim();
    if (!story) {
      throw new Error('Missing mnemonic story.');
    }

    return res.status(200).json({
      kanji,
      lang,
      story,
      keyImagery: parsed.keyImagery ? String(parsed.keyImagery).trim() : '',
      radicalLinks: Array.isArray(parsed.radicalLinks)
        ? parsed.radicalLinks.map((x) => String(x || '').trim()).filter(Boolean).slice(0, 6)
        : [],
    });
  } catch (err: any) {
    const status = Number(err?.status || err?.statusCode || 0);
    console.error('mnemonics-ai error:', err?.message || err);
    if (status === 429) {
      return res.status(429).json({
        error:
          lang === 'en'
            ? 'AI rate limit reached. Please wait a moment and try again.'
            : 'Đã chạm giới hạn lượt tạo AI. Vui lòng thử lại sau ít phút.',
      });
    }
    if (status === 403 || status === 401) {
      return res.status(502).json({
        error:
          lang === 'en'
            ? 'AI service authentication failed. Please check server API key configuration.'
            : 'Xác thực dịch vụ AI thất bại. Vui lòng kiểm tra cấu hình khóa máy chủ.',
      });
    }
    return res.status(502).json({
      error:
        lang === 'en'
          ? 'Could not generate a mnemonic right now. Please try again.'
          : 'Không thể tạo mẹo nhớ lúc này. Vui lòng thử lại.',
    });
  }
}
