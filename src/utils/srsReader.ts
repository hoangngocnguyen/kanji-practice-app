import { FolderKanjiItem, SrsState } from '../types/deck';
import { VocabCard } from '../types/vocab';
import { getKanjiInfo } from '../data/kanjiDictionary';
import { getPrimaryHiragana } from './kanji';
import { isHanKanjiChar, suggestWordHanViet } from './vocabKanjiUtils';

export type ReaderKnowledgeStatus = 'mastered' | 'learning' | 'unseen';
export type ReaderFuriganaMode = 'smart' | 'all' | 'none';

export interface ReaderToken {
  id: string;
  surface: string;
  isKanjiWord: boolean;
  kanjiChars: string[];
  reading: string;
  meaning: string;
  hanViet: string;
  partOfSpeech?: string;
  status: ReaderKnowledgeStatus;
  matchedVocabCardId?: string;
  matchedKanjiItemId?: string;
  srsIntervalDays?: number;
}

export interface ReaderSentence {
  id: string;
  rawText: string;
  tokens: ReaderToken[];
}

export interface ReaderStats {
  totalTokens: number;
  masteredCount: number;
  learningCount: number;
  unseenCount: number;
  knownCoveragePct: number;
  uniqueUnseenWords: Array<{
    surface: string;
    reading: string;
    meaning: string;
    hanViet: string;
  }>;
}

export interface ReaderSamplePassage {
  id: string;
  level: 'N5' | 'N4' | 'N3';
  title: string;
  topic: string;
  text: string;
  translationVi: string;
}

export const READER_SAMPLE_PASSAGES: ReaderSamplePassage[] = [
  {
    id: 'n5-library',
    level: 'N5',
    title: 'Cuối tuần ở thư viện đại học',
    topic: 'Đời sống · N5',
    text: '私は毎日日本語を勉強しています。週末はよく大学の図書館へ行きます。図書館はとても広くて静かですから、漢字の練習に便利です。友達と一緒に新しい言葉も覚えます。',
    translationVi:
      'Tôi học tiếng Nhật mỗi ngày. Cuối tuần tôi thường đến thư viện trường đại học. Vì thư viện rất rộng và yên tĩnh nên rất tiện cho việc luyện viết chữ Hán. Tôi cũng nhớ thêm nhiều từ vựng mới cùng bạn bè.',
  },
  {
    id: 'n4-kyoto-trip',
    level: 'N4',
    title: 'Chuyến đi Kyoto bằng tàu Shinkansen',
    topic: 'Du lịch · N4',
    text: '来月、家族と新幹線で京都へ旅行します。出発の前に、駅の近くにあるホテルを予約しました。京都では有名な神社や古いお寺を見学して、日本の伝統的な料理を食べる予定です。',
    translationVi:
      'Tháng sau tôi sẽ đi du lịch Kyoto cùng gia đình bằng tàu Shinkansen. Trước khi khởi hành, tôi đã đặt trước khách sạn gần nhà ga. Ở Kyoto tôi dự định tham quan đền thần nổi tiếng, chùa cổ và thưởng thức món ăn truyền thống Nhật Bản.',
  },
  {
    id: 'n3-work-habits',
    level: 'N3',
    title: 'Thói quen học tập & làm việc hiệu quả',
    topic: 'Kỹ năng · N3',
    text: '仕事を効率よく進めるためには、毎日の計画と復習が大切です。特に外国語を習得する場合、短い時間でも継続して読む習慣を作ると、自然に語彙力と読解力が高まります。',
    translationVi:
      'Để thúc đẩy công việc hiệu quả, việc lập kế hoạch và ôn tập hằng ngày rất quan trọng. Đặc biệt khi tiếp thu ngoại ngữ, nếu tạo thói quen đọc liên tục dù chỉ trong thời gian ngắn, vốn từ vựng và năng lực đọc hiểu sẽ tăng lên một cách tự nhiên.',
  },
];

