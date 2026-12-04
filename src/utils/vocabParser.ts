import { CardStudyMode } from '../types/deck';
import { VocabCard } from '../types/vocab';

export interface ParsedVocabExampleInput {
  jp: string;
  kana?: string;
  vi: string;
}

export interface ParsedVocabItemInput {
  word: string;
  reading: string;
  meaning: string;
  partOfSpeech?: string;
  hanViet?: string;
  note?: string;
  cardMode?: CardStudyMode;
  examples: ParsedVocabExampleInput[];
}

export function parseCardStudyMode(raw: unknown): CardStudyMode | undefined {
  if (typeof raw === 'boolean') {
    return raw ? 'both' : 'one-way';
  }
  if (typeof raw !== 'string') return undefined;
  const norm = raw.trim().toLowerCase();
  if (
    norm === 'both' ||
    norm === '2-way' ||
    norm === 'two-way' ||
    norm === '2_way' ||
    norm === 'reversible' ||
    norm === '2 chiều' ||
    norm === '2chieu'
  ) {
    return 'both';
  }
  if (
    norm === 'one-way' ||
    norm === '1-way' ||
    norm === '1_way' ||
    norm === 'single' ||
    norm === '1 chiều' ||
    norm === '1chieu'
  ) {
    return 'one-way';
  }
  return undefined;
}

export interface ParseVocabResult {
  items: ParsedVocabItemInput[];
  errors: string[];
}

export const SAMPLE_VOCAB_JSON = {
  items: [
    {
      word: '図書館',
      reading: 'としょかん',
      meaning: 'Thư viện',
      partOfSpeech: 'Danh từ',
      hanViet: 'ĐỒ THƯ QUÁN',
      note: 'Nơi đọc sách và mượn tài liệu công cộng.',
      examples: [
        {
          jp: '週末はよく{{c1::図書館}}で日本語を勉強します。',
          kana: 'しゅうまつはよくとしょかんでにほんごをべんきょうします。',
          vi: 'Cuối tuần tôi thường học tiếng Nhật ở thư viện.',
        },
        {
          jp: 'この大学の図書館はとても広くて静かです。',
          kana: 'このだいがくのとしょかんはとてもひろくてしずかです。',
          vi: 'Thư viện của trường đại học này rất rộng và yên tĩnh.',
        },
      ],
    },
    {
      word: '新幹線',
      reading: 'しんかんせん',
      meaning: 'Tàu cao tốc Shinkansen',
      partOfSpeech: 'Danh từ',
      hanViet: 'TÂN CÁN TUYẾN',
      examples: [
        {
          jp: '東京から大阪まで新幹線で二時間半かかります。',
          kana: 'とうきょうからおおさかまでしんかんせんでにじかんはんかかります。',
          vi: 'Đi từ Tokyo đến Osaka bằng tàu Shinkansen mất 2 tiếng rưỡi.',
        },
      ],
    },
    {
      word: '予約する',
      reading: 'よやくする',
      meaning: 'Đặt trước, đặt chỗ',
      partOfSpeech: 'Động từ nhóm 3',
      hanViet: 'DỰ ƯỚC',
      examples: [
        {
          jp: '旅行の前にホテルを{{c1::予約しました::đã đặt trước}}。',
          kana: 'りょこうのまえにほてるをよやくしました。',
          vi: 'Trước chuyến du lịch tôi đã đặt phòng khách sạn.',
        },
      ],
    },
    {
      word: '便利',
      reading: 'べんり',
      meaning: 'Tiện lợi, thuận tiện',
      partOfSpeech: 'Tính từ đuôi な',
      hanViet: 'TIỆN LỢI',
      examples: [
        {
          jp: '駅の近くに住むと買い物にとても便利です。',
          kana: 'えきのちかくにすむとかいものにとてもべんりです。',
          vi: 'Sống gần nhà ga thì rất tiện lợi cho việc mua sắm.',
        },
      ],
    },
  ],
};

