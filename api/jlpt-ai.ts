import { GoogleGenAI, Type } from '@google/genai';
import { requireAuth } from './_lib/auth.js';
import { formatSafeServerError } from './_lib/errorFormatter.js';
import { enforceRateLimit, guardApiOriginAndOptions } from './_lib/security.js';
import { isAdminUser } from './jlpt-exams.js';

const GEMINI_TEXT_MODEL = 'gemini-4-hydrogen';
const GEMINI_SINGLE_TTS_MODEL = 'gemini-3.8-flash-lite-tts';
const GEMINI_MULTI_TTS_MODEL = 'gemini-3.8-flash-tts';
const MEDIA_BUCKET = 'jlpt-media';

let cachedTextAi: GoogleGenAI | null = null;
let cachedTtsAi: GoogleGenAI | null = null;

function getTextAi(apiKey: string): GoogleGenAI {
  if (!cachedTextAi) {
    cachedTextAi = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: { 'User-Agent': 'aistudio-build' },
        timeout: 45000,
      },
    });
  }
  return cachedTextAi;
}

function getTtsAi(apiKey: string): GoogleGenAI {
  if (!cachedTtsAi) {
    cachedTtsAi = new GoogleGenAI({
      apiKey,
      apiVersion: 'v1beta',
      httpOptions: {
        headers: { 'User-Agent': 'aistudio-build' },
        timeout: 60000,
      },
    });
  }
  return cachedTtsAi;
}

async function handleGenerateQuestions(req: any, res: any, apiKey: string) {
  const level = String(req.body?.level || 'N3').toUpperCase();
  const mondaiCode = String(req.body?.mondaiCode || '問題1').slice(0, 30);
  const mondaiTitleVi = String(req.body?.mondaiTitleVi || '').slice(0, 120);
  const characteristicNote = String(req.body?.characteristicNote || '').slice(0, 500);
  const scoringCategory = String(req.body?.scoringCategory || 'vocab');
  const choiceCount = Number(req.body?.choiceCount) === 3 ? 3 : 4;
  const count = Math.max(1, Math.min(10, Number(req.body?.count || 3)));
  const topicHint = String(req.body?.topicHint || '').trim().slice(0, 300);

  const ai = getTextAi(apiKey);
  const prompt = `Bạn là chuyên gia biên soạn đề thi JLPT ${level} chuẩn Nhật Bản.
Hãy tạo đúng ${count} câu hỏi trắc nghiệm mới cho phần:
- ${mondaiCode}: ${mondaiTitleVi} (Nhóm điểm: ${scoringCategory})
- Đặc thù dạng bài & bẫy: ${characteristicNote}
${topicHint ? `- Chủ đề / yêu cầu thêm từ Admin: ${topicHint}` : ''}

QUY TẮC BẮT BUỘC:
1. Mỗi câu hỏi PHẢI có ĐÚNG ${choiceCount} phương án trong "options".
2. "correctIndex" là chỉ số 0-based hợp lệ từ 0 đến ${choiceCount - 1}.
3. KHÔNG dùng thẻ HTML (<ruby>, <u>, <br>). Nếu cần furigana dùng cú pháp {漢字|ふりがな}, nếu cần gạch chân dùng [[từ gạch chân]] (lưu ý: không gắn furigana cho chính từ đang hỏi cách đọc/viết Kanji).
4. Nếu là Đọc hiểu (reading), điền thêm "passageTitle" và "passageText" tiếng Nhật mạch lạc.
5. Nếu là Nghe hiểu (listening), điền đầy đủ "script" (kịch bản hội thoại tiếng Nhật kiểu 男：... / 女：... kèm câu hỏi chốt cuối).
6. Luôn điền "trapNote" (chỉ ra bẫy đặc trưng bằng tiếng Việt) và "explanation" (giải thích chi tiết bằng tiếng Việt).`;

  const response = await ai.models.generateContent({
    model: GEMINI_TEXT_MODEL,
    contents: prompt,
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          questions: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                prompt: { type: Type.STRING },
                promptSub: { type: Type.STRING },
                passageTitle: { type: Type.STRING },
                passageText: { type: Type.STRING },
                options: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                correctIndex: { type: Type.INTEGER },
                script: { type: Type.STRING },
                trapNote: { type: Type.STRING },
                explanation: { type: Type.STRING },
              },
              required: ['prompt', 'options', 'correctIndex', 'trapNote', 'explanation'],
            },
          },
        },
        required: ['questions'],
      },
    },
  });

  const parsed = JSON.parse((response.text || '{}').trim());
  const rawList = Array.isArray(parsed?.questions) ? parsed.questions : [];
  const normalized = rawList.slice(0, count).map((q: any) => {
    const opts = Array.isArray(q?.options)
      ? q.options.map((o: any) => String(o ?? '').trim()).filter(Boolean).slice(0, choiceCount)
      : [];
    while (opts.length < choiceCount) {
      opts.push(`Lựa chọn ${opts.length + 1}`);
    }
    const cIdx = Number(q?.correctIndex ?? 0);
    return {
      prompt: String(q?.prompt || '').trim(),
      promptSub: String(q?.promptSub || '').trim() || undefined,
      passageTitle: String(q?.passageTitle || '').trim() || undefined,
      passageText: String(q?.passageText || '').trim() || undefined,
      options: opts,
      correctIndex: Number.isInteger(cIdx) && cIdx >= 0 && cIdx < choiceCount ? cIdx : 0,
      script: String(q?.script || '').trim() || undefined,
      trapNote: String(q?.trapNote || '').trim() || undefined,
      explanation: String(q?.explanation || '').trim() || undefined,
    };
  });

  return res.status(200).json({ questions: normalized, model: GEMINI_TEXT_MODEL });
}

