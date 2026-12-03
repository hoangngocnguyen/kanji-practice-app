import {
  KanjiPhonologyAnalysis,
  OnKunUsageTip,
  PhoneticConfidence,
  PhoneticRuleCategory,
  PhoneticRuleMatch,
} from '../types/kanjiDecoder';

const KATAKANA_DIGRAPHS: Record<string, string> = {
  キャ: 'kya', キュ: 'kyu', キョ: 'kyo',
  ギャ: 'gya', ギュ: 'gyu', ギョ: 'gyo',
  シャ: 'sha', シュ: 'shu', ショ: 'sho',
  ジャ: 'ja', ジュ: 'ju', ジョ: 'jo',
  チャ: 'cha', チュ: 'chu', チョ: 'cho',
  ヂャ: 'ja', ヂュ: 'ju', ヂョ: 'jo',
  ニャ: 'nya', ニュ: 'nyu', ニョ: 'nyo',
  ヒャ: 'hya', ヒュ: 'hyu', ヒョ: 'hyo',
  ビャ: 'bya', ビュ: 'byu', ビョ: 'byo',
  ピャ: 'pya', ピュ: 'pyu', ピョ: 'pyo',
  ミャ: 'mya', ミュ: 'myu', ミョ: 'myo',
  リャ: 'rya', リュ: 'ryu', リョ: 'ryo',
};

const KATAKANA_SINGLE: Record<string, string> = {
  ア: 'a', イ: 'i', ウ: 'u', エ: 'e', オ: 'o',
  カ: 'ka', キ: 'ki', ク: 'ku', ケ: 'ke', コ: 'ko',
  ガ: 'ga', ギ: 'gi', グ: 'gu', ゲ: 'ge', ゴ: 'go',
  サ: 'sa', シ: 'shi', ス: 'su', セ: 'se', ソ: 'so',
  ザ: 'za', ジ: 'ji', ズ: 'zu', ゼ: 'ze', ゾ: 'zo',
  タ: 'ta', チ: 'chi', ツ: 'tsu', テ: 'te', ト: 'to',
  ダ: 'da', ヂ: 'ji', ヅ: 'zu', デ: 'de', ド: 'do',
  ナ: 'na', ニ: 'ni', ヌ: 'nu', ネ: 'ne', ノ: 'no',
  ハ: 'ha', ヒ: 'hi', フ: 'fu', ヘ: 'he', ホ: 'ho',
  バ: 'ba', ビ: 'bi', ブ: 'bu', ベ: 'be', ボ: 'bo',
  パ: 'pa', ピ: 'pi', プ: 'pu', ペ: 'pe', ポ: 'po',
  マ: 'ma', ミ: 'mi', ム: 'mu', メ: 'me', モ: 'mo',
  ヤ: 'ya', ユ: 'yu', ヨ: 'yo',
  ラ: 'ra', リ: 'ri', ル: 'ru', レ: 're', ロ: 'ro',
  ワ: 'wa', ヲ: 'o', ン: 'n',
  ァ: 'a', ィ: 'i', ゥ: 'u', ェ: 'e', ォ: 'o',
};

export function katakanaToRomaji(raw: string): string {
  const clean = (raw || '')
    .replace(/[\u3041-\u3096]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) + 0x60))
    .replace(/[\s・\-().]/g, '')
    .trim();
  let out = '';
  let i = 0;
  while (i < clean.length) {
    const pair = clean.slice(i, i + 2);
    if (KATAKANA_DIGRAPHS[pair]) {
      out += KATAKANA_DIGRAPHS[pair];
      i += 2;
      continue;
    }
    const ch = clean[i];
    if (ch === 'ー') {
      const lastChar = out.slice(-1);
      if ('aiueo'.includes(lastChar)) {
        out += lastChar === 'o' ? 'u' : lastChar;
      }
      i += 1;
      continue;
    }
    if (ch === 'ッ') {
      const nextRomaji = KATAKANA_SINGLE[clean[i + 1]] || '';
      if (nextRomaji) out += nextRomaji[0];
      i += 1;
      continue;
    }
    if (KATAKANA_SINGLE[ch]) {
      out += KATAKANA_SINGLE[ch];
    } else {
      out += ch.toLowerCase();
    }
    i += 1;
  }
  return out;
}