export const AI_VOCAB_JSON_PROMPT_TEMPLATE = `Hãy tạo danh sách từ vựng tiếng Nhật theo chủ đề dưới dạng JSON thuần để nhập vào ứng dụng học từ vựng:
[NHẬP CHỦ ĐỀ HOẶC DANH SÁCH TỪ VỰNG CỦA BẠN VÀO ĐÂY]

Yêu cầu:
- Chỉ trả về JSON thuần (không giải thích thêm, không markdown dư thừa).
- Mỗi từ có đầy đủ word, reading (hiragana/katakana), meaning (tiếng Việt tự nhiên), partOfSpeech, hanViet (nếu có chữ Hán), note (tùy chọn) và ít nhất 2 câu ví dụ tự nhiên.
- Có thể dùng cú pháp {{c1::từ cần đoán}} trong câu ví dụ nếu từ bị chia thì (ví dụ {{c1::予約しました}}).

Cấu trúc JSON:
{
  "items": [
    {
      "word": "図書館",
      "reading": "としょかん",
      "meaning": "Thư viện",
      "partOfSpeech": "Danh từ",
      "hanViet": "ĐỒ THƯ QUÁN",
      "note": "Ghi chú ngắn cách dùng (tùy chọn)",
      "examples": [
        {
          "jp": "週末はよく図書館で勉強します。",
          "kana": "しゅうまつはよくとしょかんでべんきょうします。",
          "vi": "Cuối tuần tôi thường học ở thư viện."
        }
      ]
    }
  ]
}`;

export function stripAnkiClozeTags(text: string): string {
  if (!text) return '';
  return text.replace(/\{\{c\d+::([^:}]+)(?:::([^}]+))?\}\}/gi, '$1');
}

export function normalizeVocabText(text: string): string {
  return (text || '')
    .trim()
    .toLowerCase()
    .replace(/[\s\u3000・、。,.!！?？「」『』()（）\[\]]+/g, '');
}

