import {
  KanjiSearchDocument,
  loadUnifiedKanjiSearchIndex,
  normalizeVietnameseText,
  searchKanjiReverse,
} from './kanjiReverseSearchService';
import {
  StaticSentencePair,
  loadKanjiSentencesStatic,
} from './kanjiLevelService';
import {
  hiraganaToKatakana,
  kanaToRomaji,
  katakanaToHiragana,
  romajiToKana,
} from '../utils/romajiConverter';
import {
  DeconjugationCandidate,
  deconjugateJapaneseQuery,
} from '../utils/japaneseConjugation';
import { isWikipediaJunkSense } from '../utils/dictViShard';
import {
  ensureDictViShardsForWords,
  getOverlayViTranslationSync,
  setRuntimeViTranslation,
} from './dictViOverlayService';

export interface DictionarySenseGroup {
  glosses: string[];
  partsOfSpeech: string[];
  info?: string;
}

export interface DictionaryExampleItem {
  jp: string;
  kana?: string;
  vi?: string;
}

export interface MatchedConjugationInfo {
  query: string;
  formId: string;
  labelVi: string;
  labelEn: string;
}

export interface DictionaryWordEntry {
  id: string;
  word: string;
  reading: string;
  romaji: string;
  hanViet: string;
  jlpt: string;
  isCommon: boolean;
  source: 'local' | 'jisho' | 'hybrid';
  meaningsVi: string[];
  meaningsEn?: string[];
  sensesVi?: string[];
  viSource?: string;
  sensesEn: DictionarySenseGroup[];
  partsOfSpeech: string[];
  examples: DictionaryExampleItem[];
  otherForms?: Array<{ word: string; reading: string }>;
  kanjiChars: string[];
  matchScore: number;
  matchedConjugation?: MatchedConjugationInfo;
}

export interface IndexedLocalWord {
  entry: DictionaryWordEntry;
  readingHira: string;
  hvNorm: string;
  romajiCompact: string;
  viNormList: string[];
  enLowerList: string[];
  isFallbackKanjiEntry: boolean;
}

export interface LocalDictionaryCorpus {
  words: DictionaryWordEntry[];
  indexedWords: IndexedLocalWord[];
  wordByKey: Map<string, DictionaryWordEntry>;
  kanjiDocs: KanjiSearchDocument[];
  kanjiDocMap: Map<string, KanjiSearchDocument>;
  sentencesByKanji: Record<string, StaticSentencePair[]>;
}

export type QueryKind = 'kanji_single' | 'japanese' | 'romaji' | 'vi_meaning' | 'empty';

interface StaticCompoundRaw {
  w?: string;
  r?: string;
  hv?: string;
  m?: string;
}

export interface DictionaryProxyItem {
  slug: string;
  word: string;
  reading: string;
  isCommon: boolean;
  jlpt: string;
  senses: DictionarySenseGroup[];
  otherForms: Array<{ word: string; reading: string }>;
  shortVi?: string;
  sensesVi?: string[];
  viSource?: string;
}

const KANJI_CHAR_REGEX = /[\u4e00-\u9faf\u3400-\u4dbf]/;
const JAPANESE_REGEX = /[\u3040-\u30ff\u4e00-\u9faf\u3400-\u4dbf]/;
const KANA_ONLY_REGEX = /^[\u3040-\u30ffー・\s]+$/;

const POS_VI_MAP: Record<string, string> = {
  Noun: 'Danh từ',
  'Suru verb': 'Động từ する',
  'Godan verb': 'Động từ nhóm I',
  'Ichidan verb': 'Động từ nhóm II',
  'Intransitive verb': 'Tự động từ',
  'Transitive verb': 'Tha động từ',
  'I-adjective (keiyoushi)': 'Tính từ -i',
  'Na-adjective (keiyodoshi)': 'Tính từ -na',
  'No-adjective': 'Tính từ の',
  Adverb: 'Phó từ',
  Expression: 'Cụm từ / Biểu hiện',
  Pronoun: 'Đại từ',
  Conjunction: 'Liên từ',
  Particle: 'Trợ từ',
  Counter: 'Lượng từ',
  Prefix: 'Tiền tố',
  Suffix: 'Hậu tố',
  'Interjection (kandoushi)': 'Thán từ',
};