interface ParsedHanViet {
  rawUpper: string;
  plain: string;
  onset: string;
  coda: 'c' | 'ch' | 't' | 'p' | 'm' | 'n' | 'ng' | 'nh' | 'open';
  isNhapThanh: boolean;
}

function stripVietnameseTonesPreserveĐ(str: string): string {
  return str
    .replace(/[àáảãạ]/g, 'a')
    .replace(/[ằắẳẵặ]/g, 'ă')
    .replace(/[ầấẩẫậ]/g, 'â')
    .replace(/[èéẻẽẹ]/g, 'e')
    .replace(/[ềếểễệ]/g, 'ê')
    .replace(/[ìíỉĩị]/g, 'i')
    .replace(/[òóỏõọ]/g, 'o')
    .replace(/[ồốổỗộ]/g, 'ô')
    .replace(/[ờớởỡợ]/g, 'ơ')
    .replace(/[ùúủũụ]/g, 'u')
    .replace(/[ừứửữự]/g, 'ư')
    .replace(/[ỳýỷỹỵ]/g, 'y');
}

function toAsciiForPattern(str: string): string {
  return stripVietnameseTonesPreserveĐ(str.toLowerCase())
    .replace(/[ăâ]/g, 'a')
    .replace(/ê/g, 'e')
    .replace(/[ôơ]/g, 'o')
    .replace(/ư/g, 'u')
    .replace(/đ/g, 'd');
}

export function parseHanVietSyllable(token: string): ParsedHanViet {
  const clean = (token || '').trim();
  const plain = toAsciiForPattern(clean).replace(/[^a-z]/g, '');
  const preservedĐ = stripVietnameseTonesPreserveĐ(clean.toLowerCase());

  const onsets = ['ngh', 'ng', 'nh', 'ch', 'tr', 'th', 'ph', 'kh', 'gh', 'gi', 'qu'];
  let onset = '';
  for (const o of onsets) {
    if (plain.startsWith(o)) {
      onset = o;
      break;
    }
  }
  if (!onset && plain.length > 0 && !'aeiouy'.includes(plain[0])) {
    onset = preservedĐ.startsWith('đ') ? 'đ' : plain[0];
  } else if (onset === '' && preservedĐ.startsWith('đ')) {
    onset = 'đ';
  }

  let coda: ParsedHanViet['coda'] = 'open';
  if (plain.endsWith('ch')) coda = 'ch';
  else if (plain.endsWith('nh')) coda = 'nh';
  else if (plain.endsWith('ng')) coda = 'ng';
  else if (plain.endsWith('c')) coda = 'c';
  else if (plain.endsWith('t')) coda = 't';
  else if (plain.endsWith('p')) coda = 'p';
  else if (plain.endsWith('m')) coda = 'm';
  else if (plain.endsWith('n')) coda = 'n';

  return {
    rawUpper: clean.toUpperCase(),
    plain,
    onset,
    coda,
    isNhapThanh: coda === 'c' || coda === 'ch' || coda === 't' || coda === 'p',
  };
}

function getRomajiOnsetGroup(romaji: string): string {
  if (romaji.startsWith('sh') || romaji.startsWith('ch') || romaji.startsWith('j')) return 'palatal_sibilant';
  if (romaji.startsWith('ts')) return 'dental_ts';
  if (romaji.startsWith('k') || romaji.startsWith('g')) return 'velar';
  if (romaji.startsWith('s') || romaji.startsWith('z')) return 'sibilant';
  if (romaji.startsWith('t') || romaji.startsWith('d')) return 'dental';
  if (romaji.startsWith('h') || romaji.startsWith('f') || romaji.startsWith('b') || romaji.startsWith('p') || romaji.startsWith('m')) return 'labial';
  if (romaji.startsWith('n')) return 'nasal_n';
  if (romaji.startsWith('r')) return 'liquid';
  if (romaji.startsWith('y') || romaji.startsWith('w') || 'aiueo'.includes(romaji[0] || '')) return 'glide_vowel';
  return 'other';
}