export function normalizeSearchVi(text: string): string {
  return (text || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .trim();
}

export function parseVocabJson(raw: string): ParseVocabResult {
  const trimmed = (raw || '').trim();
  if (!trimmed) {
    return { items: [], errors: [] };
  }

  let cleaned = trimmed;
  if (cleaned.startsWith('```')) {
    cleaned = cleaned.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
  }

  let parsed: any;
  try {
    parsed = JSON.parse(cleaned);
  } catch {
    return {
      items: [],
      errors: ['Dữ liệu JSON chưa đúng định dạng (hãy kiểm tra lại dấu phẩy hoặc dấu ngoặc).'],
    };
  }

  const rawList: any[] = Array.isArray(parsed)
    ? parsed
    : Array.isArray(parsed?.items)
    ? parsed.items
    : Array.isArray(parsed?.cards)
    ? parsed.cards
    : Array.isArray(parsed?.vocab)
    ? parsed.vocab
    : Array.isArray(parsed?.words)
    ? parsed.words
    : [];

  if (rawList.length === 0) {
    return {
      items: [],
      errors: ['Không tìm thấy mảng "items" hoặc "cards" chứa danh sách từ vựng trong JSON.'],
    };
  }

  const items: ParsedVocabItemInput[] = [];
  const errors: string[] = [];

  const defaultDeckMode =
    !Array.isArray(parsed) && parsed && typeof parsed === 'object'
      ? parseCardStudyMode(parsed.cardMode ?? parsed.direction ?? parsed.reversible)
      : undefined;

  rawList.forEach((entry, idx) => {
    if (!entry || typeof entry !== 'object') {
      errors.push(`Mục #${idx + 1} không phải object hợp lệ.`);
      return;
    }

    const word = String(entry.word ?? entry.vocab ?? entry.term ?? '').trim();
    const reading = String(entry.reading ?? entry.kana ?? entry.furigana ?? '').trim();
    const meaningRaw = Array.isArray(entry.meanings)
      ? entry.meanings.map((m: any) => String(m || '').trim()).filter(Boolean).join(', ')
      : String(entry.meaning ?? entry.vi ?? '').trim();

    if (!word) {
      errors.push(`Mục #${idx + 1} bị thiếu trường "word".`);
      return;
    }
    if (!meaningRaw) {
      errors.push(`Mục "${word}" (#${idx + 1}) bị thiếu trường "meaning".`);
      return;
    }

    const rawExamples = Array.isArray(entry.examples)
      ? entry.examples
      : Array.isArray(entry.sentences)
      ? entry.sentences
      : [];

    const examples: ParsedVocabExampleInput[] = [];
    for (const ex of rawExamples) {
      if (!ex || typeof ex !== 'object') continue;
      const jp = String(ex.jp ?? ex.sentence ?? ex.ja ?? '').trim();
      const kana = String(ex.kana ?? ex.reading ?? '').trim();
      const vi = String(ex.vi ?? ex.meaning ?? ex.translation ?? '').trim();
      if (jp && vi) {
        examples.push({ jp, kana: kana || undefined, vi });
      }
    }

    const partOfSpeech = String(entry.partOfSpeech ?? entry.pos ?? entry.type ?? '').trim();
    const hanViet = String(entry.hanViet ?? entry.hanviet ?? entry.sinoVietnamese ?? '')
      .trim()
      .toUpperCase();
    const note = String(entry.note ?? entry.memo ?? '').trim();
    const cardMode =
      parseCardStudyMode(entry.cardMode ?? entry.direction ?? entry.reversible) ||
      defaultDeckMode;

    items.push({
      word,
      reading,
      meaning: meaningRaw,
      partOfSpeech: partOfSpeech || undefined,
      hanViet: hanViet || undefined,
      note: note || undefined,
      ...(cardMode ? { cardMode } : {}),
      examples,
    });
  });

  return { items, errors };
}

export function parseVocabQuickText(raw: string): ParseVocabResult {
  const lines = (raw || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && !l.startsWith('#') && !l.startsWith('//'));

  const items: ParsedVocabItemInput[] = [];
  const errors: string[] = [];

  lines.forEach((line, idx) => {
    const parts = line.includes('|')
      ? line.split('|').map((p) => p.trim())
      : line.split('\t').map((p) => p.trim());

    if (parts.length < 2) {
      errors.push(`Dòng ${idx + 1}: cần tối thiểu "Từ vựng | Nghĩa" hoặc "Từ | Cách đọc | Nghĩa".`);
      return;
    }

    let word = '';
    let reading = '';
    let meaning = '';
    let exJp = '';
    let exVi = '';

    if (parts.length === 2) {
      [word, meaning] = parts;
    } else {
      [word, reading, meaning, exJp = '', exVi = ''] = parts;
    }

    if (!word || !meaning) {
      errors.push(`Dòng ${idx + 1}: thiếu từ vựng hoặc nghĩa tiếng Việt.`);
      return;
    }

    const examples: ParsedVocabExampleInput[] = [];
    if (exJp && exVi) {
      examples.push({ jp: exJp, vi: exVi });
    }

    items.push({
      word,
      reading,
      meaning,
      examples,
    });
  });

  return { items, errors };
}

export interface SentenceClozeSegment {
  before: string;
  answer: string;
  after: string;
  hint?: string;
  hasExplicitTag: boolean;
}

/**
 * Tách câu ví dụ thành phần trước - chỗ trống - phần sau để luyện Điền chỗ trống / Cloze câu.
 * Ưu tiên cú pháp {{c1::đáp án::gợi ý}} kiểu Anki, sau đó tự tìm từ mục tiêu (hoặc gốc từ động từ/tính từ) trong câu.
 */
export function buildSentenceCloze(
  rawJp: string,
  targetWord: string,
  reading?: string
): SentenceClozeSegment | null {
  if (!rawJp) return null;

  const ankiRegex = /\{\{c\d+::([^:}]+)(?:::([^}]+))?\}\}/i;
  const match = rawJp.match(ankiRegex);
  if (match && match.index !== undefined) {
    const before = stripAnkiClozeTags(rawJp.slice(0, match.index));
    const answer = match[1].trim();
    const hint = match[2]?.trim();
    const after = stripAnkiClozeTags(rawJp.slice(match.index + match[0].length));
    return {
      before,
      answer,
      after,
      hint,
      hasExplicitTag: true,
    };
  }

  const cleanJp = stripAnkiClozeTags(rawJp);
  const candidates: string[] = [];

  const cleanWord = targetWord.trim();
  if (cleanWord) {
    candidates.push(cleanWord);
    // Strip trailing する (e.g. 予約する -> 予約)
    if (cleanWord.endsWith('する') && cleanWord.length > 2) {
      candidates.push(cleanWord.slice(0, -2));
    }
    // Verb/adj stem fallback (>= 2 chars or >= 1 kanji)
    if (cleanWord.length >= 2) {
      candidates.push(cleanWord.slice(0, -1));
    }
  }
  if (reading && reading.trim()) {
    candidates.push(reading.trim());
  }

  for (const cand of candidates) {
    if (!cand) continue;
    const pos = cleanJp.indexOf(cand);
    if (pos !== -1) {
      return {
        before: cleanJp.slice(0, pos),
        answer: cand,
        after: cleanJp.slice(pos + cand.length),
        hasExplicitTag: false,
      };
    }
  }

  return null;
}

