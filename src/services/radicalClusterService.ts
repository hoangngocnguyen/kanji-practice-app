import { CURATED_RADICAL_MAP } from '../data/radicalClusterData';
import { KANJI_DICTIONARY } from '../data/kanjiDictionary';
import { KANJI_DECOMPOSITIONS, RADICALS_LIST } from '../data/radicalsData';
import { CONFUSABLE_TWIN_GROUPS } from '../data/keiseiFamiliesData';
import { RadicalInfo } from '../types/radical';
import {
  CuratedClusterKanjiEntry,
  RadicalGroupKind,
  RadicalQuizQuestion,
  ResolvedRadicalGroup,
  ResolvedRadicalKanjiItem,
  ResolvedRadicalStudyProfile,
} from '../types/radicalCluster';
import { JlptLevel, KanjiCatalogEntry } from './kanjiLevelService';
import { normalizeRadicalKey } from './kanjiFamilyService';

const JLPT_ORDER: Record<string, number> = {
  N5: 1,
  N4: 2,
  N3: 3,
  N2: 4,
  N1: 5,
};

function getVariantTokens(rad: RadicalInfo): string[] {
  const out = new Set<string>([rad.character]);
  if (rad.variant) {
    rad.variant
      .split(/[,/\s]+/)
      .map((s) => s.trim())
      .filter(Boolean)
      .forEach((v) => out.add(v));
  }
  return Array.from(out);
}

/**
 * Overrides for high-frequency kanji where alphabetical Hán-Việt strings
 * in the catalog pick a secondary reading (e.g. "HIẾU / HẢO" -> "HIẾU")
 * or list a non-standard JLPT tier.
 */
const CURATED_KANJI_META_OVERRIDES: Record<string, { hv?: string; jlpt?: JlptLevel }> = {
  好: { hv: 'HẢO', jlpt: 'N5' },
  字: { hv: 'TỰ', jlpt: 'N4' },
  教: { hv: 'GIÁO', jlpt: 'N4' },
  孝: { hv: 'HIẾU', jlpt: 'N1' },
  保: { hv: 'BẢO', jlpt: 'N3' },
  季: { hv: 'QUÝ', jlpt: 'N3' },
  浮: { hv: 'PHÙ', jlpt: 'N2' },
  腐: { hv: 'HỦ', jlpt: 'N2' },
  了: { hv: 'LIỄU', jlpt: 'N3' },
  承: { hv: 'THỪA', jlpt: 'N3' },
  孫: { hv: 'TÔN', jlpt: 'N2' },
  重: { hv: 'TRỌNG' },
  行: { hv: 'HÀNH' },
  長: { hv: 'TRƯỜNG' },
  楽: { hv: 'LẠC' },
  会: { hv: 'HỘI' },
  中: { hv: 'TRUNG' },
  間: { hv: 'GIAN' },
  数: { hv: 'SỐ' },
  説: { hv: 'THUYẾT' },
  得: { hv: 'ĐẮC' },
  調: { hv: 'ĐIỀU' },
  正: { hv: 'CHÍNH' },
  食: { hv: 'THỰC' },
  覚: { hv: 'GIÁC' },
  参: { hv: 'THAM' },
  降: { hv: 'GIÁNG' },
  朝: { hv: 'TRIỀU' },
  便: { hv: 'TIỆN' },
  合: { hv: 'HỢP' },
  切: { hv: 'THIẾT' },
  通: { hv: 'THÔNG' },
  度: { hv: 'ĐỘ' },
  李: { hv: 'LÝ' },
  弁: { hv: 'BIỆN' },
  異: { hv: 'DỊ' },
  共: { hv: 'CỘNG' },
};

function enrichItem(
  raw: CuratedClusterKanjiEntry,
  catalogMap: Map<string, KanjiCatalogEntry>
): ResolvedRadicalKanjiItem {
  const cat = catalogMap.get(raw.kanji);
  const dict = KANJI_DICTIONARY[raw.kanji];
  const override = CURATED_KANJI_META_OVERRIDES[raw.kanji];
  const jlpt = (override?.jlpt || cat?.lv || dict?.jlpt || raw.jlptFallback || '') as JlptLevel | '';
  const hanViet =
    override?.hv ||
    (cat?.hv || dict?.hanViet || '').split(/[,;/]/)[0].trim().toUpperCase();
  const meaning = dict?.meanings?.[0] || cat?.vi?.[0] || raw.note;
  return {
    ...raw,
    hanViet,
    meaning,
    jlpt,
    on: dict?.on || [],
    kun: dict?.kun || [],
    strokeCount: cat?.st || dict?.strokeCount || 0,
  };
}

