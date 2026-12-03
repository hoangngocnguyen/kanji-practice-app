import {
  CONFUSABLE_TWIN_GROUPS,
  PHONETIC_STEM_FAMILIES,
  RADICAL_FAMILY_PROFILES,
} from '../data/keiseiFamiliesData';
import { KANJI_DICTIONARY, SINO_VIETNAMESE_MAP } from '../data/kanjiDictionary';
import { KANJI_DECOMPOSITIONS, RADICALS_LIST } from '../data/radicalsData';
import {
  ConfusableTwinGroup,
  CuratedKanjiMember,
  DecoderQuizMode,
  DecoderQuizQuestion,
  KanjiPhonologyAnalysis,
  PhoneticStemFamily,
  RadicalFamilyProfile,
} from '../types/kanjiDecoder';
import {
  analyzeKanjiPhonology,
  formatKanaMacronRomaji,
  katakanaToHiragana,
} from '../utils/kanjiPhonologyEngine';
import { CJK_RADICAL_VARIANTS } from '../utils/kanjiSubElementParser';
import { JlptLevel, KanjiCatalogEntry } from './kanjiLevelService';

export interface KanjiFamilyContext {
  memberInfo: CuratedKanjiMember | null;
  stemFamily: PhoneticStemFamily | null;
  sameStemKanji: CuratedKanjiMember[];
  confusableGroup: ConfusableTwinGroup | null;
  radicalProfile: RadicalFamilyProfile | null;
  phonology: KanjiPhonologyAnalysis;
}

const KANJI_TO_STEM_MAP = new Map<string, { family: PhoneticStemFamily; member: CuratedKanjiMember }>();
for (const family of PHONETIC_STEM_FAMILIES) {
  for (const member of family.members) {
    if (!KANJI_TO_STEM_MAP.has(member.kanji)) {
      KANJI_TO_STEM_MAP.set(member.kanji, { family, member });
    }
  }
}

export function normalizeRadicalKey(ch: string): string {
  const trimmed = (ch || '').trim();
  return CJK_RADICAL_VARIANTS[trimmed] || trimmed;
}

export function findCuratedRadicalProfile(radicalChar: string): RadicalFamilyProfile | null {
  const norm = normalizeRadicalKey(radicalChar);
  return (
    RADICAL_FAMILY_PROFILES.find(
      (p) =>
        p.radical === norm ||
        p.radical === radicalChar ||
        p.variants.includes(radicalChar) ||
        p.variants.includes(norm)
    ) || null
  );
}

/**
 * Xây dựng hồ sơ họ hàng cho BẤT KỲ bộ thủ nào trong 214 bộ thủ Khang Hy
 * (ưu tiên kho phân cụm thủ công, tự động mở rộng qua catalog 2.136 Jōyō & KANJI_DICTIONARY).
 */