interface BuiltInGlossaryEntry {
  word: string;
  reading: string;
  meaning: string;
  partOfSpeech?: string;
}

const BUILTIN_READER_GLOSSARY: BuiltInGlossaryEntry[] = [
  { word: '日本語', reading: 'にほんご', meaning: 'Tiếng Nhật', partOfSpeech: 'Danh từ' },
  { word: '図書館', reading: 'としょかん', meaning: 'Thư viện', partOfSpeech: 'Danh từ' },
  { word: '新幹線', reading: 'しんかんせん', meaning: 'Tàu cao tốc Shinkansen', partOfSpeech: 'Danh từ' },
  { word: '毎日', reading: 'まいにち', meaning: 'Mỗi ngày, hằng ngày', partOfSpeech: 'Danh từ / Phó từ' },
  { word: '週末', reading: 'しゅうまつ', meaning: 'Cuối tuần', partOfSpeech: 'Danh từ' },
  { word: '勉強', reading: 'べんきょう', meaning: 'Học tập', partOfSpeech: 'Danh từ / Suru' },
  { word: '大学', reading: 'だいがく', meaning: 'Trường đại học', partOfSpeech: 'Danh từ' },
  { word: '漢字', reading: 'かんじ', meaning: 'Chữ Hán (Kanji)', partOfSpeech: 'Danh từ' },
  { word: '練習', reading: 'れんしゅう', meaning: 'Luyện tập', partOfSpeech: 'Danh từ / Suru' },
  { word: '便利', reading: 'べんり', meaning: 'Tiện lợi, thuận tiện', partOfSpeech: 'Tính từ な' },
  { word: '友達', reading: 'ともだち', meaning: 'Bạn bè', partOfSpeech: 'Danh từ' },
  { word: '一緒', reading: 'いっしょ', meaning: 'Cùng nhau', partOfSpeech: 'Danh từ' },
  { word: '新しい', reading: 'あたらしい', meaning: 'Mới', partOfSpeech: 'Tính từ い' },
  { word: '言葉', reading: 'ことば', meaning: 'Từ ngữ, ngôn từ', partOfSpeech: 'Danh từ' },
  { word: '覚え', reading: 'おぼえ', meaning: 'Ghi nhớ', partOfSpeech: 'Động từ' },
  { word: '来月', reading: 'らいげつ', meaning: 'Tháng sau', partOfSpeech: 'Danh từ' },
  { word: '家族', reading: 'かぞく', meaning: 'Gia đình', partOfSpeech: 'Danh từ' },
  { word: '京都', reading: 'きょうと', meaning: 'Kyoto', partOfSpeech: 'Danh từ riêng' },
  { word: '旅行', reading: 'りょこう', meaning: 'Du lịch', partOfSpeech: 'Danh từ / Suru' },
  { word: '出発', reading: 'しゅっぱつ', meaning: 'Khởi hành, xuất phát', partOfSpeech: 'Danh từ / Suru' },
  { word: '近く', reading: 'ちかく', meaning: 'Gần, lân cận', partOfSpeech: 'Danh từ' },
  { word: '予約', reading: 'よやく', meaning: 'Đặt trước, đặt chỗ', partOfSpeech: 'Danh từ / Suru' },
  { word: '有名', reading: 'ゆうめい', meaning: 'Nổi tiếng', partOfSpeech: 'Tính từ な' },
  { word: '神社', reading: 'じんじゃ', meaning: 'Đền Thần đạo', partOfSpeech: 'Danh từ' },
  { word: '古い', reading: 'ふるい', meaning: 'Cũ, cổ', partOfSpeech: 'Tính từ い' },
  { word: '見学', reading: 'けんがく', meaning: 'Tham quan, kiến tập', partOfSpeech: 'Danh từ / Suru' },
  { word: '日本', reading: 'にほん', meaning: 'Nhật Bản', partOfSpeech: 'Danh từ riêng' },
  { word: '伝統的', reading: 'でんとうてき', meaning: 'Mang tính truyền thống', partOfSpeech: 'Tính từ な' },
  { word: '料理', reading: 'りょうり', meaning: 'Món ăn, nấu ăn', partOfSpeech: 'Danh từ / Suru' },
  { word: '食べ', reading: 'たべ', meaning: 'Ăn', partOfSpeech: 'Động từ' },
  { word: '予定', reading: 'よてい', meaning: 'Dự định, kế hoạch', partOfSpeech: 'Danh từ' },
  { word: '仕事', reading: 'しごと', meaning: 'Công việc', partOfSpeech: 'Danh từ' },
  { word: '効率', reading: 'こうりつ', meaning: 'Hiệu suất, hiệu quả', partOfSpeech: 'Danh từ' },
  { word: '進め', reading: 'すすめ', meaning: 'Thúc đẩy, tiến hành', partOfSpeech: 'Động từ' },
  { word: '計画', reading: 'けいかく', meaning: 'Kế hoạch', partOfSpeech: 'Danh từ / Suru' },
  { word: '復習', reading: 'ふくしゅう', meaning: 'Ôn tập', partOfSpeech: 'Danh từ / Suru' },
  { word: '大切', reading: 'たいせつ', meaning: 'Quan trọng, quý giá', partOfSpeech: 'Tính từ な' },
  { word: '特に', reading: 'とくに', meaning: 'Đặc biệt là', partOfSpeech: 'Phó từ' },
  { word: '外国語', reading: 'がいこくご', meaning: 'Ngoại ngữ', partOfSpeech: 'Danh từ' },
  { word: '習得', reading: 'しゅうとく', meaning: 'Tiếp thu, thành thạo', partOfSpeech: 'Danh từ / Suru' },
  { word: '場合', reading: 'ばあい', meaning: 'Trường hợp', partOfSpeech: 'Danh từ' },
  { word: '短い', reading: 'みじかい', meaning: 'Ngắn', partOfSpeech: 'Tính từ い' },
  { word: '時間', reading: 'じかん', meaning: 'Thời gian, tiếng đồng hồ', partOfSpeech: 'Danh từ' },
  { word: '継続', reading: 'けいぞく', meaning: 'Liên tục, duy trì', partOfSpeech: 'Danh từ / Suru' },
  { word: '読む', reading: 'よむ', meaning: 'Đọc', partOfSpeech: 'Động từ' },
  { word: '習慣', reading: 'しゅうかん', meaning: 'Thói quen', partOfSpeech: 'Danh từ' },
  { word: '自然', reading: 'しぜん', meaning: 'Tự nhiên', partOfSpeech: 'Danh từ / Tính từ な' },
  { word: '語彙力', reading: 'ごいりょく', meaning: 'Vốn từ vựng', partOfSpeech: 'Danh từ' },
  { word: '読解力', reading: 'どっかいりょく', meaning: 'Năng lực đọc hiểu', partOfSpeech: 'Danh từ' },
  { word: '高まり', reading: 'たかまり', meaning: 'Tăng cao, nâng lên', partOfSpeech: 'Động từ' },
  { word: '静か', reading: 'しずか', meaning: 'Yên tĩnh', partOfSpeech: 'Tính từ な' },
  { word: '広い', reading: 'ひろい', meaning: 'Rộng rãi', partOfSpeech: 'Tính từ い' },
  { word: '広くて', reading: 'ひろくて', meaning: 'Rộng và...', partOfSpeech: 'Tính từ い' },
  { word: 'お寺', reading: 'おてら', meaning: 'Ngôi chùa', partOfSpeech: 'Danh từ' },
  { word: '東京', reading: 'とうきょう', meaning: 'Tokyo', partOfSpeech: 'Danh từ riêng' },
  { word: '大阪', reading: 'おおさか', meaning: 'Osaka', partOfSpeech: 'Danh từ riêng' },
  { word: '先生', reading: 'せんせい', meaning: 'Giáo viên, thầy/cô', partOfSpeech: 'Danh từ' },
  { word: '学生', reading: 'がくせい', meaning: 'Học sinh, sinh viên', partOfSpeech: 'Danh từ' },
  { word: '学校', reading: 'がっこう', meaning: 'Trường học', partOfSpeech: 'Danh từ' },
  { word: '会社', reading: 'かいしゃ', meaning: 'Công ty', partOfSpeech: 'Danh từ' },
  { word: '電車', reading: 'でんしゃ', meaning: 'Tàu điện', partOfSpeech: 'Danh từ' },
  { word: '空港', reading: 'くうこう', meaning: 'Sân bay', partOfSpeech: 'Danh từ' },
  { word: '病院', reading: 'びょういん', meaning: 'Bệnh viện', partOfSpeech: 'Danh từ' },
  { word: '電話', reading: 'でんわ', meaning: 'Điện thoại', partOfSpeech: 'Danh từ' },
  { word: '天気', reading: 'てんき', meaning: 'Thời tiết', partOfSpeech: 'Danh từ' },
  { word: '今日', reading: 'きょう', meaning: 'Hôm nay', partOfSpeech: 'Danh từ' },
  { word: '明日', reading: 'あした', meaning: 'Ngày mai', partOfSpeech: 'Danh từ' },
  { word: '昨日', reading: 'きのう', meaning: 'Hôm qua', partOfSpeech: 'Danh từ' },
  { word: '今年', reading: 'ことし', meaning: 'Năm nay', partOfSpeech: 'Danh từ' },
  { word: '私', reading: 'わたし', meaning: 'Tôi', partOfSpeech: 'Đại từ' },
];

