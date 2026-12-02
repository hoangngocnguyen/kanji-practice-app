import { KanjiDetail } from '../types/kanji';
import { KANJI_DICTIONARY, SINO_VIETNAMESE_MAP } from '../data/kanjiDictionary';
import { stripAnkiClozeTags } from './vocabParser';

export const isHanKanjiChar = (ch: string): boolean => /\p{Script=Han}/u.test(ch);

export interface ConstituentKanjiInfo {
  char: string;
  hanViet: string;
}

/**
 * Trích xuất danh sách chữ Kanji duy nhất theo đúng thứ tự xuất hiện trong văn bản.
 * Tự động loại bỏ thẻ Anki Cloze ({{c1::...}}) trước khi phân tích.
 */
export function extractUniqueHanChars(text: string): string[] {
  if (!text) return [];
  const cleaned = stripAnkiClozeTags(text);
  const seen = new Set<string>();
  const result: string[] = [];

  for (const ch of Array.from(cleaned)) {
    if (isHanKanjiChar(ch) && !seen.has(ch)) {
      seen.add(ch);
      result.push(ch);
    }
  }
  return result;
}

/**
 * Tra âm Hán-Việt chuẩn của một chữ Kanji từ cache đã làm giàu hoặc từ điển cục bộ.
 * Không trả về chuỗi mặc định chung chung như "HÁN VIỆT".
 */
export function getKanjiHanVietLabel(
  char: string,
  enrichedDetails?: Record<string, KanjiDetail>
): string {
  if (!char || !isHanKanjiChar(char)) return '';
  const raw =
    enrichedDetails?.[char]?.hanViet ||
    KANJI_DICTIONARY[char]?.hanViet ||
    SINO_VIETNAMESE_MAP[char] ||
    '';
  const trimmed = raw.trim();
  if (!trimmed || trimmed.toUpperCase() === 'HÁN VIỆT') return '';
  return trimmed;
}

/**
 * Xây dựng danh sách phân tích từng chữ Kanji duy nhất kèm âm Hán-Việt.
 */
export function buildConstituentKanjiList(
  text: string,
  enrichedDetails?: Record<string, KanjiDetail>
): ConstituentKanjiInfo[] {
  return extractUniqueHanChars(text).map((char) => ({
    char,
    hanViet: getKanjiHanVietLabel(char, enrichedDetails),
  }));
}

/**
 * Gợi ý ghép âm Hán-Việt cho một từ vựng (VD: 図書館 -> ĐỒ THƯ QUÁN).
 */
export function suggestWordHanViet(
  word: string,
  enrichedDetails?: Record<string, KanjiDetail>
): string {
  if (!word) return '';
  const readings: string[] = [];
  for (const ch of Array.from(word)) {
    if (!isHanKanjiChar(ch)) continue;
    const label = getKanjiHanVietLabel(ch, enrichedDetails);
    if (!label) continue;
    const primary = label.split('/')[0].trim();
    if (primary) readings.push(primary.toUpperCase());
  }
  return readings.join(' ');
}