export function buildDynamicRadicalProfile(
  radicalChar: string,
  catalog: KanjiCatalogEntry[] = []
): RadicalFamilyProfile | null {
  const curated = findCuratedRadicalProfile(radicalChar);
  const norm = normalizeRadicalKey(radicalChar);

  const radMeta = RADICALS_LIST.find(
    (r) =>
      r.character === norm ||
      r.character === radicalChar ||
      (r.variant && (r.variant.includes(radicalChar) || r.variant.includes(norm)))
  );

  if (!curated && !radMeta) return null;

  const catalogMap = new Map<string, KanjiCatalogEntry>();
  catalog.forEach((c) => catalogMap.set(c.c, c));

  // Thu thập thêm các chữ thuộc bộ này từ dictionary & decompositions
  const extraChars = new Set<string>();
  if (radMeta) {
    radMeta.examples.forEach((k) => extraChars.add(k));
  }

  Object.keys(KANJI_DICTIONARY).forEach((k) => {
    const info = KANJI_DICTIONARY[k];
    if (
      info.radical?.includes(norm) ||
      info.radical?.includes(radicalChar) ||
      (radMeta?.hanViet && info.radical?.toUpperCase().includes(radMeta.hanViet))
    ) {
      extraChars.add(k);
    }
  });

  Object.values(KANJI_DECOMPOSITIONS).forEach((dec) => {
    if (
      dec.components.some(
        (c) =>
          normalizeRadicalKey(c.radical) === norm ||
          c.radical === radicalChar ||
          c.variant === radicalChar
      )
    ) {
      extraChars.add(dec.kanji);
    }
  });

  if (curated) {
    const alreadyInClusters = new Set(curated.clusters.flatMap((cl) => cl.kanjiList));
    const remaining = Array.from(extraChars).filter((k) => !alreadyInClusters.has(k));
    if (remaining.length === 0) return curated;
    return {
      ...curated,
      clusters: [
        ...curated.clusters,
        {
          clusterId: `${curated.radical}_more`,
          title: 'Mở rộng cùng bộ thủ',
          description: 'Các chữ bổ sung mang cùng bộ Ý phù trong từ điển Jōyō',
          kanjiList: remaining.slice(0, 12),
        },
      ],
    };
  }

  // Fallback động cho các bộ chưa biên soạn phân cụm riêng
  const sortedList = Array.from(extraChars).sort((a, b) => {
    const lvOrder: Record<string, number> = { N5: 1, N4: 2, N3: 3, N2: 4, N1: 5 };
    const la = lvOrder[catalogMap.get(a)?.lv || 'N1'] || 9;
    const lb = lvOrder[catalogMap.get(b)?.lv || 'N1'] || 9;
    return la - lb;
  });

  const core = sortedList.slice(0, 6);
  const extended = sortedList.slice(6, 14);
  const clusters = [];
  if (core.length > 0) {
    clusters.push({
      clusterId: `${norm}_core`,
      title: 'Nhóm chữ cốt lõi',
      description: `Các chữ thông dụng mang bộ ${radMeta!.hanViet} (${radMeta!.meaning})`,
      kanjiList: core,
    });
  }
  if (extended.length > 0) {
    clusters.push({
      clusterId: `${norm}_ext`,
      title: 'Mở rộng nâng cao',
      description: 'Các chữ ghép cấp độ trung - cao cấp cùng trường nghĩa',
      kanjiList: extended,
    });
  }

  return {
    radical: radMeta!.character,
    variants: radMeta!.variant ? radMeta!.variant.split(/[,\s/]+/).filter(Boolean) : [],
    hanViet: radMeta!.hanViet,
    coreMeaning: radMeta!.meaning,
    cognitiveTip: `Bộ ${radMeta!.character} (${radMeta!.hanViet}) gợi trường nghĩa "${radMeta!.meaning}". Hãy gom 4–6 chữ cùng bộ thành một cụm liên tưởng để nhớ nhanh hơn.`,
    clusters,
  };
}

export function getKanjiFamilyContext(
  kanji: string,
  options?: {
    hanViet?: string;
    on?: string[];
    kun?: string[];
    primaryRadicalChar?: string;
  }
): KanjiFamilyContext {
  const dictEntry = KANJI_DICTIONARY[kanji];
  const hv =
    options?.hanViet ||
    dictEntry?.hanViet ||
    SINO_VIETNAMESE_MAP[kanji] ||
    '';
  const on = options?.on && options.on.length > 0 ? options.on : dictEntry?.on || [];
  const kun = options?.kun && options.kun.length > 0 ? options.kun : dictEntry?.kun || [];

  const curatedHit = KANJI_TO_STEM_MAP.get(kanji) || null;
  const stemFamily = curatedHit?.family || null;
  const memberInfo = curatedHit?.member || null;
  const sameStemKanji = stemFamily
    ? stemFamily.members.filter((m) => m.kanji !== kanji)
    : [];

  const confusableGroup =
    CONFUSABLE_TWIN_GROUPS.find((g) => g.items.some((item) => item.kanji === kanji)) || null;

  const semanticRad =
    memberInfo?.semanticPart ||
    options?.primaryRadicalChar ||
    '';
  const radicalProfile = semanticRad ? findCuratedRadicalProfile(semanticRad) : null;

  const phonology = analyzeKanjiPhonology(kanji, hv, on, kun);

  return {
    memberInfo,
    stemFamily,
    sameStemKanji,
    confusableGroup,
    radicalProfile,
    phonology,
  };
}

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

const ON_DISTRACTOR_POOL = [
  'セイ', 'ショウ', 'コウ', 'ホウ', 'ボウ', 'ジ', 'シ', 'タイ', 'トク',
  'ハク', 'ヒャク', 'カク', 'キャク', 'ラク', 'ドク', 'ガク', 'ニチ', 'ハツ',
  'シュツ', 'シン', 'サン', 'ブン', 'フン', 'キュウ', 'ゴウ', 'ニュウ', 'ヨウ',
  'ソウ', 'コン', 'ギン', 'ゲン', 'レイ', 'リョウ', 'カ', 'コ', 'ゴ', 'ドウ', 'トウ',
];

