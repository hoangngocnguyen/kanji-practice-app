import { kanaToRomaji, katakanaToHiragana, romajiToKana } from './romajiConverter';

export type VerbAdjectiveClass =
  | 'v5u'
  | 'v5k'
  | 'v5k-s'
  | 'v5g'
  | 'v5s'
  | 'v5t'
  | 'v5n'
  | 'v5b'
  | 'v5m'
  | 'v5r'
  | 'v1'
  | 'vs'
  | 'vk'
  | 'adj-i'
  | 'adj-na';

export type ConjugationGroupOverride = 'auto' | 'v1' | 'v5' | 'vs' | 'adj-i' | 'adj-na';

export interface DeconjugationCandidate {
  baseText: string;
  posHint: 'verb' | 'i-adj' | 'na-adj';
  formId: string;
  formLabelVi: string;
  formLabelEn: string;
  confidence: number;
}

export interface ConjugationRow {
  id: string;
  labelVi: string;
  labelEn: string;
  patternHint: string;
  surface: string;
  kana: string;
  romaji: string;
  tier: 'core' | 'extended';
}

export interface ConjugationTableResult {
  wordClass: VerbAdjectiveClass;
  classLabelVi: string;
  classLabelEn: string;
  isAmbiguousVerb: boolean;
  rows: ConjugationRow[];
}

const U_ROW_CHARS = new Set(['う', 'く', 'ぐ', 'す', 'つ', 'ぬ', 'ぶ', 'む', 'る']);

const I_TO_U: Record<string, string> = {
  い: 'う',
  き: 'く',
  ぎ: 'ぐ',
  し: 'す',
  ち: 'つ',
  に: 'ぬ',
  び: 'ぶ',
  み: 'む',
  り: 'る',
};

const A_TO_U: Record<string, string> = {
  わ: 'う',
  か: 'く',
  が: 'ぐ',
  さ: 'す',
  た: 'つ',
  な: 'ぬ',
  ば: 'ぶ',
  ま: 'む',
  ら: 'る',
};

const E_TO_U: Record<string, string> = {
  え: 'う',
  け: 'く',
  げ: 'ぐ',
  せ: 'す',
  て: 'つ',
  ね: 'ぬ',
  べ: 'ぶ',
  め: 'む',
  れ: 'る',
};

const O_TO_U: Record<string, string> = {
  お: 'う',
  こ: 'く',
  ご: 'ぐ',
  そ: 'す',
  と: 'つ',
  の: 'ぬ',
  ぼ: 'ぶ',
  も: 'む',
  ろ: 'る',
};

const GODAN_TABLE: Record<
  'う' | 'く' | 'ぐ' | 'す' | 'つ' | 'ぬ' | 'ぶ' | 'む' | 'る',
  {
    cls: VerbAdjectiveClass;
    a: string;
    i: string;
    u: string;
    e: string;
    o: string;
    ta: string;
    te: string;
  }
> = {
  う: { cls: 'v5u', a: 'わ', i: 'い', u: 'う', e: 'え', o: 'お', ta: 'った', te: 'って' },
  く: { cls: 'v5k', a: 'か', i: 'き', u: 'く', e: 'け', o: 'こ', ta: 'いた', te: 'いて' },
  ぐ: { cls: 'v5g', a: 'が', i: 'ぎ', u: 'ぐ', e: 'げ', o: 'ご', ta: 'いだ', te: 'いで' },
  す: { cls: 'v5s', a: 'さ', i: 'し', u: 'す', e: 'せ', o: 'そ', ta: 'した', te: 'して' },
  つ: { cls: 'v5t', a: 'た', i: 'ち', u: 'つ', e: 'て', o: 'と', ta: 'った', te: 'って' },
  ぬ: { cls: 'v5n', a: 'な', i: 'に', u: 'ぬ', e: 'ね', o: 'の', ta: 'んだ', te: 'んで' },
  ぶ: { cls: 'v5b', a: 'ば', i: 'び', u: 'ぶ', e: 'べ', o: 'ぼ', ta: 'んだ', te: 'んで' },
  む: { cls: 'v5m', a: 'ま', i: 'み', u: 'む', e: 'め', o: 'も', ta: 'んだ', te: 'んで' },
  る: { cls: 'v5r', a: 'ら', i: 'り', u: 'る', e: 'れ', o: 'ろ', ta: 'った', te: 'って' },
};