let corpusPromise: Promise<LocalDictionaryCorpus> | null = null;
let cachedCorpus: LocalDictionaryCorpus | null = null;

const ONLINE_CACHE_TTL_MS = 1000 * 60 * 30;
const onlineWordCache = new Map<string, { expiresAt: number; items: DictionaryProxyItem[] }>();

export function extractKanjiChars(text: string): string[] {
  const seen = new Set<string>();
  const chars: string[] = [];
  for (const ch of text || '') {
    if (KANJI_CHAR_REGEX.test(ch) && !seen.has(ch)) {
      seen.add(ch);
      chars.push(ch);
    }
  }
  return chars;
}

export function detectQueryKind(raw: string): QueryKind {
  const trimmed = raw.trim();
  if (!trimmed) return 'empty';
  const chars = Array.from(trimmed);
  if (chars.length === 1 && KANJI_CHAR_REGEX.test(chars[0])) {
    return 'kanji_single';
  }
  if (JAPANESE_REGEX.test(trimmed)) {
    return 'japanese';
  }
  const hasViDiacritics = /[ăâđêôơưàáạảãèéẹẻẽìíịỉĩòóọỏõùúụủũỳýỵỷỹ]/i.test(trimmed);
  if (hasViDiacritics) {
    return 'vi_meaning';
  }
  // Short plain ASCII string without spaces or with only Japanese romaji syllables likely Romaji
  const ascii = trimmed.toLowerCase();
  if (/^[a-z\-'\s]+$/.test(ascii) && !ascii.includes(' ')) {
    const converted = romajiToKana(ascii, 'hiragana');
    if (KANA_ONLY_REGEX.test(converted) && converted.length > 0 && !/[a-z]/.test(converted)) {
      return 'romaji';
    }
  }
  return 'vi_meaning';
}

export function translatePosToVi(pos: string): string {
  const clean = String(pos || '').trim();
  if (!clean) return '';
  if (POS_VI_MAP[clean]) return POS_VI_MAP[clean];
  if (clean.startsWith('Godan verb')) return 'Động từ nhóm I';
  if (clean.startsWith('Ichidan verb')) return 'Động từ nhóm II';
  if (clean.startsWith('Suru verb')) return 'Động từ する';
  if (clean.startsWith('Noun')) return 'Danh từ';
  if (clean.startsWith('Adverb')) return 'Phó từ';
  if (clean.startsWith('Na-adjective')) return 'Tính từ -na';
  if (clean.startsWith('I-adjective')) return 'Tính từ -i';
  return clean;
}

export type WordJlptLevelFilter = 'all' | 'N5' | 'N4' | 'N3' | 'N2' | 'N1';
export type WordPosCategory = 'all' | 'noun' | 'verb' | 'adj' | 'other';

export function normalizeWordJlpt(jlpt?: string): Exclude<WordJlptLevelFilter, 'all'> | '' {
  if (!jlpt) return '';
  const match = String(jlpt).trim().toUpperCase().match(/N[1-5]/);
  return match ? (match[0] as Exclude<WordJlptLevelFilter, 'all'>) : '';
}

function classifySinglePosTag(rawTag: string): Exclude<WordPosCategory, 'all'> | null {
  const lower = String(rawTag || '').trim().toLowerCase();
  if (!lower) return null;

  // Check verbs first so "Suru verb" / "Động từ する" classify as verb rather than noun
  if (
    lower.includes('verb') ||
    lower.includes('động từ') ||
    lower.includes('godan') ||
    lower.includes('ichidan') ||
    lower.includes('kuru') ||
    lower.includes('suru')
  ) {
    return 'verb';
  }

  if (
    lower.includes('adjective') ||
    lower.includes('adjectival') ||
    lower.includes('keiyoushi') ||
    lower.includes('keiyodoshi') ||
    lower.includes('rentaishi') ||
    lower.includes('tính từ')
  ) {
    return 'adj';
  }

  if (
    lower.includes('noun') ||
    lower.includes('pronoun') ||
    lower.includes('danh từ') ||
    lower.includes('đại từ')
  ) {
    return 'noun';
  }

  return 'other';
}

export function getWordPosCategories(
  entry: DictionaryWordEntry
): Set<Exclude<WordPosCategory, 'all'>> {
  const categories = new Set<Exclude<WordPosCategory, 'all'>>();

  for (const sense of entry.sensesEn || []) {
    for (const rawPos of sense.partsOfSpeech || []) {
      const cat = classifySinglePosTag(rawPos);
      if (cat) categories.add(cat);
    }
  }

  for (const pos of entry.partsOfSpeech || []) {
    const cat = classifySinglePosTag(pos);
    if (cat) categories.add(cat);
  }

  return categories;
}

export function matchesWordPosCategory(
  entry: DictionaryWordEntry,
  category: WordPosCategory
): boolean {
  if (category === 'all') return true;
  const cats = getWordPosCategories(entry);
  return cats.has(category);
}

export function translatePosListToVi(posList: string[], limit = 2): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const p of posList) {
    const label = translatePosToVi(p);
    if (!label || seen.has(label)) continue;
    seen.add(label);
    result.push(label);
    if (result.length >= limit) break;
  }
  return result;
}