function isOnsetCompatible(hvOnset: string, romajiOnset: string): boolean {
  const map: Record<string, string[]> = {
    '': ['glide_vowel', 'velar', 'nasal_n'],
    c: ['velar', 'sibilant'],
    k: ['velar', 'sibilant'],
    kh: ['velar'],
    qu: ['velar'],
    h: ['velar', 'labial', 'glide_vowel'],
    ng: ['velar', 'glide_vowel', 'nasal_n'],
    ngh: ['velar', 'glide_vowel'],
    g: ['velar', 'palatal_sibilant'],
    gh: ['velar'],
    t: ['sibilant', 'palatal_sibilant', 'dental', 'dental_ts'],
    th: ['sibilant', 'palatal_sibilant', 'dental'],
    đ: ['dental', 'dental_ts'],
    d: ['glide_vowel', 'palatal_sibilant', 'sibilant', 'dental'],
    gi: ['velar', 'palatal_sibilant', 'sibilant'],
    s: ['sibilant', 'palatal_sibilant'],
    x: ['sibilant', 'palatal_sibilant'],
    tr: ['dental', 'palatal_sibilant', 'dental_ts'],
    ch: ['palatal_sibilant', 'sibilant', 'dental'],
    b: ['labial'],
    p: ['labial'],
    ph: ['labial'],
    m: ['labial'],
    v: ['labial', 'glide_vowel'],
    n: ['nasal_n', 'dental'],
    nh: ['nasal_n', 'palatal_sibilant', 'glide_vowel'],
    l: ['liquid', 'nasal_n'],
    r: ['liquid'],
  };
  const expected = map[hvOnset];
  if (!expected) return true;
  return expected.includes(romajiOnset);
}

function getRuleLabel(category: PhoneticRuleCategory): string {
  switch (category) {
    case 'nhap_thanh_c':
      return 'Âm Nhập thanh (-c / -ch)';
    case 'nhap_thanh_t':
      return 'Âm Nhập thanh (-t)';
    case 'nhap_thanh_p':
      return 'Âm Nhập thanh (-p)';
    case 'nasal_mn':
      return 'Âm mũi trước (-m / -n)';
    case 'nasal_ng_nh':
      return 'Âm mũi sau (-ng / -nh)';
    case 'open_vowel':
      return 'Âm mở (không phụ âm cuối)';
    default:
      return 'Biến âm lịch sử';
  }
}

function getConfidenceLabel(confidence: PhoneticConfidence): string {
  switch (confidence) {
    case 'exact_rule':
      return 'Khớp quy luật chuẩn';
    case 'historical_shift':
      return 'Biến thể cổ (Go-on / Kan-on)';
    default:
      return 'Ngoại lệ cần nhớ riêng';
  }
}