function normalizeRomajiOrJapaneseToHira(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (/^[a-zA-Z\s\-']+$/.test(trimmed)) {
    const compact = trimmed.toLowerCase().replace(/\s+/g, '');
    // Replace final single 'n' before vowel check by keeping romajiToKana and turning trailing 'n' to 'ん'
    const normalizedForKana = compact.endsWith('n') && !compact.endsWith('nn')
      ? `${compact.slice(0, -1)}nn`
      : compact;
    const hira = romajiToKana(normalizedForKana, 'hiragana');
    if (hira && !/[a-z]/i.test(hira)) {
      return hira;
    }
    return '';
  }
  return katakanaToHiragana(trimmed);
}

function addCandidate(
  map: Map<string, DeconjugationCandidate>,
  cand: DeconjugationCandidate
) {
  if (!cand.baseText || cand.baseText.length === 0) return;
  const key = `${cand.baseText}|${cand.posHint}`;
  const existing = map.get(key);
  if (!existing || cand.confidence > existing.confidence) {
    map.set(key, cand);
  }
}

function stripMasuStem(
  stem: string,
  formId: string,
  formLabelVi: string,
  formLabelEn: string,
  baseConfidence: number,
  out: Map<string, DeconjugationCandidate>
) {
  if (!stem) return;
  // Suru: します / べんきょうします
  if (stem.endsWith('し')) {
    addCandidate(out, {
      baseText: `${stem.slice(0, -1)}する`,
      posHint: 'verb',
      formId,
      formLabelVi,
      formLabelEn,
      confidence: baseConfidence + 2,
    });
  }
  // Kuru: きます -> くる
  if (stem === 'き' || stem === '来') {
    addCandidate(out, {
      baseText: stem === '来' ? '来る' : 'くる',
      posHint: 'verb',
      formId,
      formLabelVi,
      formLabelEn,
      confidence: baseConfidence,
    });
  }
  // Ichidan: stem + る
  addCandidate(out, {
    baseText: `${stem}る`,
    posHint: 'verb',
    formId,
    formLabelVi,
    formLabelEn,
    confidence: baseConfidence,
  });
  // Godan: last i-row -> u-row
  const last = stem.slice(-1);
  if (I_TO_U[last]) {
    addCandidate(out, {
      baseText: `${stem.slice(0, -1)}${I_TO_U[last]}`,
      posHint: 'verb',
      formId,
      formLabelVi,
      formLabelEn,
      confidence: baseConfidence + 1,
    });
  }
}

function stripNegativeStem(
  stem: string,
  formId: string,
  formLabelVi: string,
  formLabelEn: string,
  baseConfidence: number,
  out: Map<string, DeconjugationCandidate>
) {
  if (!stem) return;
  if (stem === 'し' || stem.endsWith('し')) {
    addCandidate(out, {
      baseText: `${stem.slice(0, -1)}する`,
      posHint: 'verb',
      formId,
      formLabelVi,
      formLabelEn,
      confidence: baseConfidence + 1,
    });
  }
  if (stem === 'こ' || stem === '来') {
    addCandidate(out, {
      baseText: stem === '来' ? '来る' : 'くる',
      posHint: 'verb',
      formId,
      formLabelVi,
      formLabelEn,
      confidence: baseConfidence,
    });
  }
  // Ichidan: stem + る
  addCandidate(out, {
    baseText: `${stem}る`,
    posHint: 'verb',
    formId,
    formLabelVi,
    formLabelEn,
    confidence: baseConfidence,
  });
  // Godan: last a-row -> u-row
  const last = stem.slice(-1);
  if (A_TO_U[last]) {
    addCandidate(out, {
      baseText: `${stem.slice(0, -1)}${A_TO_U[last]}`,
      posHint: 'verb',
      formId,
      formLabelVi,
      formLabelEn,
      confidence: baseConfidence + 1,
    });
  }
}

function stripTaTeStem(
  word: string,
  isTe: boolean,
  formId: string,
  formLabelVi: string,
  formLabelEn: string,
  baseConfidence: number,
  out: Map<string, DeconjugationCandidate>
) {
  const tChar = isTe ? 'て' : 'た';
  const dChar = isTe ? 'で' : 'だ';

  if (word.endsWith(`っ${tChar}`) && word.length >= 3) {
    const stem = word.slice(0, -2);
    // Special 行く (いった / 行った)
    if (stem === 'い' || stem.endsWith('行')) {
      addCandidate(out, {
        baseText: `${stem}く`,
        posHint: 'verb',
        formId,
        formLabelVi,
        formLabelEn,
        confidence: baseConfidence + 3,
      });
    }
    for (const end of ['う', 'つ', 'る']) {
      addCandidate(out, {
        baseText: `${stem}${end}`,
        posHint: 'verb',
        formId,
        formLabelVi,
        formLabelEn,
        confidence: baseConfidence + 1,
      });
    }
  }

  if (word.endsWith(`い${tChar}`) && word.length >= 3) {
    addCandidate(out, {
      baseText: `${word.slice(0, -2)}く`,
      posHint: 'verb',
      formId,
      formLabelVi,
      formLabelEn,
      confidence: baseConfidence + 1,
    });
  }

  if (word.endsWith(`い${dChar}`) && word.length >= 3) {
    addCandidate(out, {
      baseText: `${word.slice(0, -2)}ぐ`,
      posHint: 'verb',
      formId,
      formLabelVi,
      formLabelEn,
      confidence: baseConfidence + 1,
    });
  }

  if (word.endsWith(`ん${dChar}`) && word.length >= 3) {
    const stem = word.slice(0, -2);
    for (const end of ['む', 'ぶ', 'ぬ']) {
      addCandidate(out, {
        baseText: `${stem}${end}`,
        posHint: 'verb',
        formId,
        formLabelVi,
        formLabelEn,
        confidence: baseConfidence + 1,
      });
    }
  }

  if (word.endsWith(`し${tChar}`) && word.length >= 2) {
    const stem = word.slice(0, -2);
    addCandidate(out, {
      baseText: `${stem}す`,
      posHint: 'verb',
      formId,
      formLabelVi,
      formLabelEn,
      confidence: baseConfidence + 1,
    });
    addCandidate(out, {
      baseText: `${stem}する`,
      posHint: 'verb',
      formId,
      formLabelVi,
      formLabelEn,
      confidence: baseConfidence + 2,
    });
  }

  if (word.endsWith(tChar) && word.length >= 2) {
    const stem = word.slice(0, -1);
    addCandidate(out, {
      baseText: `${stem}る`,
      posHint: 'verb',
      formId,
      formLabelVi,
      formLabelEn,
      confidence: baseConfidence,
    });
    if (stem === 'き' || stem === '来') {
      addCandidate(out, {
        baseText: stem === '来' ? '来る' : 'くる',
        posHint: 'verb',
        formId,
        formLabelVi,
        formLabelEn,
        confidence: baseConfidence,
      });
    }
  }
}

/**
 * Reverses Japanese verb & adjective conjugations (Romaji, Hiragana, Katakana, or Kanji+Kana)
 * back to candidate dictionary base forms with matched form metadata.
 */
export function deconjugateJapaneseQuery(rawQuery: string): DeconjugationCandidate[] {
  const normalized = normalizeRomajiOrJapaneseToHira(rawQuery);
  if (!normalized || normalized.length < 2) return [];

  const out = new Map<string, DeconjugationCandidate>();

  // 1. Progressive / Continuous (-ている / -てる / -ています / -ていた)
  const progSuffixes: Array<[string, boolean]> = [
    ['ていませんでした', true],
    ['でいませんでした', false],
    ['ていません', true],
    ['でいません', false],
    ['ていました', true],
    ['でいました', false],
    ['ています', true],
    ['でいます', false],
    ['ていなかった', true],
    ['でいなかった', false],
    ['ていない', true],
    ['でいない', false],
    ['ていた', true],
    ['でいた', false],
    ['ている', true],
    ['でいる', false],
    ['てる', true],
    ['でる', false],
  ];
  for (const [suf, isTe] of progSuffixes) {
    if (normalized.endsWith(suf) && normalized.length > suf.length) {
      const teWord = `${normalized.slice(0, -suf.length)}${isTe ? 'て' : 'で'}`;
      stripTaTeStem(
        teWord,
        true,
        'te',
        'Thể tiếp diễn (-ている)',
        'Continuous (-te iru)',
        95,
        out
      );
    }
  }

  // 2. Polite (-ます)
  const masuForms: Array<[string, string, string, string]> = [
    ['ませんでした', 'masu_neg_past', 'Phủ định quá khứ lịch sự (-ませんでした)', 'Polite past negative'],
    ['ません', 'masu_neg', 'Phủ định lịch sự (-ません)', 'Polite negative (-masen)'],
    ['ました', 'masu_past', 'Quá khứ lịch sự (-ました)', 'Polite past (-mashita)'],
    ['ましょう', 'volitional', 'Thể ý hướng lịch sự (-ましょう)', 'Polite volitional (-mashou)'],
    ['ます', 'masu', 'Thể lịch sự (-ます)', 'Polite (-masu)'],
  ];
  for (const [suf, id, vi, en] of masuForms) {
    if (normalized.endsWith(suf) && normalized.length > suf.length) {
      stripMasuStem(normalized.slice(0, -suf.length), id, vi, en, 96, out);
    }
  }

  // 3. Desiderative (-たい)
  const taiForms = ['たくなかった', 'たくない', 'たかった', 'たい'];
  for (const suf of taiForms) {
    if (normalized.endsWith(suf) && normalized.length > suf.length) {
      stripMasuStem(
        normalized.slice(0, -suf.length),
        'tai',
        'Thể mong muốn (-たい)',
        'Desiderative (-tai)',
        92,
        out
      );
    }
  }

  // 4. Causative-Passive / Causative / Passive / Potential
  const voiceForms: Array<[string, string, string, string, 'a' | 'e' | 'ichidan']> = [
    ['させられません', 'causative_passive', 'Sai khiến bị động (-させられる)', 'Causative-passive', 'ichidan'],
    ['させられない', 'causative_passive', 'Sai khiến bị động (-させられる)', 'Causative-passive', 'ichidan'],
    ['させられた', 'causative_passive', 'Sai khiến bị động (-させられる)', 'Causative-passive', 'ichidan'],
    ['させられる', 'causative_passive', 'Sai khiến bị động (-させられる)', 'Causative-passive', 'ichidan'],
    ['されません', 'causative_passive', 'Sai khiến / Bị động (-される)', 'Passive / Causative', 'a'],
    ['されない', 'causative_passive', 'Sai khiến / Bị động (-される)', 'Passive / Causative', 'a'],
    ['された', 'causative_passive', 'Sai khiến / Bị động (-される)', 'Passive / Causative', 'a'],
    ['される', 'causative_passive', 'Sai khiến / Bị động (-される)', 'Passive / Causative', 'a'],
    ['させません', 'causative', 'Thể sai khiến (-させる)', 'Causative (-saseru)', 'ichidan'],
    ['させない', 'causative', 'Thể sai khiến (-させる)', 'Causative (-saseru)', 'ichidan'],
    ['させた', 'causative', 'Thể sai khiến (-させる)', 'Causative (-saseru)', 'ichidan'],
    ['させる', 'causative', 'Thể sai khiến (-させる)', 'Causative (-saseru)', 'ichidan'],
    ['せません', 'causative', 'Thể sai khiến (-せる)', 'Causative (-seru)', 'a'],
    ['せない', 'causative', 'Thể sai khiến (-せる)', 'Causative (-seru)', 'a'],
    ['せた', 'causative', 'Thể sai khiến (-せる)', 'Causative (-seru)', 'a'],
    ['せる', 'causative', 'Thể sai khiến (-せる)', 'Causative (-seru)', 'a'],
    ['られません', 'passive', 'Bị động / Khả năng (-られる)', 'Passive / Potential', 'ichidan'],
    ['られない', 'passive', 'Bị động / Khả năng (-られる)', 'Passive / Potential', 'ichidan'],
    ['られた', 'passive', 'Bị động / Khả năng (-られる)', 'Passive / Potential', 'ichidan'],
    ['られる', 'passive', 'Bị động / Khả năng (-られる)', 'Passive / Potential', 'ichidan'],
    ['れません', 'passive', 'Thể bị động (-れる)', 'Passive (-reru)', 'a'],
    ['れない', 'passive', 'Thể bị động (-れる)', 'Passive (-reru)', 'a'],
    ['れた', 'passive', 'Thể bị động (-れる)', 'Passive (-reru)', 'a'],
    ['れる', 'passive', 'Thể bị động (-れる)', 'Passive (-reru)', 'a'],
  ];
  for (const [suf, id, vi, en, kind] of voiceForms) {
    if (normalized.endsWith(suf) && normalized.length > suf.length) {
      const stem = normalized.slice(0, -suf.length);
      if (kind === 'ichidan') {
        addCandidate(out, {
          baseText: `${stem}る`,
          posHint: 'verb',
          formId: id,
          formLabelVi: vi,
          formLabelEn: en,
          confidence: 88,
        });
        if (!stem || stem === 'し' || suf.startsWith('さ')) {
          addCandidate(out, {
            baseText: `${stem}する`,
            posHint: 'verb',
            formId: id,
            formLabelVi: vi,
            formLabelEn: en,
            confidence: 87,
          });
        }
      } else {
        stripNegativeStem(stem, id, vi, en, 88, out);
      }
    }
  }

  // Godan Potential (-える / -えない / -えた / -えます)
  const potentialEnds = ['えません', 'えます', 'えない', 'えた', 'える'];
  for (const suf of potentialEnds) {
    if (normalized.endsWith(suf) && normalized.length > suf.length) {
      // Check e-row + 'る'/'ない'/'た'/'ます'
      const stemWithERow = normalized.slice(0, -suf.length + 1);
      const last = stemWithERow.slice(-1);
      if (E_TO_U[last]) {
        addCandidate(out, {
          baseText: `${stemWithERow.slice(0, -1)}${E_TO_U[last]}`,
          posHint: 'verb',
          formId: 'potential',
          formLabelVi: 'Thể khả năng (-える)',
          formLabelEn: 'Potential',
          confidence: 85,
        });
      }
    }
  }

  // 5. Verb Negatives (-ない / -なかった / -ないで / -なければ / -ず)
  const naiForms: Array<[string, string, string, string]> = [
    ['なかったら', 'nai', 'Điều kiện phủ định (-なかったら)', 'Negative conditional'],
    ['なければ', 'nai', 'Điều kiện phủ định (-なければ)', 'Negative conditional'],
    ['なかった', 'nai', 'Quá khứ phủ định (-なかった)', 'Past negative (-nakatta)'],
    ['なくて', 'nai', 'Phủ định (-なくて)', 'Negative (-nakute)'],
    ['ないで', 'nai', 'Phủ định (-ないで)', 'Negative (-naide)'],
    ['ない', 'nai', 'Thể phủ định (-ない)', 'Negative (-nai)'],
  ];
  for (const [suf, id, vi, en] of naiForms) {
    if (normalized.endsWith(suf) && normalized.length > suf.length) {
      const stem = normalized.slice(0, -suf.length);
      // Skip adjective -くない here (handled cleanly below)
      if (!stem.endsWith('く')) {
        stripNegativeStem(stem, id, vi, en, 93, out);
      }
    }
  }

  // 6. I-adjective inflections (-くない / -かった / -くなかった / -くて / -ければ / -く)
  const iAdjForms: Array<[string, string, string, string]> = [
    ['くなかったら', 'tara', 'Tính từ điều kiện phủ định', 'Adj negative conditional'],
    ['くなかった', 'nai', 'Tính từ phủ định quá khứ (-くなかった)', 'Adj past negative'],
    ['くなければ', 'ba', 'Tính từ điều kiện phủ định', 'Adj negative conditional'],
    ['くない', 'nai', 'Tính từ phủ định (-くない)', 'Adj negative (-kunai)'],
    ['かったら', 'tara', 'Tính từ giả định (-かったら)', 'Adj conditional (-kattara)'],
    ['かった', 'ta', 'Tính từ quá khứ (-かった)', 'Adj past (-katta)'],
    ['くて', 'te', 'Tính từ nối (-くて)', 'Adj te-form (-kute)'],
    ['ければ', 'ba', 'Tính từ điều kiện (-ければ)', 'Adj conditional (-kereba)'],
    ['く', 'adverb', 'Trạng từ hóa (-く)', 'Adverbial (-ku)'],
  ];
  for (const [suf, id, vi, en] of iAdjForms) {
    if (normalized.endsWith(suf) && normalized.length > suf.length) {
      const stem = normalized.slice(0, -suf.length);
      if (stem === 'よ' || stem === '良') {
        addCandidate(out, {
          baseText: stem === '良' ? '良い' : 'いい',
          posHint: 'i-adj',
          formId: id,
          formLabelVi: vi,
          formLabelEn: en,
          confidence: 94,
        });
        addCandidate(out, {
          baseText: 'よい',
          posHint: 'i-adj',
          formId: id,
          formLabelVi: vi,
          formLabelEn: en,
          confidence: 92,
        });
      } else {
        addCandidate(out, {
          baseText: `${stem}い`,
          posHint: 'i-adj',
          formId: id,
          formLabelVi: vi,
          formLabelEn: en,
          confidence: 91,
        });
      }
    }
  }

  // 7. Na-adjective inflections (-じゃない / -だった / -でした / -だ / -です)
  const naAdjForms: Array<[string, string, string, string]> = [
    ['じゃなかった', 'nai', 'Tính từ -na phủ định quá khứ', 'Na-adj past negative'],
    ['ではなかった', 'nai', 'Tính từ -na phủ định quá khứ', 'Na-adj past negative'],
    ['じゃない', 'nai', 'Tính từ -na phủ định (-じゃない)', 'Na-adj negative'],
    ['ではない', 'nai', 'Tính từ -na phủ định (-ではない)', 'Na-adj negative'],
    ['だった', 'ta', 'Tính từ -na quá khứ (-だった)', 'Na-adj past (-datta)'],
    ['でした', 'ta', 'Tính từ -na quá khứ lịch sự (-でした)', 'Na-adj polite past'],
    ['です', 'masu', 'Thể lịch sự (-です)', 'Polite (-desu)'],
    ['だ', 'dict', 'Thể thông thường (-だ)', 'Plain (-da)'],
  ];
  for (const [suf, id, vi, en] of naAdjForms) {
    if (normalized.endsWith(suf) && normalized.length > suf.length) {
      addCandidate(out, {
        baseText: normalized.slice(0, -suf.length),
        posHint: 'na-adj',
        formId: id,
        formLabelVi: vi,
        formLabelEn: en,
        confidence: 82,
      });
    }
  }

  // 8. Conditional (-たら / -だら)
  if ((normalized.endsWith('たら') || normalized.endsWith('だら')) && normalized.length >= 3) {
    const asTa = normalized.slice(0, -1); // remove ら -> ends with た / だ
    stripTaTeStem(asTa, false, 'tara', 'Thể giả định (-たら)', 'Conditional (-tara)', 90, out);
  }

  // 9. Past (-た / -だ) & Te-form (-て / -で)
  if (normalized.endsWith('た') || normalized.endsWith('だ')) {
    stripTaTeStem(normalized, false, 'ta', 'Thể quá khứ (-た)', 'Past (-ta)', 91, out);
  }
  if (normalized.endsWith('て') || normalized.endsWith('で')) {
    stripTaTeStem(normalized, true, 'te', 'Thể nối / Yêu cầu (-て)', 'Te-form (-te)', 91, out);
  }

  // 10. Conditional (-ば)
  if (normalized.endsWith('ば') && normalized.length >= 3) {
    const pre = normalized.slice(0, -1);
    if (pre.endsWith('れ') && pre.length >= 2) {
      addCandidate(out, {
        baseText: `${pre.slice(0, -1)}る`,
        posHint: 'verb',
        formId: 'ba',
        formLabelVi: 'Thể điều kiện (-ば)',
        formLabelEn: 'Conditional (-ba)',
        confidence: 87,
      });
    }
    if (pre === 'すれ' || pre.endsWith('すれ')) {
      addCandidate(out, {
        baseText: `${pre.slice(0, -2)}する`,
        posHint: 'verb',
        formId: 'ba',
        formLabelVi: 'Thể điều kiện (-ば)',
        formLabelEn: 'Conditional (-ba)',
        confidence: 89,
      });
    }
    const last = pre.slice(-1);
    if (E_TO_U[last]) {
      addCandidate(out, {
        baseText: `${pre.slice(0, -1)}${E_TO_U[last]}`,
        posHint: 'verb',
        formId: 'ba',
        formLabelVi: 'Thể điều kiện (-ば)',
        formLabelEn: 'Conditional (-ba)',
        confidence: 88,
      });
    }
  }

  // 11. Volitional (-よう / -おう)
  if (normalized.endsWith('よう') && normalized.length >= 3) {
    const stem = normalized.slice(0, -2);
    if (stem === 'し' || stem.endsWith('し')) {
      addCandidate(out, {
        baseText: `${stem.slice(0, -1)}する`,
        posHint: 'verb',
        formId: 'volitional',
        formLabelVi: 'Thể ý hướng (-よう)',
        formLabelEn: 'Volitional (-you)',
        confidence: 89,
      });
    }
    if (stem === 'こ' || stem === '来') {
      addCandidate(out, {
        baseText: stem === '来' ? '来る' : 'くる',
        posHint: 'verb',
        formId: 'volitional',
        formLabelVi: 'Thể ý hướng (-よう)',
        formLabelEn: 'Volitional (-you)',
        confidence: 88,
      });
    }
    addCandidate(out, {
      baseText: `${stem}る`,
      posHint: 'verb',
      formId: 'volitional',
      formLabelVi: 'Thể ý hướng (-よう)',
      formLabelEn: 'Volitional (-you)',
      confidence: 86,
    });
  } else if (normalized.endsWith('う') && normalized.length >= 3) {
    const pre = normalized.slice(0, -1);
    const last = pre.slice(-1);
    if (O_TO_U[last]) {
      addCandidate(out, {
        baseText: `${pre.slice(0, -1)}${O_TO_U[last]}`,
        posHint: 'verb',
        formId: 'volitional',
        formLabelVi: 'Thể ý hướng (-おう)',
        formLabelEn: 'Volitional (-ou)',
        confidence: 84,
      });
    }
  }

  // 12. Prohibitive (辞書形 + な, e.g., いくな, たべるな)
  if (normalized.endsWith('な') && normalized.length >= 3) {
    const stem = normalized.slice(0, -1);
    const last = stem.slice(-1);
    if (U_ROW_CHARS.has(last)) {
      addCandidate(out, {
        baseText: stem,
        posHint: 'verb',
        formId: 'prohibitive',
        formLabelVi: 'Thể cấm chỉ (-な)',
        formLabelEn: 'Prohibitive (-na)',
        confidence: 83,
      });
    }
  }

  // 13. Imperative (-ろ / -え)
  if (normalized.endsWith('ろ') && normalized.length >= 2) {
    addCandidate(out, {
      baseText: `${normalized.slice(0, -1)}る`,
      posHint: 'verb',
      formId: 'imperative',
      formLabelVi: 'Thể mệnh lệnh (-ろ)',
      formLabelEn: 'Imperative (-ro)',
      confidence: 80,
    });
  } else if (normalized.length >= 2) {
    const last = normalized.slice(-1);
    if (E_TO_U[last]) {
      addCandidate(out, {
        baseText: `${normalized.slice(0, -1)}${E_TO_U[last]}`,
        posHint: 'verb',
        formId: 'imperative',
        formLabelVi: 'Thể mệnh lệnh',
        formLabelEn: 'Imperative',
        confidence: 76,
      });
    }
  }

  return Array.from(out.values()).sort((a, b) => b.confidence - a.confidence);
}

// ============================================================================
// CONJUGATION TABLE GENERATOR
// ============================================================================

function parsePosTagToClass(
  rawTags: string[],
  word: string,
  readingHira: string
): { cls: VerbAdjectiveClass | null; ambiguous: boolean } {
  const tags = rawTags.map((t) => String(t || '').toLowerCase());
  const joined = tags.join(' | ');

  if (joined.includes('iku/yuku')) {
    return { cls: 'v5k-s', ambiguous: false };
  }
  if (joined.includes('suru verb') || joined.includes('động từ する')) {
    return { cls: 'vs', ambiguous: false };
  }
  if (joined.includes('kuru verb')) {
    return { cls: 'vk', ambiguous: false };
  }
  if (joined.includes('ichidan') || joined.includes('động từ nhóm ii')) {
    return { cls: 'v1', ambiguous: false };
  }
  if (joined.includes('godan') || joined.includes('động từ nhóm i')) {
    const lastChar = readingHira.slice(-1);
    if (word === '行く' || readingHira === 'いく') {
      return { cls: 'v5k-s', ambiguous: false };
    }
    if (lastChar in GODAN_TABLE) {
      return {
        cls: GODAN_TABLE[lastChar as keyof typeof GODAN_TABLE].cls,
        ambiguous: false,
      };
    }
  }
  if (joined.includes('i-adjective') || joined.includes('keiyoushi') || joined.includes('tính từ -i')) {
    return { cls: 'adj-i', ambiguous: false };
  }
  if (joined.includes('na-adjective') || joined.includes('keiyodoshi') || joined.includes('tính từ -na')) {
    return { cls: 'adj-na', ambiguous: false };
  }

  // Fallback inference when POS tags are generic or absent (e.g. local-only entries)
  const hasVerbTag = joined.includes('verb') || joined.includes('động từ');
  const hasNounTag = joined.includes('noun') || joined.includes('danh từ');

  if (word === 'する' || readingHira === 'する' || word.endsWith('する')) {
    return { cls: 'vs', ambiguous: false };
  }
  if (word === '来る' || readingHira === 'くる') {
    return { cls: 'vk', ambiguous: false };
  }
  if (word === '行く' || readingHira === 'いく') {
    return { cls: 'v5k-s', ambiguous: false };
  }

  if (hasVerbTag) {
    const last = readingHira.slice(-1);
    if (last === 'る' && readingHira.length >= 2) {
      const prev = readingHira.slice(-2, -1);
      const isIOrE = /[いきぎしじちぢにひびぴみりえけげせぜてでねへべぺめれ]/.test(prev);
      return { cls: isIOrE ? 'v1' : 'v5r', ambiguous: isIOrE };
    }
    if (last in GODAN_TABLE) {
      return { cls: GODAN_TABLE[last as keyof typeof GODAN_TABLE].cls, ambiguous: false };
    }
  }

  // Do not invent conjugations for nouns unless explicitly tagged as Suru verb / Na-adj
  if (hasNounTag) {
    return { cls: null, ambiguous: false };
  }

  // If no POS tags at all (pure local word), inspect safe morphological cues:
  if (tags.length === 0) {
    const last = readingHira.slice(-1);
    if (last === 'い' && (word.endsWith('い') || word === 'いい' || word === '良い')) {
      return { cls: 'adj-i', ambiguous: true };
    }
    if (last === 'る' && readingHira.length >= 2) {
      const prev = readingHira.slice(-2, -1);
      const isIOrE = /[いきぎしじちぢにひびぴみりえけげせぜてでねへべぺめれ]/.test(prev);
      return { cls: isIOrE ? 'v1' : 'v5r', ambiguous: true };
    }
    if (last in GODAN_TABLE && word.endsWith(last)) {
      return { cls: GODAN_TABLE[last as keyof typeof GODAN_TABLE].cls, ambiguous: false };
    }
  }

  return { cls: null, ambiguous: false };
}

function makeRow(
  id: string,
  labelVi: string,
  labelEn: string,
  patternHint: string,
  surface: string,
  kana: string,
  tier: 'core' | 'extended'
): ConjugationRow {
  return {
    id,
    labelVi,
    labelEn,
    patternHint,
    surface,
    kana,
    romaji: kanaToRomaji(kana),
    tier,
  };
}

export function generateConjugationTable(
  word: string,
  reading: string,
  rawPosList: string[],
  overrideGroup: ConjugationGroupOverride = 'auto'
): ConjugationTableResult | null {
  const cleanWord = word.trim();
  const readingHira = katakanaToHiragana((reading || cleanWord).trim());
  if (!cleanWord || !readingHira) return null;

  let detected = parsePosTagToClass(rawPosList, cleanWord, readingHira);

  if (overrideGroup !== 'auto') {
    if (overrideGroup === 'v1') {
      detected = { cls: 'v1', ambiguous: detected.ambiguous };
    } else if (overrideGroup === 'v5') {
      const last = readingHira.slice(-1);
      if (cleanWord === '行く' || readingHira === 'いく') {
        detected = { cls: 'v5k-s', ambiguous: false };
      } else if (last in GODAN_TABLE) {
        detected = {
          cls: GODAN_TABLE[last as keyof typeof GODAN_TABLE].cls,
          ambiguous: detected.ambiguous,
        };
      }
    } else if (overrideGroup === 'vs') {
      detected = { cls: 'vs', ambiguous: false };
    } else if (overrideGroup === 'adj-i') {
      detected = { cls: 'adj-i', ambiguous: false };
    } else if (overrideGroup === 'adj-na') {
      detected = { cls: 'adj-na', ambiguous: false };
    }
  }

  if (!detected.cls) return null;

  const cls = detected.cls;
  const rows: ConjugationRow[] = [];

  // 1. SURU VERB (including nouns tagged "Suru verb" -> attach する if missing)
  if (cls === 'vs') {
    const baseStemW = cleanWord.endsWith('する') ? cleanWord.slice(0, -2) : cleanWord;
    const baseStemR = readingHira.endsWith('する') ? readingHira.slice(0, -2) : readingHira;
    const w = (s: string) => `${baseStemW}${s}`;
    const k = (s: string) => `${baseStemR}${s}`;

    rows.push(
      makeRow('dict', 'Thể từ điển', 'Dictionary', '~する', w('する'), k('する'), 'core'),
      makeRow('masu', 'Thể lịch sự', 'Polite (~masu)', '~します', w('します'), k('します'), 'core'),
      makeRow('nai', 'Thể phủ định', 'Negative (~nai)', '~しない', w('しない'), k('しない'), 'core'),
      makeRow('ta', 'Thể quá khứ', 'Past (~ta)', '~した', w('した'), k('した'), 'core'),
      makeRow('te', 'Thể nối / Yêu cầu', 'Te-form (~te)', '~して', w('して'), k('して'), 'core'),
      makeRow('potential', 'Thể khả năng', 'Potential', '~できる', w('できる'), k('できる'), 'core'),
      makeRow('ba', 'Thể điều kiện (~ば)', 'Conditional (~ba)', '~すれば', w('すれば'), k('すれば'), 'extended'),
      makeRow('tara', 'Thể giả định (~たら)', 'Conditional (~tara)', '~したら', w('したら'), k('したら'), 'extended'),
      makeRow('volitional', 'Thể ý hướng', 'Volitional', '~しよう', w('しよう'), k('しよう'), 'extended'),
      makeRow('tai', 'Thể mong muốn', 'Desiderative', '~したい', w('したい'), k('したい'), 'extended'),
      makeRow('passive', 'Thể bị động', 'Passive', '~される', w('される'), k('される'), 'extended'),
      makeRow('causative', 'Thể sai khiến', 'Causative', '~させる', w('させる'), k('させる'), 'extended'),
      makeRow('imperative', 'Thể mệnh lệnh', 'Imperative', '~しろ', w('しろ'), k('しろ'), 'extended'),
      makeRow('prohibitive', 'Thể cấm chỉ', 'Prohibitive', '~するな', w('するな'), k('するな'), 'extended')
    );

    return {
      wordClass: 'vs',
      classLabelVi: 'Động từ する (Nhóm III)',
      classLabelEn: 'Suru verb (Group III)',
      isAmbiguousVerb: false,
      rows,
    };
  }

  // 2. KURU VERB
  if (cls === 'vk') {
    const stemW = cleanWord.endsWith('来る')
      ? cleanWord.slice(0, -2)
      : cleanWord.endsWith('くる')
      ? cleanWord.slice(0, -2)
      : '';
    const stemR = readingHira.endsWith('くる') ? readingHira.slice(0, -2) : '';
    const hasKanjiKu = cleanWord.endsWith('来る');
    const w = (kanjiPrefix: string, kanaSuffix: string) =>
      hasKanjiKu ? `${stemW}${kanjiPrefix}${kanaSuffix}` : `${stemR}${kanaSuffix}`;
    const k = (kanaFull: string) => `${stemR}${kanaFull}`;

    rows.push(
      makeRow('dict', 'Thể từ điển', 'Dictionary', 'くる', w('来', 'る'), k('くる'), 'core'),
      makeRow('masu', 'Thể lịch sự', 'Polite (~masu)', 'きます', w('来', 'ます'), k('きます'), 'core'),
      makeRow('nai', 'Thể phủ định', 'Negative (~nai)', 'こない', w('来', 'ない'), k('こない'), 'core'),
      makeRow('ta', 'Thể quá khứ', 'Past (~ta)', 'きた', w('来', 'た'), k('きた'), 'core'),
      makeRow('te', 'Thể nối / Yêu cầu', 'Te-form (~te)', 'きて', w('来', 'て'), k('きて'), 'core'),
      makeRow('potential', 'Thể khả năng', 'Potential', 'こられる', w('来', 'られる'), k('こられる'), 'core'),
      makeRow('ba', 'Thể điều kiện (~ば)', 'Conditional (~ba)', 'くれば', w('来', 'れば'), k('くれば'), 'extended'),
      makeRow('tara', 'Thể giả định (~たら)', 'Conditional (~tara)', 'きたら', w('来', 'たら'), k('きたら'), 'extended'),
      makeRow('volitional', 'Thể ý hướng', 'Volitional', 'こよう', w('来', 'よう'), k('こよう'), 'extended'),
      makeRow('tai', 'Thể mong muốn', 'Desiderative', 'きたい', w('来', 'たい'), k('きたい'), 'extended'),
      makeRow('passive', 'Thể bị động', 'Passive', 'こられる', w('来', 'られる'), k('こられる'), 'extended'),
      makeRow('causative', 'Thể sai khiến', 'Causative', 'こさせる', w('来', 'させる'), k('こさせる'), 'extended'),
      makeRow('imperative', 'Thể mệnh lệnh', 'Imperative', 'こい', w('来', 'い'), k('こい'), 'extended'),
      makeRow('prohibitive', 'Thể cấm chỉ', 'Prohibitive', 'くるな', w('来', 'るな'), k('くるな'), 'extended')
    );

    return {
      wordClass: 'vk',
      classLabelVi: 'Động từ 来る (Nhóm III)',
      classLabelEn: 'Kuru verb (Group III)',
      isAmbiguousVerb: false,
      rows,
    };
  }

  // 3. ICHIDAN VERB (Group II)
  if (cls === 'v1') {
    const stemW = cleanWord.endsWith('る') ? cleanWord.slice(0, -1) : cleanWord;
    const stemR = readingHira.endsWith('る') ? readingHira.slice(0, -1) : readingHira;
    const w = (s: string) => `${stemW}${s}`;
    const k = (s: string) => `${stemR}${s}`;

    rows.push(
      makeRow('dict', 'Thể từ điển', 'Dictionary', '~る', w('る'), k('る'), 'core'),
      makeRow('masu', 'Thể lịch sự', 'Polite (~masu)', '~ます', w('ます'), k('ます'), 'core'),
      makeRow('nai', 'Thể phủ định', 'Negative (~nai)', '~ない', w('ない'), k('ない'), 'core'),
      makeRow('ta', 'Thể quá khứ', 'Past (~ta)', '~た', w('た'), k('た'), 'core'),
      makeRow('te', 'Thể nối / Yêu cầu', 'Te-form (~te)', '~て', w('て'), k('て'), 'core'),
      makeRow('potential', 'Thể khả năng', 'Potential', '~られる', w('られる'), k('られる'), 'core'),
      makeRow('ba', 'Thể điều kiện (~ば)', 'Conditional (~ba)', '~れば', w('れば'), k('れば'), 'extended'),
      makeRow('tara', 'Thể giả định (~たら)', 'Conditional (~tara)', '~たら', w('たら'), k('たら'), 'extended'),
      makeRow('volitional', 'Thể ý hướng', 'Volitional', '~よう', w('よう'), k('よう'), 'extended'),
      makeRow('tai', 'Thể mong muốn', 'Desiderative', '~たい', w('たい'), k('たい'), 'extended'),
      makeRow('passive', 'Thể bị động', 'Passive', '~られる', w('られる'), k('られる'), 'extended'),
      makeRow('causative', 'Thể sai khiến', 'Causative', '~させる', w('させる'), k('させる'), 'extended'),
      makeRow('imperative', 'Thể mệnh lệnh', 'Imperative', '~ろ', w('ろ'), k('ろ'), 'extended'),
      makeRow('prohibitive', 'Thể cấm chỉ', 'Prohibitive', '~るな', w('るな'), k('るな'), 'extended')
    );

    return {
      wordClass: 'v1',
      classLabelVi: 'Động từ nhóm II (Ichidan)',
      classLabelEn: 'Ichidan verb (Group II)',
      isAmbiguousVerb: detected.ambiguous,
      rows,
    };
  }

  // 4. GODAN VERB (Group I + special 行く)
  if (cls.startsWith('v5')) {
    const lastR = readingHira.slice(-1) as keyof typeof GODAN_TABLE;
    const rule = GODAN_TABLE[lastR];
    if (rule) {
      const isSpecialIku = cls === 'v5k-s';
      const taEnding = isSpecialIku ? 'った' : rule.ta;
      const teEnding = isSpecialIku ? 'って' : rule.te;
      const stemW = cleanWord.endsWith(lastR) ? cleanWord.slice(0, -1) : cleanWord;
      const stemR = readingHira.slice(0, -1);
      const w = (s: string) => `${stemW}${s}`;
      const k = (s: string) => `${stemR}${s}`;

      rows.push(
        makeRow('dict', 'Thể từ điển', 'Dictionary', `~${rule.u}`, w(rule.u), k(rule.u), 'core'),
        makeRow('masu', 'Thể lịch sự', 'Polite (~masu)', `~${rule.i}ます`, w(`${rule.i}ます`), k(`${rule.i}ます`), 'core'),
        makeRow('nai', 'Thể phủ định', 'Negative (~nai)', `~${rule.a}ない`, w(`${rule.a}ない`), k(`${rule.a}ない`), 'core'),
        makeRow('ta', 'Thể quá khứ', 'Past (~ta)', `~${taEnding}`, w(taEnding), k(taEnding), 'core'),
        makeRow('te', 'Thể nối / Yêu cầu', 'Te-form (~te)', `~${teEnding}`, w(teEnding), k(teEnding), 'core'),
        makeRow('potential', 'Thể khả năng', 'Potential', `~${rule.e}る`, w(`${rule.e}る`), k(`${rule.e}る`), 'core'),
        makeRow('ba', 'Thể điều kiện (~ば)', 'Conditional (~ba)', `~${rule.e}ば`, w(`${rule.e}ば`), k(`${rule.e}ば`), 'extended'),
        makeRow('tara', 'Thể giả định (~たら)', 'Conditional (~tara)', `~${taEnding}ら`, w(`${taEnding}ら`), k(`${taEnding}ら`), 'extended'),
        makeRow('volitional', 'Thể ý hướng', 'Volitional', `~${rule.o}う`, w(`${rule.o}う`), k(`${rule.o}う`), 'extended'),
        makeRow('tai', 'Thể mong muốn', 'Desiderative', `~${rule.i}たい`, w(`${rule.i}たい`), k(`${rule.i}たい`), 'extended'),
        makeRow('passive', 'Thể bị động', 'Passive', `~${rule.a}れる`, w(`${rule.a}れる`), k(`${rule.a}れる`), 'extended'),
        makeRow('causative', 'Thể sai khiến', 'Causative', `~${rule.a}せる`, w(`${rule.a}せる`), k(`${rule.a}せる`), 'extended'),
        makeRow('imperative', 'Thể mệnh lệnh', 'Imperative', `~${rule.e}`, w(rule.e), k(rule.e), 'extended'),
        makeRow('prohibitive', 'Thể cấm chỉ', 'Prohibitive', `~${rule.u}な`, w(`${rule.u}な`), k(`${rule.u}な`), 'extended')
      );

      return {
        wordClass: cls,
        classLabelVi: isSpecialIku
          ? 'Động từ nhóm I (Đặc biệt 行く)'
          : 'Động từ nhóm I (Godan)',
        classLabelEn: isSpecialIku
          ? 'Godan verb (Iku special)'
          : 'Godan verb (Group I)',
        isAmbiguousVerb: detected.ambiguous,
        rows,
      };
    }
  }

  // 5. I-ADJECTIVE (including いい / よい)
  if (cls === 'adj-i') {
    const isIi = cleanWord === 'いい' || cleanWord === '良い' || readingHira === 'いい' || readingHira === 'よい';
    if (isIi) {
      const baseW = cleanWord === '良い' ? '良' : 'よ';
      const w = (s: string) => (cleanWord === 'いい' ? `よ${s}` : `${baseW}${s}`);
      const k = (s: string) => `よ${s}`;
      rows.push(
        makeRow('dict', 'Thể từ điển', 'Dictionary', 'いい / 良い', cleanWord, readingHira, 'core'),
        makeRow('masu', 'Thể lịch sự', 'Polite (~desu)', '~いです', `${cleanWord}です`, `${readingHira}です`, 'core'),
        makeRow('nai', 'Thể phủ định', 'Negative (~kunai)', 'よくない', w('くない'), k('くない'), 'core'),
        makeRow('ta', 'Thể quá khứ', 'Past (~katta)', 'よかった', w('かった'), k('かった'), 'core'),
        makeRow('te', 'Thể nối (-くて)', 'Te-form (~kute)', 'よくて', w('くて'), k('くて'), 'core'),
        makeRow('adverb', 'Trạng từ (-く)', 'Adverbial (~ku)', 'よく', w('く'), k('く'), 'core'),
        makeRow('ba', 'Thể điều kiện (~ば)', 'Conditional (~ba)', 'よければ', w('ければ'), k('ければ'), 'extended'),
        makeRow('tara', 'Thể giả định (~たら)', 'Conditional (~tara)', 'よかったら', w('かったら'), k('かったら'), 'extended'),
        makeRow('neg_past', 'Phủ định quá khứ', 'Past negative', 'よくなかった', w('くなかった'), k('くなかった'), 'extended'),
        makeRow('noun_sa', 'Danh từ hóa (-さ)', 'Nominalized (-sa)', 'よさ', w('さ'), k('さ'), 'extended')
      );
    } else {
      const stemW = cleanWord.endsWith('い') ? cleanWord.slice(0, -1) : cleanWord;
      const stemR = readingHira.endsWith('い') ? readingHira.slice(0, -1) : readingHira;
      const w = (s: string) => `${stemW}${s}`;
      const k = (s: string) => `${stemR}${s}`;

      rows.push(
        makeRow('dict', 'Thể từ điển', 'Dictionary', '~い', w('い'), k('い'), 'core'),
        makeRow('masu', 'Thể lịch sự', 'Polite (~desu)', '~いです', w('いです'), k('いです'), 'core'),
        makeRow('nai', 'Thể phủ định', 'Negative (~kunai)', '~くない', w('くない'), k('くない'), 'core'),
        makeRow('ta', 'Thể quá khứ', 'Past (~katta)', '~かった', w('かった'), k('かった'), 'core'),
        makeRow('te', 'Thể nối (-くて)', 'Te-form (~kute)', '~くて', w('くて'), k('くて'), 'core'),
        makeRow('adverb', 'Trạng từ (-く)', 'Adverbial (~ku)', '~く', w('く'), k('く'), 'core'),
        makeRow('ba', 'Thể điều kiện (~ば)', 'Conditional (~ba)', '~ければ', w('ければ'), k('ければ'), 'extended'),
        makeRow('tara', 'Thể giả định (~たら)', 'Conditional (~tara)', '~かったら', w('かったら'), k('かったら'), 'extended'),
        makeRow('neg_past', 'Phủ định quá khứ', 'Past negative', '~くなかった', w('くなかった'), k('くなかった'), 'extended'),
        makeRow('noun_sa', 'Danh từ hóa (-さ)', 'Nominalized (-sa)', '~さ', w('さ'), k('さ'), 'extended')
      );
    }

    return {
      wordClass: 'adj-i',
      classLabelVi: 'Tính từ đuôi -i (形容詞)',
      classLabelEn: 'I-adjective (Keiyoushi)',
      isAmbiguousVerb: false,
      rows,
    };
  }

  // 6. NA-ADJECTIVE
  if (cls === 'adj-na') {
    const stemW = cleanWord.endsWith('な') ? cleanWord.slice(0, -1) : cleanWord;
    const stemR = readingHira.endsWith('な') ? readingHira.slice(0, -1) : readingHira;
    const w = (s: string) => `${stemW}${s}`;
    const k = (s: string) => `${stemR}${s}`;

    rows.push(
      makeRow('dict', 'Thể thông thường', 'Plain (~da)', '~だ / ~な', w('だ'), k('だ'), 'core'),
      makeRow('masu', 'Thể lịch sự', 'Polite (~desu)', '~です', w('です'), k('です'), 'core'),
      makeRow('nai', 'Thể phủ định', 'Negative (~janai)', '~じゃない', w('じゃない'), k('じゃない'), 'core'),
      makeRow('ta', 'Thể quá khứ', 'Past (~datta)', '~だった', w('だった'), k('だった'), 'core'),
      makeRow('te', 'Thể nối (-で)', 'Te-form (~de)', '~で', w('で'), k('で'), 'core'),
      makeRow('adverb', 'Trạng từ (-に)', 'Adverbial (~ni)', '~に', w('に'), k('に'), 'core'),
      makeRow('ba', 'Thể điều kiện (~なら)', 'Conditional (~nara)', '~なら', w('なら'), k('なら'), 'extended'),
      makeRow('tara', 'Thể giả định (~だったら)', 'Conditional (~dattara)', '~だったら', w('だったら'), k('だったら'), 'extended'),
      makeRow('neg_past', 'Phủ định quá khứ', 'Past negative', '~じゃなかった', w('じゃなかった'), k('じゃなかった'), 'extended'),
      makeRow('noun_sa', 'Bổ nghĩa danh từ', 'Noun modifier (~na)', '~な', w('な'), k('な'), 'extended')
    );

    return {
      wordClass: 'adj-na',
      classLabelVi: 'Tính từ đuôi -na (形容動詞)',
      classLabelEn: 'Na-adjective (Keiyodoshi)',
      isAmbiguousVerb: false,
      rows,
    };
  }

  return null;
}