export function isCuratedRadical(radicalChar: string): boolean {
  const norm = normalizeRadicalKey(radicalChar);
  return CURATED_RADICAL_MAP.has(radicalChar) || CURATED_RADICAL_MAP.has(norm);
}

export function findRadicalInfoByAny(charOrVariant: string): RadicalInfo | undefined {
  const norm = normalizeRadicalKey(charOrVariant);
  return RADICALS_LIST.find(
    (r) =>
      r.character === charOrVariant ||
      r.character === norm ||
      (r.variant &&
        r.variant
          .split(/[,/\s]+/)
          .map((s) => s.trim())
          .some((v) => v === charOrVariant || v === norm))
  );
}

/**
 * Resolve any of the 214 radicals into the unified 4-group study profile.
 * Uses deeply curated data for the 20 core radicals + 子 (plus 食),
 * and cleanly auto-maps the remaining radicals from the Joyo catalog & decompositions.
 */
export function resolveRadicalStudyProfile(
  rad: RadicalInfo,
  catalog: KanjiCatalogEntry[] = []
): ResolvedRadicalStudyProfile {
  const catalogMap = new Map<string, KanjiCatalogEntry>();
  for (const row of catalog) catalogMap.set(row.c, row);

  const norm = normalizeRadicalKey(rad.character);
  const curated = CURATED_RADICAL_MAP.get(rad.character) || CURATED_RADICAL_MAP.get(norm);

  if (curated) {
    const groups: ResolvedRadicalGroup[] = curated.groups.map((g) => ({
      kind: g.kind,
      title: g.title,
      subtitle: g.subtitle,
      items: g.items.map((item) => enrichItem(item, catalogMap)),
    }));
    const totalKanjiCount = groups.reduce((acc, g) => acc + g.items.length, 0);

    return {
      radical: rad.character,
      displayVariant: curated.displayVariant || (rad.variant && rad.variant !== rad.character ? rad.variant : undefined),
      radicalNumber: rad.number,
      strokeCount: rad.strokeCount,
      theme: curated.theme,
      hanViet: curated.hanViet,
      coreMeaning: curated.coreMeaning,
      cognitiveTip: curated.cognitiveTip,
      isCurated: true,
      totalKanjiCount,
      groups,
    };
  }

  // Auto-mapped 4-group fallback for remaining radicals
  const forms = getVariantTokens(rad);
  const hvTokens = rad.hanViet
    .split(/[,;/]+/)
    .map((s) => s.trim().toUpperCase())
    .filter((s) => s.length >= 2);

  const coreSet = new Set<string>(rad.examples || []);
  const extraSet = new Set<string>();

  for (const [k, info] of Object.entries(KANJI_DICTIONARY)) {
    const radStr = info.radical || '';
    if (
      forms.some((f) => radStr.includes(f)) ||
      hvTokens.some((hv) => radStr.toUpperCase().includes(hv))
    ) {
      if (coreSet.has(k)) continue;
      extraSet.add(k);
    }
  }

  for (const dec of Object.values(KANJI_DECOMPOSITIONS)) {
    if (
      dec.components.some((c) => {
        const cn = normalizeRadicalKey(c.radical);
        return forms.includes(c.radical) || forms.includes(cn) || (c.variant && forms.includes(c.variant));
      })
    ) {
      if (!coreSet.has(dec.kanji)) extraSet.add(dec.kanji);
    }
  }

  const sortByJlpt = (chars: string[]) =>
    chars.sort((a, b) => {
      const la = JLPT_ORDER[catalogMap.get(a)?.lv || KANJI_DICTIONARY[a]?.jlpt || 'N1'] || 9;
      const lb = JLPT_ORDER[catalogMap.get(b)?.lv || KANJI_DICTIONARY[b]?.jlpt || 'N1'] || 9;
      return la - lb;
    });

  const sortedCore = sortByJlpt(Array.from(coreSet));
  const sortedExtra = sortByJlpt(Array.from(extraSet));

  const hoiYChars = sortedCore.filter((k) => {
    const lv = catalogMap.get(k)?.lv || KANJI_DICTIONARY[k]?.jlpt || '';
    return lv === 'N5' || lv === 'N4' || lv === '';
  });
  const hinhThanhChars = sortedCore
    .filter((k) => !hoiYChars.includes(k))
    .concat(sortedExtra.slice(0, 12));
  const otherRoleChars = sortedExtra.slice(12, 24);

  // Pull related lookalikes if this radical shows up in any confusable twin group
  const confusableItems: ResolvedRadicalKanjiItem[] = [];
  const seenConfusable = new Set<string>([...sortedCore, ...sortedExtra]);
  for (const grp of CONFUSABLE_TWIN_GROUPS) {
    const mentionsRad = grp.items.some((it) => forms.includes(it.radical) || forms.includes(it.kanji));
    if (!mentionsRad) continue;
    for (const it of grp.items) {
      if (seenConfusable.has(it.kanji)) continue;
      seenConfusable.add(it.kanji);
      const otherRadInfo = findRadicalInfoByAny(it.radical);
      confusableItems.push(
        enrichItem(
          {
            kanji: it.kanji,
            formula: `${grp.title}`,
            note: `${it.meaning} (nhóm so sánh với ${rad.character})`,
            trueRadical: otherRadInfo?.character || it.radical,
            trueRadicalName: otherRadInfo ? `${otherRadInfo.hanViet} (${otherRadInfo.character})` : it.radical,
          },
          catalogMap
        )
      );
    }
  }

  const makeAutoEntry = (k: string, fallbackNote: string): ResolvedRadicalKanjiItem => {
    const dec = KANJI_DECOMPOSITIONS[k];
    const formula = dec
      ? dec.components
          .slice(0, 3)
          .map((c) => `${c.radical} (${c.hanViet})`)
          .join(' + ')
      : undefined;
    const note = dec?.mnemonicStory || KANJI_DICTIONARY[k]?.meanings?.join(', ') || fallbackNote;
    return enrichItem({ kanji: k, formula, note }, catalogMap);
  };

  const groups: ResolvedRadicalGroup[] = [
    {
      kind: 'hoi_y',
      title: 'Nhóm cốt lõi thường gặp (N5–N4)',
      subtitle: 'Các chữ Jōyō Kanji căn bản chứa bộ thủ này',
      items: (hoiYChars.length > 0 ? hoiYChars : sortedCore.slice(0, 6)).map((k) =>
        makeAutoEntry(k, `Chữ cốt lõi mang bộ ${rad.character} (${rad.hanViet})`)
      ),
    },
    {
      kind: 'hinh_thanh',
      title: 'Nhóm mở rộng theo trường nghĩa (N3–N1)',
      subtitle: 'Các chữ trung – cao cấp tự động ánh xạ từ kho Jōyō Kanji',
      items: (hoiYChars.length > 0 ? hinhThanhChars : sortedCore.slice(6).concat(sortedExtra.slice(0, 12))).map((k) =>
        makeAutoEntry(k, `Mở rộng nghĩa với bộ ${rad.character}`)
      ),
    },
    {
      kind: 'other_role',
      title: 'Nhóm chứa ở cấu phần khác',
      subtitle: 'Các chữ bổ sung có mặt bộ thủ này trong phân rã nét',
      items: otherRoleChars.map((k) =>
        makeAutoEntry(k, `Thành phần ${rad.character} xuất hiện trong chữ`)
      ),
    },
    {
      kind: 'confusable',
      title: 'Nhóm dễ nhìn nhầm trong Jōyō Kanji',
      subtitle: 'Các chữ liên quan trong cặp đối chiếu dễ nhầm',
      items: confusableItems,
    },
  ];

  const totalKanjiCount = groups.reduce((acc, g) => acc + g.items.length, 0);

  return {
    radical: rad.character,
    displayVariant: rad.variant && rad.variant !== rad.character ? rad.variant : undefined,
    radicalNumber: rad.number,
    strokeCount: rad.strokeCount,
    theme: 'other',
    hanViet: rad.hanViet,
    coreMeaning: rad.meaning,
    cognitiveTip: `Bộ #${rad.number} (${rad.strokeCount} nét)${
      rad.positionName ? ` · Thường đứng ở vị trí ${rad.positionName}` : ''
    }. Tự động gom từ danh mục Jōyō Kanji.`,
    isCurated: false,
    totalKanjiCount,
    groups,
  };
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Generates up to 7 fast, meaningful quiz questions for the given radical profile.
 * Mixes "belongs to this radical", "formula -> kanji", and "true radical of lookalike".
 */
export function buildRadicalQuizQuestions(
  profile: ResolvedRadicalStudyProfile
): RadicalQuizQuestion[] {
  const groupMap = new Map<RadicalGroupKind, ResolvedRadicalKanjiItem[]>();
  for (const g of profile.groups) groupMap.set(g.kind, g.items);

  const realItems = [
    ...(groupMap.get('hoi_y') || []),
    ...(groupMap.get('hinh_thanh') || []),
  ].filter((it) => it.kanji !== profile.radical);
  const confusableItems = (groupMap.get('confusable') || []).filter(
    (it) => it.trueRadical && it.trueRadical !== profile.radical
  );

  const allStudyPool = [
    ...realItems,
    ...(groupMap.get('other_role') || []).filter((it) => !it.usageTag?.includes('Không chứa')),
  ];

  const questions: RadicalQuizQuestion[] = [];

  // 1) "Chữ nào KHÔNG thuộc / dễ nhìn nhầm với bộ X?"
  if (confusableItems.length > 0 && realItems.length >= 3) {
    const picks = shuffle(confusableItems).slice(0, 2);
    for (const odd of picks) {
      const reals = shuffle(realItems).slice(0, 3);
      const opts = shuffle([odd, ...reals]).map((it) => ({
        id: it.kanji,
        label: it.kanji,
        subLabel: it.hanViet || it.jlpt || undefined,
        isKanji: true,
      }));
      questions.push({
        id: `belongs-${odd.kanji}`,
        kind: 'belongs',
        prompt: `Chữ nào KHÔNG thuộc bộ ${profile.radical} (${profile.hanViet})?`,
        hint: `Hãy soi kỹ tiểu tiết nét viết thay vì đoán vội theo dáng tổng thể.`,
        options: opts,
        correctOptionId: odd.kanji,
        explanation: `${odd.kanji} (${odd.hanViet || ''}) thực chất thuộc bộ ${odd.trueRadicalName || odd.trueRadical}: ${odd.note}`,
        relatedKanji: [odd.kanji, ...reals.map((r) => r.kanji)],
      });
    }
  }

  // 2) "Chữ dễ nhầm này thực chất thuộc bộ thủ nào?"
  if (confusableItems.length > 0) {
    const radicalDistractors = shuffle(
      RADICALS_LIST.filter(
        (r) =>
          r.character !== profile.radical &&
          r.strokeCount <= Math.max(6, profile.strokeCount + 2)
      )
    );
    const picks = shuffle(confusableItems).slice(0, 2);
    for (const target of picks) {
      const correctChar = target.trueRadical!;
      const distractors = radicalDistractors
        .filter((r) => r.character !== correctChar)
        .slice(0, 2);
      const optDefs = shuffle([
        {
          id: correctChar,
          label: correctChar,
          subLabel: target.trueRadicalName || '',
          isKanji: true,
        },
        {
          id: profile.radical,
          label: profile.radical,
          subLabel: `${profile.hanViet} (${profile.radical})`,
          isKanji: true,
        },
        ...distractors.map((d) => ({
          id: d.character,
          label: d.character,
          subLabel: `${d.hanViet} (${d.character})`,
          isKanji: true,
        })),
      ]);
      questions.push({
        id: `truerad-${target.kanji}`,
        kind: 'true_radical',
        targetKanji: target.kanji,
        prompt: `Chữ ${target.kanji} nhìn gần giống ${profile.radical}, nhưng thực chất thuộc bộ nào?`,
        hint: target.formula ? `Gợi ý nét: ${target.formula}` : undefined,
        options: optDefs,
        correctOptionId: correctChar,
        explanation: `${target.kanji} thuộc bộ ${target.trueRadicalName || correctChar}. ${target.note}`,
        relatedKanji: [target.kanji],
      });
    }
  }

  // 3) Formula -> Kanji questions
  const formulaPool = shuffle(
    allStudyPool.filter((it) => it.formula && it.formula !== 'Chữ gốc' && it.kanji.length === 1)
  );
  const formulaTargets = formulaPool.slice(0, 3);
  for (const target of formulaTargets) {
    const others = shuffle(
      allStudyPool.filter((it) => it.kanji !== target.kanji && it.kanji.length === 1)
    ).slice(0, 3);
    if (others.length < 2) continue;
    const opts = shuffle([target, ...others]).map((it) => ({
      id: it.kanji,
      label: it.kanji,
      subLabel: it.jlpt || undefined,
      isKanji: true,
    }));
    questions.push({
      id: `formula-${target.kanji}`,
      kind: 'formula',
      prompt: `Chữ nào ứng với nghĩa “${target.meaning}”?`,
      hint: `Gợi ý cấu tạo: ${target.formula}`,
      options: opts,
      correctOptionId: target.kanji,
      explanation: `${target.kanji} (${target.hanViet || ''}) = ${target.formula} → ${target.note}`,
      relatedKanji: [target.kanji],
    });
  }

  return shuffle(questions).slice(0, 7);
}