export function composeHanVietForWord(
  word: string,
  kanjiDocMap: Map<string, KanjiSearchDocument>
): string {
  const kanjiChars = extractKanjiChars(word);
  if (kanjiChars.length === 0) return '';
  const parts: string[] = [];
  for (const ch of kanjiChars) {
    const doc = kanjiDocMap.get(ch);
    const hv = doc?.hanViet?.split(/[,;/]/)[0]?.trim();
    if (hv) parts.push(hv.toUpperCase());
  }
  return parts.join(' ');
}

function getExamplesForWord(
  word: string,
  sentencesByKanji: Record<string, StaticSentencePair[]>,
  limit = 4
): DictionaryExampleItem[] {
  const chars = extractKanjiChars(word);
  const found: DictionaryExampleItem[] = [];
  const seenJp = new Set<string>();

  for (const ch of chars) {
    const pool = sentencesByKanji[ch];
    if (!Array.isArray(pool)) continue;
    for (const sent of pool) {
      if (!sent?.jp || seenJp.has(sent.jp)) continue;
      if (sent.jp.includes(word)) {
        seenJp.add(sent.jp);
        found.push({ jp: sent.jp, kana: sent.kana, vi: sent.vi });
        if (found.length >= limit) return found;
      }
    }
  }

  return found;
}

function buildWordKey(word: string, reading: string): string {
  return `${word.trim()}|${katakanaToHiragana((reading || word).trim())}`;
}