function evaluatePair(hv: ParsedHanViet, onReading: string): PhoneticRuleMatch {
  const romaji = katakanaToRomaji(onReading);
  const onsetGroup = getRomajiOnsetGroup(romaji);
  const onsetMatches = isOnsetCompatible(hv.onset, onsetGroup);

  const endsKuKi = /(ku|ki)$/.test(romaji);
  const endsTsuChi = /(tsu|chi)$/.test(romaji);
  const endsN = romaji.endsWith('n');
  const endsU = romaji.endsWith('u');
  const endsLongOrI = /(ou|uu|ei|ai|ii|oi|ui|i|o|u)$/.test(romaji) && !endsKuKi && !endsTsuChi && !endsN;

  let category: PhoneticRuleCategory = 'historical_variant';
  let codaMatched = false;
  let formula = `${hv.rawUpper} → ${onReading}`;
  let explanation = '';

  if (hv.coda === 'c' || hv.coda === 'ch') {
    category = 'nhap_thanh_c';
    codaMatched = endsKuKi;
    const onSuffix = romaji.endsWith('ki') ? '-ki (キ)' : '-ku (ク)';
    if (codaMatched) {
      formula = `${hv.rawUpper} (-${hv.coda}) → ${onReading} (${onSuffix})`;
      explanation = `Âm nhập thanh kết thúc -${hv.coda} chuyển đều sang âm On 2 nhịp tận cùng ${onSuffix}.`;
    } else {
      explanation = `Gốc Hán-Việt kết thúc -${hv.coda} nhưng âm ${onReading} đã biến đổi qua lớp đọc cổ.`;
    }
  } else if (hv.coda === 't') {
    category = 'nhap_thanh_t';
    codaMatched = endsTsuChi;
    const onSuffix = romaji.endsWith('chi') ? '-chi (チ)' : '-tsu (ツ)';
    if (codaMatched) {
      formula = `${hv.rawUpper} (-t) → ${onReading} (${onSuffix})`;
      explanation = `Âm nhập thanh kết thúc -t tương ứng chặt với âm On kết thúc ${onSuffix}.`;
    } else {
      explanation = `Gốc -t thường ra -ツ/-チ, trường hợp ${onReading} là biến âm đặc biệt cần ghi nhớ.`;
    }
  } else if (hv.coda === 'p') {
    category = 'nhap_thanh_p';
    codaMatched = endsU;
    if (codaMatched) {
      formula = `${hv.rawUpper} (-p) → ${onReading} (-u ウ)`;
      explanation = `Âm môi -p thời Trung Cổ biến thành -fu rồi rụng phụ âm thành trường âm -ウ trong tiếng Nhật hiện đại.`;
    } else {
      explanation = `Gốc -p (như HỢP/NHẬP) thường chuyển sang -ウ; ${onReading} là dạng ngoại lệ ít gặp.`;
    }
  } else if (hv.coda === 'm' || hv.coda === 'n') {
    category = 'nasal_mn';
    codaMatched = endsN;
    if (codaMatched) {
      formula = `${hv.rawUpper} (-${hv.coda}) → ${onReading} (-n ン)`;
      explanation = `Cả âm mũi -m lẫn -n trong Hán-Việt đều quy về một âm mũi duy nhất -ン khi vào tiếng Nhật.`;
    } else {
      explanation = `Vần mũi -${hv.coda} không giữ đuôi -ン ở âm ${onReading}, cần lưu ý khi ghép từ.`;
    }
  } else if (hv.coda === 'ng' || hv.coda === 'nh') {
    category = 'nasal_ng_nh';
    codaMatched = endsLongOrI;
    const targetTail = hv.coda === 'nh' ? '-イ / -エイ' : '-ウ / -オウ';
    if (codaMatched) {
      formula = `${hv.rawUpper} (-${hv.coda}) → ${onReading} (${targetTail})`;
      explanation = `Âm mũi ngạc mềm -${hv.coda} không kết thúc bằng -ン mà nguyên âm hóa thành trường âm ${targetTail}.`;
    } else {
      explanation = `Vần -${hv.coda} thường tạo trường âm; ${onReading} là biến thể riêng theo từng lớp từ vựng.`;
    }
  } else {
    category = 'open_vowel';
    codaMatched = !endsN && !endsKuKi && !endsTsuChi;
    if (codaMatched) {
      formula = `${hv.rawUpper} (mở) → ${onReading}`;
      explanation = `Âm tiết mở (không phụ âm tắc/mũi ở cuối) giữ âm tiết gọn 1–2 nhịp, phụ âm đầu tương ứng nhóm ${hv.onset || 'nguyên âm'}.`;
    } else {
      explanation = `Âm Hán-Việt ${hv.rawUpper} và ${onReading} có khác biệt lịch sử giữa Ngô âm và Hán âm.`;
    }
  }

  let confidence: PhoneticConfidence = 'exception';
  if (codaMatched && onsetMatches) {
    confidence = 'exact_rule';
  } else if (codaMatched || onsetMatches) {
    confidence = 'historical_shift';
  }

  return {
    hanVietToken: hv.rawUpper,
    onReading,
    romajiOn: romaji,
    category,
    categoryLabel: getRuleLabel(category),
    confidence,
    confidenceLabel: getConfidenceLabel(confidence),
    formula,
    explanation,
  };
}