const CURATED_RADICAL_CHOICES = [
  { char: '氵', name: 'Thủy (Nước)' },
  { char: '日', name: 'Nhật (Mặt trời)' },
  { char: '言', name: 'Ngôn (Lời nói)' },
  { char: '扌', name: 'Thủ (Bàn tay)' },
  { char: '亻', name: 'Nhân (Con người)' },
  { char: '木', name: 'Mộc (Cây gỗ)' },
  { char: '忄', name: 'Tâm (Cảm xúc)' },
  { char: '金', name: 'Kim (Kim loại)' },
  { char: '糸', name: 'Mịch (Sợi chỉ)' },
  { char: '米', name: 'Mễ (Hạt gạo)' },
  { char: '食', name: 'Thực (Đồ ăn)' },
  { char: '辶', name: 'Sước (Bước đi)' },
  { char: '雨', name: 'Vũ (Mưa/Khí)' },
  { char: '土', name: 'Thổ (Đất đai)' },
  { char: '疒', name: 'Nạch (Bệnh tật)' },
];

export function generateDecoderQuizQuestions(
  mode: DecoderQuizMode,
  jlptFilter: JlptLevel | 'ALL' = 'ALL',
  catalog: KanjiCatalogEntry[] = [],
  count = 8
): DecoderQuizQuestion[] {
  const allCuratedMembers = PHONETIC_STEM_FAMILIES.flatMap((f) => f.members);

  if (mode === 'hv_to_on') {
    // Kết hợp curated members + catalog entries có match quy luật rõ (exact_rule)
    interface Candidate {
      kanji: string;
      hv: string;
      meaning: string;
      correctOn: string;
      macronRomaji: string;
      formula: string;
      explanation: string;
      ruleLabel: string;
      jlpt: JlptLevel;
    }

    const candidates: Candidate[] = [];
    const seen = new Set<string>();

    const pushCandidate = (
      kanji: string,
      hv: string,
      meaning: string,
      on: string[],
      kun: string[],
      jlpt: JlptLevel
    ) => {
      if (seen.has(kanji) || !hv || on.length === 0) return;
      const analysis = analyzeKanjiPhonology(kanji, hv, on, kun);
      if (!analysis.bestMatch || analysis.bestMatch.confidence === 'exception') return;
      seen.add(kanji);
      candidates.push({
        kanji,
        hv: analysis.bestMatch.hanVietToken,
        meaning,
        correctOn: analysis.bestMatch.hiraganaOn,
        macronRomaji: analysis.bestMatch.macronRomajiOn,
        formula: analysis.bestMatch.step3Assembly,
        explanation: analysis.bestMatch.explanation,
        ruleLabel: `Đầu ${analysis.bestMatch.step1Onset.hvOnset} + Vần ${analysis.bestMatch.step2Rhyme.hvRhyme}`,
        jlpt,
      });
    };

    allCuratedMembers.forEach((m) =>
      pushCandidate(m.kanji, m.hanViet, m.meaning, m.on, m.kun, m.jlpt)
    );

    catalog.forEach((c) => {
      if (candidates.length >= 160) return;
      pushCandidate(c.c, c.hv, c.vi.slice(0, 2).join(', '), c.on, c.kun, c.lv);
    });

    const filtered =
      jlptFilter === 'ALL'
        ? candidates
        : candidates.filter((c) => c.jlpt === jlptFilter);

    const pool = shuffleArray(filtered.length >= 4 ? filtered : candidates).slice(0, count);

    return pool.map((item, idx) => {
      const normalizedDistractors = Array.from(
        new Set(
          ON_DISTRACTOR_POOL.map((d) => katakanaToHiragana(d)).filter(
            (h) => h && h !== item.correctOn
          )
        )
      );
      const distractors = shuffleArray(normalizedDistractors).slice(0, 3);
      const options = shuffleArray([
        { id: item.correctOn, label: item.correctOn, subLabel: item.macronRomaji },
        ...distractors.map((d) => ({
          id: d,
          label: d,
          subLabel: formatKanaMacronRomaji(d),
        })),
      ]);

      return {
        id: `hv-${item.kanji}-${idx}`,
        mode: 'hv_to_on',
        targetKanji: item.kanji,
        hanViet: item.hv,
        meaning: item.meaning,
        promptTitle: `Từ âm Hán-Việt "${item.hv}", hãy ghép ra âm Onyomi của chữ ${item.kanji}`,
        promptSubtitle: `Nghĩa: ${item.meaning}`,
        cueBadge: item.ruleLabel,
        options,
        correctOptionId: item.correctOn,
        explanation: item.explanation,
        ruleFormula: item.formula,
      };
    });
  }

  if (mode === 'build_radical') {
    const validMembers = allCuratedMembers.filter((m) => {
      if (!m.semanticPart || !m.phoneticPart) return false;
      if (jlptFilter !== 'ALL' && m.jlpt !== jlptFilter) return false;
      return true;
    });
    const fallbackMembers =
      validMembers.length >= 4
        ? validMembers
        : allCuratedMembers.filter((m) => m.semanticPart && m.phoneticPart);

    const chosen = shuffleArray(fallbackMembers).slice(0, count);

    return chosen.map((m, idx) => {
      const correctRad = m.semanticPart;
      const normalizedCorrect = normalizeRadicalKey(correctRad);
      const distractors = shuffleArray(
        CURATED_RADICAL_CHOICES.filter(
          (rc) =>
            rc.char !== correctRad &&
            normalizeRadicalKey(rc.char) !== normalizedCorrect
        )
      ).slice(0, 3);

      const correctMeta = CURATED_RADICAL_CHOICES.find(
        (rc) => rc.char === correctRad || normalizeRadicalKey(rc.char) === normalizedCorrect
      );

      const options = shuffleArray([
        {
          id: correctRad,
          label: correctRad,
          subLabel: correctMeta?.name || `${m.semanticHanViet} (${m.semanticMeaning})`,
        },
        ...distractors.map((d) => ({
          id: d.char,
          label: d.char,
          subLabel: d.name,
        })),
      ]);

      return {
        id: `build-${m.kanji}-${idx}`,
        mode: 'build_radical',
        targetKanji: m.kanji,
        hanViet: m.hanViet,
        meaning: m.meaning,
        promptTitle: `Chọn bộ thủ Ý phù ghép với gốc "${m.phoneticPart}" (${m.phoneticHanViet}) để tạo chữ mang nghĩa:`,
        promptSubtitle: `"${m.meaning}" (Hán-Việt: ${m.hanViet})`,
        cueBadge: `Thanh phù ${m.phoneticPart} · Âm ON ${m.on[0] || ''}`,
        stemChar: m.phoneticPart,
        stemReading: m.on[0] || '',
        options,
        correctOptionId: correctRad,
        explanation: m.explanation,
        ruleFormula: `${m.semanticPart} (${m.semanticHanViet}) + ${m.phoneticPart} (${m.phoneticHanViet}) = ${m.kanji} (${m.on[0] || m.hanViet})`,
      };
    });
  }

  // Mode 3: on_vs_kun
  const contextItems = allCuratedMembers.filter((m) => {
    const hasBoth = Boolean(m.sampleOnWord && m.sampleKunWord && m.on.length > 0 && m.kun.length > 0);
    if (!hasBoth) return false;
    if (jlptFilter !== 'ALL' && m.jlpt !== jlptFilter) return false;
    return true;
  });

  const usable =
    contextItems.length >= 4
      ? contextItems
      : allCuratedMembers.filter(
          (m) => Boolean(m.sampleOnWord && m.sampleKunWord && m.on.length > 0 && m.kun.length > 0)
        );

  const selected = shuffleArray(usable).slice(0, count);

  return selected.map((m, idx) => {
    const askOn = idx % 2 === 0;
    const sample = askOn ? m.sampleOnWord! : m.sampleKunWord!;
    const onHira = katakanaToHiragana(m.on[0]);
    const onRom = formatKanaMacronRomaji(m.on[0]);
    const kunClean = m.kun[0].replace(/\./g, '');
    const kunRom = formatKanaMacronRomaji(kunClean);

    const options = shuffleArray([
      {
        id: 'ON',
        label: `Âm ON (${onHira} · ${onRom})`,
        subLabel: 'Dùng khi ghép từ 2 chữ Hán trở lên',
      },
      {
        id: 'KUN',
        label: `Âm KUN (${kunClean} · ${kunRom})`,
        subLabel: 'Dùng khi đứng riêng hoặc có đuôi Hiragana',
      },
    ]);

    return {
      id: `ok-${m.kanji}-${idx}`,
      mode: 'on_vs_kun',
      targetKanji: m.kanji,
      hanViet: m.hanViet,
      meaning: m.meaning,
      promptTitle: `Trong từ "${sample.word}" (${sample.meaning}), chữ ${m.kanji} đọc theo âm ON hay KUN?`,
      promptSubtitle: `Đọc cả từ là 【${sample.reading}】`,
      cueBadge: askOn ? 'Từ ghép 2+ chữ Hán' : 'Đứng riêng / Có đuôi Hiragana',
      options,
      correctOptionId: askOn ? 'ON' : 'KUN',
      explanation: askOn
        ? `"${sample.word}" ghép nhiều chữ Hán liền nhau nên đọc âm ON (${onHira} · ${onRom}) thay vì âm thuần Nhật (${kunClean}).`
        : `"${sample.word}" đứng một mình hoặc có đuôi Hiragana theo sau nên đọc âm KUN (${kunClean} · ${kunRom}).`,
      ruleFormula: `${sample.word} 【${sample.reading}】 → ${askOn ? `ON: ${onHira} (${onRom})` : `KUN: ${kunClean} (${kunRom})`}`,
    };
  });
}