export async function loadLocalDictionaryCorpus(): Promise<LocalDictionaryCorpus> {
  if (cachedCorpus) return cachedCorpus;
  if (corpusPromise) return corpusPromise;

  corpusPromise = (async () => {
    const [kanjiDocs, compoundsRaw, sentencesRaw] = await Promise.all([
      loadUnifiedKanjiSearchIndex(),
      fetch('/data/kanji_compounds_static.json')
        .then((r) => (r.ok ? r.json() : {}))
        .catch(() => ({} as Record<string, StaticCompoundRaw[]>)),
      loadKanjiSentencesStatic().catch(() => ({} as Record<string, StaticSentencePair[]>)),
    ]);

    const kanjiDocMap = new Map<string, KanjiSearchDocument>();
    for (const doc of kanjiDocs) {
      kanjiDocMap.set(doc.kanji, doc);
    }

    const wordByKey = new Map<string, DictionaryWordEntry>();

    // Index all static JP-VI compounds from public/data/kanji_compounds_static.json
    for (const [kanjiKey, list] of Object.entries(compoundsRaw || {})) {
      if (!Array.isArray(list)) continue;
      const parentDoc = kanjiDocMap.get(kanjiKey);
      for (const item of list) {
        const word = String(item?.w || '').trim();
        const reading = String(item?.r || word).trim();
        const meaning = String(item?.m || '').trim();
        if (!word) continue;

        const key = buildWordKey(word, reading);
        const existing = wordByKey.get(key);
        if (existing) {
          if (meaning && !existing.meaningsVi.includes(meaning)) {
            existing.meaningsVi.push(meaning);
          }
          if (!existing.hanViet && item?.hv) {
            existing.hanViet = String(item.hv).trim().toUpperCase();
          }
          continue;
        }

        const kanjiChars = extractKanjiChars(word);
        const computedHv =
          String(item?.hv || '').trim().toUpperCase() ||
          composeHanVietForWord(word, kanjiDocMap);
        const romaji = reading ? kanaToRomaji(reading) : '';

        wordByKey.set(key, {
          id: `local:${key}`,
          word,
          reading,
          romaji,
          hanViet: computedHv,
          jlpt: parentDoc?.level && parentDoc.level !== 'EXT' ? parentDoc.level : '',
          isCommon: true,
          source: 'local',
          meaningsVi: meaning ? [meaning] : [],
          sensesEn: [],
          partsOfSpeech: [],
          examples: [],
          kanjiChars,
          matchScore: 0,
        });
      }
    }

    // Also include single Kanji meanings as standalone dictionary candidates when helpful
    for (const doc of kanjiDocs) {
      const firstKun = (doc.kun || [])[0]?.replace(/\./g, '') || '';
      const firstOn = (doc.on || [])[0] || '';
      const reading = firstKun || katakanaToHiragana(firstOn) || '';
      const key = buildWordKey(doc.kanji, reading);
      if (wordByKey.has(key)) continue;
      const viMeanings = (doc.meanings || [])
        .map((m) => m.trim())
        .filter(Boolean)
        .slice(0, 3);
      if (viMeanings.length === 0) continue;

      wordByKey.set(key, {
        id: `kanji-word:${doc.kanji}`,
        word: doc.kanji,
        reading,
        romaji: reading ? kanaToRomaji(reading) : '',
        hanViet: doc.hanViet ? doc.hanViet.split(/[,;/]/)[0].trim().toUpperCase() : '',
        jlpt: doc.level && doc.level !== 'EXT' ? doc.level : '',
        isCommon: doc.level !== 'EXT',
        source: 'local',
        meaningsVi: viMeanings,
        meaningsEn: doc.meaningsEn || [],
        sensesEn: [],
        partsOfSpeech: [],
        examples: [],
        kanjiChars: [doc.kanji],
        matchScore: 0,
      });
    }

    const words = Array.from(wordByKey.values());
    const indexedWords: IndexedLocalWord[] = words.map((entry) => ({
      entry,
      readingHira: katakanaToHiragana(entry.reading || ''),
      hvNorm: normalizeVietnameseText(entry.hanViet || ''),
      romajiCompact: (entry.romaji || '').toLowerCase().replace(/\s+/g, ''),
      viNormList: entry.meaningsVi.map((m) => normalizeVietnameseText(m)).filter(Boolean),
      enLowerList: (entry.meaningsEn || []).map((m) => m.toLowerCase()).filter(Boolean),
      isFallbackKanjiEntry: entry.id.startsWith('kanji-word:'),
    }));

    const corpus: LocalDictionaryCorpus = {
      words,
      indexedWords,
      wordByKey,
      kanjiDocs,
      kanjiDocMap,
      sentencesByKanji: sentencesRaw || {},
    };
    cachedCorpus = corpus;
    return corpus;
  })();

  return corpusPromise;
}

export function attachExamplesToWord(
  entry: DictionaryWordEntry,
  sentencesByKanji: Record<string, StaticSentencePair[]>,
  limit = 5
): DictionaryWordEntry {
  if (entry.examples && entry.examples.length > 0) return entry;
  const examples = getExamplesForWord(entry.word, sentencesByKanji, limit);
  return { ...entry, examples };
}

function isCandidatePosCompatible(
  cand: DeconjugationCandidate,
  word: string,
  readingHira: string,
  posCategories: Set<Exclude<WordPosCategory, 'all'>>,
  isFallbackKanjiEntry: boolean
): boolean {
  if (isFallbackKanjiEntry) {
    return false;
  }
  if (posCategories.size > 0) {
    if (cand.posHint === 'verb') return posCategories.has('verb');
    if (cand.posHint === 'i-adj' || cand.posHint === 'na-adj') {
      return posCategories.has('adj') || posCategories.has('noun');
    }
  }
  // When local entry lacks POS metadata, apply light morphological checks
  if (cand.posHint === 'verb') {
    const last = readingHira.slice(-1);
    return ['う', 'く', 'ぐ', 'す', 'つ', 'ぬ', 'ぶ', 'む', 'る'].includes(last) && word.length >= 2;
  }
  if (cand.posHint === 'i-adj') {
    return word.endsWith('い') && word.length >= 2;
  }
  return true;
}