export function buildOnKunUsageTip(onReadings: string[], kunReadings: string[]): OnKunUsageTip {
  const cleanOn = onReadings.filter(Boolean);
  const cleanKun = kunReadings.filter(Boolean);

  const hasOkurigana = cleanKun.some((k) => k.includes('.'));
  const hasSokuonTrigger = cleanOn.some((o) => {
    const r = katakanaToRomaji(o);
    return r.endsWith('tsu') || r.endsWith('chi') || r.endsWith('ku') || r.endsWith('ki');
  });

  const hasVoicelessOnset = cleanOn.some((o) => {
    const first = o.trim()[0] || '';
    return 'カキクケコサシスセソタチツテトハヒフヘホ'.includes(first);
  });

  let soundChangeAlert: string | null = null;
  if (hasSokuonTrigger) {
    soundChangeAlert =
      'Âm On kết thúc -ツ/-チ/-ク/-キ hay gây gấp đôi phụ âm (Sokuon っ) khi đứng trước phụ âm k/s/t/p trong từ ghép (VD: 学 + 校 → がっこう).';
  } else if (hasVoicelessOnset) {
    soundChangeAlert =
      'Phụ âm đầu vô thanh (か/さ/た/は) có thể hóa đục (Rendaku: が/ざ/だ/ば) khi làm vế sau của từ ghép thuần Nhật hoặc quen thuộc.';
  }

  const summary =
    cleanOn.length > 0 && cleanKun.length > 0
      ? 'Ghép 2+ chữ Hán ưu tiên đọc ON; đứng riêng hoặc có đuôi Hiragana (Okurigana) đọc KUN.'
      : cleanOn.length > 0
      ? 'Chữ này chủ yếu dùng âm ON trong từ ghép Hán-Nhật (rất ít dùng âm KUN đơn lẻ).'
      : 'Chữ này ưu tiên dùng âm KUN trong ngữ cảnh thuần Nhật.';

  return {
    summary,
    onContextNote:
      cleanOn.length > 0
        ? `Dùng ${cleanOn[0]} khi đứng cạnh chữ Hán khác (từ ghép danh từ/Hán-Nhật).`
        : 'Ít xuất hiện âm ON độc lập trong cấp độ phổ thông.',
    kunContextNote:
      cleanKun.length > 0
        ? hasOkurigana
          ? `Có dấu chấm tách Okurigana (${cleanKun[0]}): phần trước dấu chấm nằm trong chữ Hán, phần sau viết bằng Hiragana.`
          : `Đọc ${cleanKun[0]} khi đứng một mình hoặc ghép theo lối từ thuần Nhật.`
        : 'Chủ yếu đọc theo âm ON trong từ ghép.',
    soundChangeAlert,
  };
}

export function analyzeKanjiPhonology(
  kanji: string,
  hanVietRaw: string,
  onReadings: string[] = [],
  kunReadings: string[] = []
): KanjiPhonologyAnalysis {
  const hvTokens = (hanVietRaw || '')
    .split(/[\/,;]+/)
    .map((t) => t.trim())
    .filter((t) => t && t.toUpperCase() !== 'CHƯA RÕ');

  const cleanOn = Array.from(
    new Set(
      onReadings
        .map((r) => r.trim())
        .filter(Boolean)
    )
  );

  const matches: PhoneticRuleMatch[] = [];
  for (const hvToken of hvTokens) {
    const parsedHv = parseHanVietSyllable(hvToken);
    for (const onReading of cleanOn) {
      matches.push(evaluatePair(parsedHv, onReading));
    }
  }

  const rank: Record<PhoneticConfidence, number> = {
    exact_rule: 3,
    historical_shift: 2,
    exception: 1,
  };

  matches.sort((a, b) => rank[b.confidence] - rank[a.confidence]);

  return {
    kanji,
    hanViet: hvTokens.join(' / '),
    bestMatch: matches[0] || null,
    allMatches: matches.slice(0, 6),
    usageTip: buildOnKunUsageTip(cleanOn, kunReadings),
  };
}