export interface WordClozeChallenge {
  tokens: Array<{
    index: number;
    char: string;
    masked: boolean;
  }>;
  missingAnswer: string;
  choices: string[];
}

const FALLBACK_KANJI_KANA_DISTRACTORS = [
  '日',
  '本',
  '人',
  '大',
  '小',
  '学',
  '生',
  '校',
  '行',
  '来',
  '見',
  '聞',
  '食',
  '飲',
  '書',
  '読',
  '話',
  '買',
  '駅',
  '電',
  '車',
  '館',
  '館',
  'あ',
  'い',
  'う',
  'か',
  'き',
  'く',
  'し',
  'す',
  'た',
  'て',
  'と',
  'な',
  'に',
  'の',
  'は',
  'ま',
  'み',
  'る',
  'れ',
  'ん',
];

/**
 * Tạo bài tập Cloze kiểu Anki đoán 1 ký tự còn thiếu trong từ vựng.
 * Ưu tiên che ký tự Kanji ở giữa/cuối từ để rèn trí nhớ mặt chữ.
 */
export function buildWordClozeChallenge(
  card: VocabCard,
  poolCards: VocabCard[],
  seed: number = 0
): WordClozeChallenge | null {
  const chars = Array.from(card.word.trim());
  if (chars.length < 2) return null;

  const isKanji = (ch: string) => /\p{Script=Han}/u.test(ch);
  const kanjiIndices = chars
    .map((ch, idx) => (isKanji(ch) ? idx : -1))
    .filter((idx) => idx >= 0);

  let maskIndex = 0;
  if (kanjiIndices.length > 0) {
    // Rotate masked kanji index based on seed, preferring non-first when seed=0 & length>1
    const preferred = kanjiIndices.length > 1 ? kanjiIndices[(seed + 1) % kanjiIndices.length] : kanjiIndices[0];
    maskIndex = preferred;
  } else {
    maskIndex = chars.length > 2 ? (seed + 1) % chars.length : seed % chars.length;
  }

  const missingAnswer = chars[maskIndex];
  const tokens = chars.map((char, index) => ({
    index,
    char,
    masked: index === maskIndex,
  }));

  // Build 6 smart character choices (answer + 5 distractors matching script type)
  const answerIsKanji = isKanji(missingAnswer);
  const distractorSet = new Set<string>();

  for (const other of poolCards) {
    if (other.id === card.id) continue;
    for (const ch of Array.from(other.word)) {
      if (ch === missingAnswer) continue;
      if (answerIsKanji === isKanji(ch)) {
        distractorSet.add(ch);
      }
      if (distractorSet.size >= 14) break;
    }
    if (distractorSet.size >= 14) break;
  }

  for (const fb of FALLBACK_KANJI_KANA_DISTRACTORS) {
    if (fb !== missingAnswer && answerIsKanji === isKanji(fb)) {
      distractorSet.add(fb);
    }
    if (distractorSet.size >= 16) break;
  }

  const distractors = Array.from(distractorSet)
    .sort(() => Math.random() - 0.5)
    .slice(0, 5);

  const choices = [missingAnswer, ...distractors].sort(() => Math.random() - 0.5);

  return {
    tokens,
    missingAnswer,
    choices,
  };
}