function getSrsIntervalDays(srs?: SrsState | null): number {
  if (!srs) return 0;
  return Math.round((Number(srs.intervalMinutes || 0) / 1440) * 10) / 10;
}

export function isSrsStateMastered(srs?: SrsState | null): boolean {
  if (!srs) return false;
  return Number(srs.intervalMinutes || 0) >= 7 * 1440 || Number(srs.repetitions || 0) >= 3;
}

interface DictionaryMatch {
  word: string;
  reading: string;
  meaning: string;
  hanViet: string;
  partOfSpeech?: string;
  status: ReaderKnowledgeStatus;
  matchedVocabCardId?: string;
  srsIntervalDays?: number;
}

export function splitJapaneseSentences(text: string): string[] {
  const trimmed = (text || '').trim();
  if (!trimmed) return [];
  const rawLines = trimmed
    .split(/\n+/)
    .map((l) => l.trim())
    .filter(Boolean);

  const sentences: string[] = [];
  for (const line of rawLines) {
    const parts = line
      .split(/(?<=[。！？!?])/u)
      .map((p) => p.trim())
      .filter(Boolean);
    if (parts.length > 0) {
      sentences.push(...parts);
    } else {
      sentences.push(line);
    }
  }
  return sentences;
}

export function tokenizeJapaneseForSrsReader(
  text: string,
  sources: {
    kanjiItems: FolderKanjiItem[];
    vocabCards: VocabCard[];
  }
): ReaderSentence[] {
  const sentences = splitJapaneseSentences(text);
  if (sentences.length === 0) return [];

  // 1. Build Kanji SRS lookup (pick highest mastery if Kanji appears in multiple folders)
  const kanjiSrsMap = new Map<string, FolderKanjiItem>();
  for (const item of sources.kanjiItems) {
    const existing = kanjiSrsMap.get(item.kanji);
    if (!existing) {
      kanjiSrsMap.set(item.kanji, item);
      continue;
    }
    const existingMastered = isSrsStateMastered(existing.srsState);
    const nextMastered = isSrsStateMastered(item.srsState);
    if (
      (!existingMastered && nextMastered) ||
      Number(item.srsState?.intervalMinutes || 0) >
        Number(existing.srsState?.intervalMinutes || 0)
    ) {
      kanjiSrsMap.set(item.kanji, item);
    }
  }

  // 2. Build Longest-Match Glossary Map (User Vocab -> User Kanji Compound Words -> Builtin Glossary)
  const dictionaryMap = new Map<string, DictionaryMatch>();

  for (const entry of BUILTIN_READER_GLOSSARY) {
    dictionaryMap.set(entry.word, {
      word: entry.word,
      reading: entry.reading,
      meaning: entry.meaning,
      hanViet: suggestWordHanViet(entry.word) || '',
      partOfSpeech: entry.partOfSpeech,
      status: 'unseen',
    });
  }

  for (const item of sources.kanjiItems) {
    const itemStatus: ReaderKnowledgeStatus = isSrsStateMastered(item.srsState)
      ? 'mastered'
      : 'learning';
    for (const cw of item.compoundWords || []) {
      const w = (cw.word || '').trim();
      if (!w || !Array.from(w).some(isHanKanjiChar)) continue;
      const existing = dictionaryMap.get(w);
      if (!existing || existing.status === 'unseen') {
        dictionaryMap.set(w, {
          word: w,
          reading: cw.reading || '',
          meaning: cw.meaning || existing?.meaning || '',
          hanViet: cw.hanViet || suggestWordHanViet(w) || '',
          partOfSpeech: existing?.partOfSpeech,
          status: itemStatus,
          srsIntervalDays: getSrsIntervalDays(item.srsState),
        });
      }
    }
  }

  for (const card of sources.vocabCards) {
    const w = (card.word || '').trim();
    if (!w || !Array.from(w).some(isHanKanjiChar)) continue;
    const status: ReaderKnowledgeStatus = isSrsStateMastered(card.srsState)
      ? 'mastered'
      : 'learning';
    const existing = dictionaryMap.get(w);
    // Prefer mastered status if duplicate vocab cards exist
    if (
      !existing ||
      !existing.matchedVocabCardId ||
      (existing.status !== 'mastered' && status === 'mastered')
    ) {
      dictionaryMap.set(w, {
        word: w,
        reading: card.reading || existing?.reading || '',
        meaning: card.meaning || existing?.meaning || '',
        hanViet: card.hanViet || suggestWordHanViet(w) || existing?.hanViet || '',
        partOfSpeech: card.partOfSpeech || existing?.partOfSpeech,
        status,
        matchedVocabCardId: card.id,
        srsIntervalDays: getSrsIntervalDays(card.srsState),
      });
    }
  }

  // Upgrade builtin glossary status if ALL constituent Kanji chars are mastered in Kanji SRS
  for (const [word, entry] of dictionaryMap.entries()) {
    if (entry.matchedVocabCardId) continue;
    const hanChars = Array.from(word).filter(isHanKanjiChar);
    if (hanChars.length === 0) continue;
    const matchedItems = hanChars.map((ch) => kanjiSrsMap.get(ch));
    if (matchedItems.every(Boolean)) {
      const allMastered = matchedItems.every((it) => isSrsStateMastered(it?.srsState));
      entry.status = allMastered ? 'mastered' : 'learning';
    }
  }

  // Index dictionary keys by first character for O(1) prefix probing
  const byFirstChar = new Map<string, string[]>();
  for (const word of dictionaryMap.keys()) {
    const chars = Array.from(word);
    if (chars.length === 0) continue;
    const first = chars[0];
    const list = byFirstChar.get(first) || [];
    list.push(word);
    byFirstChar.set(first, list);
  }
  for (const list of byFirstChar.values()) {
    list.sort((a, b) => Array.from(b).length - Array.from(a).length);
  }

  // 3. Tokenize each sentence cleanly
  return sentences.map((sentenceText, sIdx) => {
    const chars = Array.from(sentenceText);
    const tokens: ReaderToken[] = [];
    let i = 0;
    let plainBuffer = '';
    let tokenCounter = 0;

    const flushPlain = () => {
      if (!plainBuffer) return;
      tokens.push({
        id: `s${sIdx}-t${tokenCounter++}`,
        surface: plainBuffer,
        isKanjiWord: false,
        kanjiChars: [],
        reading: '',
        meaning: '',
        hanViet: '',
        status: 'mastered',
      });
      plainBuffer = '';
    };

    while (i < chars.length) {
      const ch = chars[i];
      const candidates = byFirstChar.get(ch);
      let matchedWord: string | null = null;

      if (candidates) {
        for (const cand of candidates) {
          const candLen = Array.from(cand).length;
          if (i + candLen <= chars.length) {
            const slice = chars.slice(i, i + candLen).join('');
            if (slice === cand) {
              matchedWord = cand;
              break;
            }
          }
        }
      }

      if (matchedWord) {
        flushPlain();
        const entry = dictionaryMap.get(matchedWord)!;
        const hanChars = Array.from(matchedWord).filter(isHanKanjiChar);
        tokens.push({
          id: `s${sIdx}-t${tokenCounter++}`,
          surface: matchedWord,
          isKanjiWord: true,
          kanjiChars: hanChars,
          reading: entry.reading,
          meaning: entry.meaning,
          hanViet: entry.hanViet,
          partOfSpeech: entry.partOfSpeech,
          status: entry.status,
          matchedVocabCardId: entry.matchedVocabCardId,
          srsIntervalDays: entry.srsIntervalDays,
        });
        i += Array.from(matchedWord).length;
        continue;
      }

      if (isHanKanjiChar(ch)) {
        flushPlain();
        const detail = getKanjiInfo(ch);
        const kanjiItem = kanjiSrsMap.get(ch);
        const status: ReaderKnowledgeStatus = !kanjiItem
          ? 'unseen'
          : isSrsStateMastered(kanjiItem.srsState)
          ? 'mastered'
          : 'learning';

        tokens.push({
          id: `s${sIdx}-t${tokenCounter++}`,
          surface: ch,
          isKanjiWord: true,
          kanjiChars: [ch],
          reading: getPrimaryHiragana(detail) || '',
          meaning: detail?.meanings?.[0] || detail?.hanViet || '',
          hanViet: detail?.hanViet || suggestWordHanViet(ch) || '',
          status,
          matchedKanjiItemId: kanjiItem?.id,
          srsIntervalDays: getSrsIntervalDays(kanjiItem?.srsState),
        });
        i += 1;
        continue;
      }

      plainBuffer += ch;
      i += 1;
    }

    flushPlain();

    return {
      id: `sentence-${sIdx}`,
      rawText: sentenceText,
      tokens,
    };
  });
}

export function computeSrsReaderStats(sentences: ReaderSentence[]): ReaderStats {
  let totalTokens = 0;
  let masteredCount = 0;
  let learningCount = 0;
  let unseenCount = 0;
  const unseenMap = new Map<
    string,
    { surface: string; reading: string; meaning: string; hanViet: string }
  >();

  for (const s of sentences) {
    for (const tok of s.tokens) {
      if (!tok.isKanjiWord) continue;
      totalTokens += 1;
      if (tok.status === 'mastered') masteredCount += 1;
      else if (tok.status === 'learning') learningCount += 1;
      else {
        unseenCount += 1;
        if (!unseenMap.has(tok.surface)) {
          unseenMap.set(tok.surface, {
            surface: tok.surface,
            reading: tok.reading,
            meaning: tok.meaning,
            hanViet: tok.hanViet,
          });
        }
      }
    }
  }

  const knownCoveragePct =
    totalTokens > 0
      ? Math.round(((masteredCount + learningCount) / totalTokens) * 100)
      : 0;

  return {
    totalTokens,
    masteredCount,
    learningCount,
    unseenCount,
    knownCoveragePct,
    uniqueUnseenWords: Array.from(unseenMap.values()),
  };
}