async function handleGenerateExplanation(req: any, res: any, apiKey: string) {
  const level = String(req.body?.level || 'N3').toUpperCase();
  const mondaiCode = String(req.body?.mondaiCode || '').slice(0, 30);
  const question = req.body?.question;
  if (!question || !Array.isArray(question.options)) {
    return res.status(400).json({ error: 'Thiếu nội dung câu hỏi cần giải thích.' });
  }

  const ai = getTextAi(apiKey);
  const prompt = `Bạn là giảng viên luyện thi JLPT ${level}. Hãy viết phân tích bẫy ("trapNote") và lời giải thích chi tiết ("explanation") bằng tiếng Việt cho câu hỏi ${mondaiCode} sau:
- Câu hỏi: ${question.prompt || ''}
${question.passageText ? `- Đoạn văn: ${question.passageText}` : ''}
${question.script ? `- Script nghe: ${question.script}` : ''}
- Các lựa chọn:
${question.options.map((o: string, idx: number) => `  ${idx + 1}. ${o}`).join('\n')}
- Đáp án đúng: Lựa chọn ${Number(question.correctIndex || 0) + 1}`;

  const response = await ai.models.generateContent({
    model: GEMINI_TEXT_MODEL,
    contents: prompt,
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          trapNote: { type: Type.STRING },
          explanation: { type: Type.STRING },
        },
        required: ['trapNote', 'explanation'],
      },
    },
  });

  const parsed = JSON.parse((response.text || '{}').trim());
  return res.status(200).json({
    trapNote: String(parsed?.trapNote || '').trim(),
    explanation: String(parsed?.explanation || '').trim(),
    model: GEMINI_TEXT_MODEL,
  });
}