export function searchLocalWords(
  corpus: LocalDictionaryCorpus,
  rawQuery: string,
  limit = 24
): DictionaryWordEntry[] {
  const trimmed = rawQuery.trim();
  if (!trimmed) return [];

  const qLower = trimmed.toLowerCase();
  const qNorm = normalizeVietnameseText(trimmed);
  const qHira = katakanaToHiragana(trimmed);
  const qKata = hiraganaToKatakana(qHira);
  const isJp = JAPANESE_REGEX.test(trimmed);
  const qRomajiCompact = qLower.replace(/\s+/g, '');
  const qLen = Array.from(trimmed).length;
  const romajiAsHira = !isJp && /^[a-z\-']+$/i.test(trimmed)
    ? romajiToKana(qLower, 'hiragana')
    : '';
  const romajiCleanHira =
    romajiAsHira && !/[a-z]/i.test(romajiAsHira) ? romajiAsHira : '';

  const deconjCandidates = deconjugateJapaneseQuery(trimmed);
  const deconjMap = new Map<string, DeconjugationCandidate[]>();
  for (const cand of deconjCandidates) {
    const list = deconjMap.get(cand.baseText) || [];
    list.push(cand);
    deconjMap.set(cand.baseText, list);
  }

  const scored: DictionaryWordEntry[] = [];

  for (const item of corpus.indexedWords) {
    const w = item.entry;
    const rHira = item.readingHira;
    const hvNorm = item.hvNorm;
    const romajiNorm = item.romajiCompact;

    let score = 0;
    let matchedConjugation: MatchedConjugationInfo | undefined;

    if (w.word === trimmed) {
      score = 1000;
    } else if (w.reading === trimmed || rHira === qHira || w.reading === qKata) {
      score = 920;
    } else if (romajiCleanHira && (rHira === romajiCleanHira || w.reading === romajiCleanHira)) {
      score = 900;
    } else if (qRomajiCompact.length >= 2 && romajiNorm === qRomajiCompact) {
      score = 860;
    } else if (qNorm && hvNorm && hvNorm === qNorm) {
      score = 820;
    }

    // Check inflected base-form matches (e.g., ikimasu -> 行く / いく)
    if (score < 900 && deconjMap.size > 0) {
      const candidates = [
        ...(deconjMap.get(w.word) || []),
        ...(rHira && rHira !== w.word ? deconjMap.get(rHira) || [] : []),
      ];
      if (candidates.length > 0) {
        const posCats = getWordPosCategories(w);
        const compatible = candidates.find((cand) =>
          isCandidatePosCompatible(cand, w.word, rHira, posCats, item.isFallbackKanjiEntry)
        );
        if (compatible) {
          const deconjScore = 905 + Math.round(compatible.confidence * 0.45);
          if (deconjScore > score) {
            score = deconjScore;
            matchedConjugation = {
              query: trimmed,
              formId: compatible.formId,
              labelVi: compatible.formLabelVi,
              labelEn: compatible.formLabelEn,
            };
          }
        }
      }
    }

    if (score === 0) {
      if (w.word.startsWith(trimmed) || rHira.startsWith(qHira)) {
        score = 720;
      } else if (romajiCleanHira && rHira.startsWith(romajiCleanHira)) {
        score = 700;
      } else if (qRomajiCompact.length >= 2 && romajiNorm.startsWith(qRomajiCompact)) {
        score = 640;
      } else if (w.word.includes(trimmed) || (qHira.length >= 2 && rHira.includes(qHira))) {
        score = 560;
      } else if (romajiCleanHira && romajiCleanHira.length >= 2 && rHira.includes(romajiCleanHira)) {
        score = 540;
      } else if (qNorm && qNorm.length >= 2) {
        if (hvNorm && hvNorm.includes(qNorm)) {
          score = 520;
        } else {
          for (const viNorm of item.viNormList) {
            if (viNorm === qNorm) {
              score = Math.max(score, 760);
            } else if (hasTokenBoundary(viNorm, qNorm)) {
              score = Math.max(score, 580);
            } else if (viNorm.includes(qNorm)) {
              score = Math.max(score, 440);
            }
          }
          for (const enM of item.enLowerList) {
            if (enM === qLower) {
              score = Math.max(score, 800);
            } else if (hasTokenBoundary(enM, qLower)) {
              score = Math.max(score, 620);
            } else if (qLower.length >= 3 && enM.startsWith(qLower)) {
              score = Math.max(score, 460);
            }
          }
        }
      }
    }

    if (score <= 0) continue;

    // Slight boost for real multi-char compound words over single-char fallback entries
    if (item.isFallbackKanjiEntry && qLen > 1) {
      score -= 120;
    }
    if (w.jlpt) score += 20;
    if (w.meaningsVi.length > 0) score += 10;

    scored.push({
      ...w,
      matchScore: score,
      ...(matchedConjugation ? { matchedConjugation } : {}),
    });
  }

  scored.sort((a, b) => {
    if (b.matchScore !== a.matchScore) return b.matchScore - a.matchScore;
    if (a.word.length !== b.word.length) return a.word.length - b.word.length;
    return a.word.localeCompare(b.word);
  });

  return scored.slice(0, limit);
}

function hasTokenBoundary(haystack: string, needle: string): boolean {
  const nLen = needle.length;
  const hLen = haystack.length;
  if (nLen === 0 || nLen > hLen) return false;
  let from = 0;
  while (from <= hLen - nLen) {
    const idx = haystack.indexOf(needle, from);
    if (idx === -1) return false;
    const beforeOk = idx === 0 || haystack.charCodeAt(idx - 1) === 32;
    const afterIdx = idx + nLen;
    const afterOk = afterIdx === hLen || haystack.charCodeAt(afterIdx) === 32;
    if (beforeOk && afterOk) return true;
    from = idx + 1;
  }
  return false;
}

async function fetchSingleOnlineDictionaryQuery(
  queryToSend: string,
  signal?: AbortSignal,
  lang: 'vi' | 'en' = 'vi'
): Promise<DictionaryProxyItem[]> {
  const key = `${lang}:${queryToSend.toLowerCase()}`;
  const cached = onlineWordCache.get(key);
  if (cached && cached.expiresAt > Date.now()) {
    if (lang === 'vi' && cached.items.length > 0) {
      await ensureDictViShardsForWords(cached.items);
    }
    return cached.items;
  }

  const res = await fetch(
    `/api/dictionary?q=${encodeURIComponent(queryToSend)}&lang=${lang}`,
    {
      method: 'GET',
      signal,
    }
  );
  if (!res.ok) {
    throw new Error('Không thể tải dữ liệu tra cứu.');
  }
  const data = await res.json();
  const rawItems: DictionaryProxyItem[] = Array.isArray(data?.items) ? data.items : [];
  const items: DictionaryProxyItem[] = rawItems
    .map((it) => ({
      ...it,
      senses: (Array.isArray(it.senses) ? it.senses : []).filter(
        (s) => !isWikipediaJunkSense(s.partsOfSpeech, s.glosses)
      ),
    }))
    .filter((it) => it.senses.length > 0);

  if (lang === 'vi' && items.length > 0) {
    await ensureDictViShardsForWords(items);
    for (const it of items) {
      if (it.shortVi || (it.sensesVi && it.sensesVi.length > 0)) {
        setRuntimeViTranslation(buildWordKey(it.word, it.reading), {
          shortVi: it.shortVi || it.sensesVi?.[0] || '',
          sensesVi: it.sensesVi && it.sensesVi.length > 0 ? it.sensesVi : [it.shortVi || ''],
          source: it.viSource || 'supabase',
        });
      }
    }
  }

  onlineWordCache.set(key, {
    expiresAt: Date.now() + ONLINE_CACHE_TTL_MS,
    items,
  });
  return items;
}

export async function fetchOnlineDictionaryWords(
  rawQuery: string,
  signal?: AbortSignal,
  lang: 'vi' | 'en' = 'vi'
): Promise<DictionaryProxyItem[]> {
  const trimmed = rawQuery.trim();
  if (!trimmed) return [];

  // Convert plain romaji into kana if helpful so Jisho matches cleanly (e.g. sensei -> せんせい)
  const kind = detectQueryKind(trimmed);
  const queryToSend =
    kind === 'romaji' ? romajiToKana(trimmed.toLowerCase(), 'hiragana') || trimmed : trimmed;

  const candidates = deconjugateJapaneseQuery(trimmed);
  const primaryItems = await fetchSingleOnlineDictionaryQuery(queryToSend, signal, lang);

  // If the user typed a conjugated verb/adj (e.g. ikimasu / tabemasen), ensure the top deconjugated
  // root stem is also resolved from Jisho when absent or weak in the direct lookup.
  const topCandidate = candidates.find((c) => c.confidence >= 88 && c.baseText !== queryToSend);
  if (topCandidate) {
    const topBase = topCandidate.baseText;
    const alreadyHasRoot = primaryItems.some(
      (it) => it.word === topBase || katakanaToHiragana(it.reading || '') === topBase
    );
    if (!alreadyHasRoot) {
      try {
        const baseItems = await fetchSingleOnlineDictionaryQuery(topBase, signal, lang);
        if (baseItems.length > 0) {
          const seenKeys = new Set<string>();
          const combined: DictionaryProxyItem[] = [];
          for (const item of [...baseItems, ...primaryItems]) {
            const k = buildWordKey(item.word, item.reading);
            if (seenKeys.has(k)) continue;
            seenKeys.add(k);
            combined.push(item);
          }
          return combined;
        }
      } catch {
        // Ignore fallback lookup errors when direct items exist
      }
    }
  }

  return primaryItems;
}

export function mergeLocalAndOnlineWords(
  localWords: DictionaryWordEntry[],
  onlineItems: DictionaryProxyItem[],
  corpus: LocalDictionaryCorpus,
  rawQuery?: string
): DictionaryWordEntry[] {
  const merged = new Map<string, DictionaryWordEntry>();

  const deconjCandidates = rawQuery?.trim() ? deconjugateJapaneseQuery(rawQuery.trim()) : [];
  const deconjByBase = new Map<string, DeconjugationCandidate[]>();
  for (const c of deconjCandidates) {
    const list = deconjByBase.get(c.baseText) || [];
    list.push(c);
    deconjByBase.set(c.baseText, list);
  }

  for (const lw of localWords) {
    const key = buildWordKey(lw.word, lw.reading);
    merged.set(key, { ...lw });
  }

  onlineItems.forEach((item, idx) => {
    const key = buildWordKey(item.word, item.reading);
    const existingLocal = merged.get(key) || corpus.wordByKey.get(key);
    const posSet = new Set<string>();
    for (const s of item.senses) {
      for (const p of s.partsOfSpeech) {
        const viPos = translatePosToVi(p);
        if (viPos) posSet.add(viPos);
      }
    }
    const partsOfSpeech = Array.from(posSet).slice(0, 4);

    let matchedConjugation = existingLocal?.matchedConjugation;
    let deconjBoost = 0;

    if (!matchedConjugation && rawQuery?.trim() && deconjByBase.size > 0) {
      const rHira = katakanaToHiragana(item.reading || '');
      const candList = [
        ...(deconjByBase.get(item.word) || []),
        ...(rHira && rHira !== item.word ? deconjByBase.get(rHira) || [] : []),
      ];
      if (candList.length > 0) {
        const tempEntry: DictionaryWordEntry = {
          id: '',
          word: item.word,
          reading: item.reading,
          romaji: '',
          hanViet: '',
          jlpt: item.jlpt,
          isCommon: item.isCommon,
          source: 'jisho',
          meaningsVi: [],
          sensesEn: item.senses,
          partsOfSpeech,
          examples: [],
          kanjiChars: [],
          matchScore: 0,
        };
        const cats = getWordPosCategories(tempEntry);
        const compatible = candList.find((c) =>
          isCandidatePosCompatible(c, item.word, rHira, cats, false)
        );
        if (compatible) {
          matchedConjugation = {
            query: rawQuery.trim(),
            formId: compatible.formId,
            labelVi: compatible.formLabelVi,
            labelEn: compatible.formLabelEn,
          };
          deconjBoost = 905 + Math.round(compatible.confidence * 0.45);
        }
      }
    }

    const cleanSenses = (Array.isArray(item.senses) ? item.senses : []).filter(
      (s) => !isWikipediaJunkSense(s.partsOfSpeech, s.glosses)
    );
    if (cleanSenses.length === 0) return;

    const overlayHit = getOverlayViTranslationSync(item.word, item.reading);
    const resolvedShortVi =
      overlayHit?.shortVi || item.shortVi || item.sensesVi?.[0] || '';
    const resolvedSensesVi =
      overlayHit?.sensesVi && overlayHit.sensesVi.length > 0
        ? overlayHit.sensesVi
        : item.sensesVi && item.sensesVi.length > 0
        ? item.sensesVi
        : resolvedShortVi
        ? [resolvedShortVi]
        : [];
    const resolvedViSource =
      overlayHit?.source || (item.shortVi || item.sensesVi?.length ? item.viSource || 'supabase' : undefined);

    if (existingLocal) {
      const mergedMeaningsVi =
        existingLocal.meaningsVi.length > 0
          ? existingLocal.meaningsVi
          : resolvedShortVi
          ? [resolvedShortVi]
          : [];
      const mergedSensesVi =
        existingLocal.sensesVi && existingLocal.sensesVi.length > 0
          ? existingLocal.sensesVi
          : resolvedSensesVi;

      merged.set(key, {
        ...existingLocal,
        source: mergedMeaningsVi.length > 0 ? 'hybrid' : 'jisho',
        meaningsVi: mergedMeaningsVi,
        ...(mergedSensesVi.length > 0 ? { sensesVi: mergedSensesVi } : {}),
        ...(resolvedViSource ? { viSource: resolvedViSource } : {}),
        jlpt: existingLocal.jlpt || item.jlpt,
        isCommon: existingLocal.isCommon || item.isCommon,
        sensesEn: cleanSenses,
        partsOfSpeech,
        otherForms: item.otherForms,
        matchScore: Math.max(existingLocal.matchScore, deconjBoost, 880 - idx * 10),
        ...(matchedConjugation ? { matchedConjugation } : {}),
      });
      return;
    }

    const kanjiChars = extractKanjiChars(item.word);
    const hanViet = composeHanVietForWord(item.word, corpus.kanjiDocMap);
    const romaji = item.reading ? kanaToRomaji(item.reading) : '';

    merged.set(key, {
      id: `jisho:${item.slug}:${key}`,
      word: item.word,
      reading: item.reading,
      romaji,
      hanViet,
      jlpt: item.jlpt,
      isCommon: item.isCommon,
      source: resolvedShortVi ? 'hybrid' : 'jisho',
      meaningsVi: resolvedShortVi ? [resolvedShortVi] : [],
      ...(resolvedSensesVi.length > 0 ? { sensesVi: resolvedSensesVi } : {}),
      ...(resolvedViSource ? { viSource: resolvedViSource } : {}),
      sensesEn: cleanSenses,
      partsOfSpeech,
      examples: [],
      otherForms: item.otherForms,
      kanjiChars,
      matchScore: Math.max(deconjBoost, (item.isCommon ? 780 : 660) - idx * 12),
      ...(matchedConjugation ? { matchedConjugation } : {}),
    });
  });

  return Array.from(merged.values()).sort((a, b) => {
    if (b.matchScore !== a.matchScore) return b.matchScore - a.matchScore;
    if (a.isCommon !== b.isCommon) return a.isCommon ? -1 : 1;
    return a.word.length - b.word.length;
  });
}

export function buildQuickKanjiSuggestions(
  corpus: LocalDictionaryCorpus,
  rawQuery: string,
  limit = 4
): KanjiSearchDocument[] {
  const trimmed = rawQuery.trim();
  if (!trimmed) return [];

  // If the query contains explicit Kanji characters, prioritize those exact Kanji first
  const exactChars = extractKanjiChars(trimmed);
  if (exactChars.length > 0) {
    const exactDocs = exactChars
      .map((ch) => corpus.kanjiDocMap.get(ch))
      .filter((d): d is KanjiSearchDocument => Boolean(d));
    if (exactDocs.length > 0) return exactDocs.slice(0, limit);
  }

  return searchKanjiReverse(corpus.kanjiDocs, trimmed, {
    level: 'all',
    strokeRange: 'all',
    limit,
  }).map((r) => r.doc);
}