async function handleGenerateAudio(
  req: any,
  res: any,
  apiKey: string,
  supabaseAdmin: any
) {
  const scriptRaw = String(req.body?.script || '').trim().slice(0, 4000);
  const voiceMode = String(req.body?.voiceMode || 'auto'); // 'auto' | 'single' | 'dialogue'
  const singleVoice = String(req.body?.singleVoice || 'Kore');

  if (!scriptRaw) {
    return res.status(400).json({ error: 'Vui lòng nhập Script tiếng Nhật trước khi tạo giọng đọc AI.' });
  }

  const ttsAi = getTtsAi(apiKey);
  const lines = scriptRaw
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  // Detect 2 distinct speakers (e.g. 女：... / 男：... or A：... / B：...)
  const dialogueParts: Array<{ speaker: 'SpeakerA' | 'SpeakerB'; text: string }> = [];
  let hasMale = false;
  let hasFemale = false;

  for (const line of lines) {
    if (/^(?:男|A|店員|先生|上司)[:：]/i.test(line)) {
      hasMale = true;
      dialogueParts.push({
        speaker: 'SpeakerA',
        text: line.replace(/^(?:男|A|店員|先生|上司)[:：]\s*/i, ''),
      });
    } else if (/^(?:女|B|客|学生|部下)[:：]/i.test(line)) {
      hasFemale = true;
      dialogueParts.push({
        speaker: 'SpeakerB',
        text: line.replace(/^(?:女|B|客|学生|部下)[:：]\s*/i, ''),
      });
    } else {
      dialogueParts.push({
        speaker: 'SpeakerB',
        text: line.replace(/^(?:質問|状況)[:：]\s*/i, ''),
      });
    }
  }

  const useDialogue =
    voiceMode === 'dialogue' ||
    (voiceMode === 'auto' && hasMale && hasFemale && dialogueParts.length >= 2);

  let response: any;
  if (useDialogue) {
    const parts = dialogueParts.map((p) => ({
      text: `${p.speaker}: ${p.text}`,
      speechMetadata: {
        speaker: p.speaker,
        style: 'Natural, clear Japanese JLPT listening test speaker',
      },
    }));

    response = await ttsAi.models.generateContent({
      model: GEMINI_MULTI_TTS_MODEL,
      contents: [{ role: 'user', parts }],
      config: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          multiSpeakerVoiceConfig: {
            speakerVoiceConfigs: [
              {
                speaker: 'SpeakerA',
                voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Puck' } },
              },
              {
                speaker: 'SpeakerB',
                voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } },
              },
            ],
          },
        },
      },
    });
  } else {
    const cleanText = lines
      .map((l) => l.replace(/^(?:男|女|質問|状況)[:：]\s*/i, ''))
      .join('。');
    response = await ttsAi.models.generateContent({
      model: GEMINI_SINGLE_TTS_MODEL,
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: cleanText,
              speechMetadata: {
                style: 'Clear, natural Japanese JLPT listening test voice',
              },
            },
          ],
        },
      ],
      config: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: {
              voiceName: ['Puck', 'Charon', 'Kore', 'Fenrir', 'Zephyr'].includes(singleVoice)
                ? singleVoice
                : 'Kore',
            },
          },
        },
      },
    });
  }

  const base64Audio =
    response?.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;

  if (!base64Audio) {
    throw new Error('Không nhận được dữ liệu âm thanh từ Gemini TTS.');
  }

  const wavBuffer = Buffer.from(base64Audio, 'base64');
  const objectPath = `tts/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.wav`;

  let publicUrl: string | null = null;
  try {
    let uploadRes = await supabaseAdmin.storage
      .from(MEDIA_BUCKET)
      .upload(objectPath, wavBuffer, {
        contentType: 'audio/wav',
        upsert: false,
      });

    if (
      uploadRes.error &&
      String(uploadRes.error.message || '').toLowerCase().includes('not found')
    ) {
      await supabaseAdmin.storage.createBucket(MEDIA_BUCKET, { public: true }).catch(() => {});
      uploadRes = await supabaseAdmin.storage
        .from(MEDIA_BUCKET)
        .upload(objectPath, wavBuffer, {
          contentType: 'audio/wav',
          upsert: false,
        });
    }

    if (!uploadRes.error) {
      const { data: pub } = supabaseAdmin.storage.from(MEDIA_BUCKET).getPublicUrl(objectPath);
      publicUrl = pub?.publicUrl || null;
    }
  } catch {
    // Non-fatal: fallback to base64 WAV URL below
  }

  return res.status(200).json({
    audioUrl: publicUrl || `data:audio/wav;base64,${base64Audio}`,
    storedInCloud: Boolean(publicUrl),
    model: useDialogue ? GEMINI_MULTI_TTS_MODEL : GEMINI_SINGLE_TTS_MODEL,
  });
}

export default async function handler(req: any, res: any) {
  if (guardApiOriginAndOptions(req, res, { methods: 'POST, OPTIONS' }) === 'handled') {
    return;
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Chỉ chấp nhận phương thức POST.' });
  }

  if (
    !enforceRateLimit(req, res, {
      bucket: 'jlpt-ai:admin',
      max: 25,
      windowMs: 60 * 1000,
    })
  ) {
    return;
  }

  const auth = await requireAuth(req, res);
  if (!auth) return;

  try {
    const { data: profile } = await auth.supabaseAdmin
      .from('profiles')
      .select('role')
      .eq('id', auth.user.id)
      .maybeSingle();

    if (!isAdminUser(profile?.role, auth.user.email)) {
      return res.status(403).json({
        error: 'Chỉ Quản trị viên (Admin) mới được sử dụng trợ lý AI tạo đề JLPT.',
      });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(503).json({
        error: 'Máy chủ chưa cấu hình GEMINI_API_KEY.',
        code: 'NO_API_KEY',
      });
    }

    const action = String(req.body?.action || '').trim();
    if (action === 'generate_questions') {
      return await handleGenerateQuestions(req, res, apiKey);
    }
    if (action === 'generate_explanation') {
      return await handleGenerateExplanation(req, res, apiKey);
    }
    if (action === 'generate_audio') {
      return await handleGenerateAudio(req, res, apiKey, auth.supabaseAdmin);
    }

    return res.status(400).json({ error: 'Hành động AI không hợp lệ.' });
  } catch (err: any) {
    console.error('Lỗi /api/jlpt-ai:', err);
    return res.status(500).json({
      error: formatSafeServerError(err, 'Không thể xử lý yêu cầu AI tạo đề lúc này.'),
    });
  }
}
