import { HOMOPHONE_CLUSTERS } from '../data/pronunciationRulesData';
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

export function toKatakana(raw: string): string {
  return (raw || '')
    .replace(/[\u3041-\u3096]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) + 0x60))
    .replace(/[\s・\-().]/g, '')
    .trim();
}

export function katakanaToHiragana(raw: string): string {
  return (raw || '')
    .replace(/[\u30A1-\u30F6]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0x60))
    .replace(/[\s・\-().]/g, '')
    .trim();
}

export function katakanaToRomaji(raw: string): string {
  const clean = toKatakana(raw);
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

export function formatKanaMacronRomaji(raw: string): string {
  const base = katakanaToRomaji(raw);
  return base
    .replace(/ou/g, 'ō')
    .replace(/oo/g, 'ō')
    .replace(/uu/g, 'ū')
    .replace(/aa/g, 'ā')
    .replace(/ee/g, 'ē');
}

interface ParsedHanViet {
  rawUpper: string;
  displayTitle: string;
  plain: string;
  onset: string;
  displayOnset: string;
  rhymeDisplay: string;
  rhymePlain: string;
  coda: 'c' | 'ch' | 't' | 'p' | 'm' | 'n' | 'ng' | 'nh' | 'open';
}

function stripVietnameseTonesPreserveSpecialVowels(str: string): string {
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
  return stripVietnameseTonesPreserveSpecialVowels(str.toLowerCase())
    .replace(/[ăâ]/g, 'a')
    .replace(/ê/g, 'e')
    .replace(/[ôơ]/g, 'o')
    .replace(/ư/g, 'u')
    .replace(/đ/g, 'd');
}

function toTitleToken(str: string): string {
  const lower = str.trim().toLowerCase();
  if (!lower) return '';
  return lower.charAt(0).toUpperCase() + lower.slice(1);
}

export function parseHanVietSyllable(token: string): ParsedHanViet {
  const clean = (token || '').trim();
  const plain = toAsciiForPattern(clean).replace(/[^a-z]/g, '');
  const preservedNoTone = stripVietnameseTonesPreserveSpecialVowels(clean.toLowerCase()).replace(
    /[^a-zđăâêôơư]/g,
    ''
  );

  const onsets = ['ngh', 'ng', 'nh', 'ch', 'tr', 'th', 'ph', 'kh', 'gh', 'gi', 'qu'];
  let onset = '';
  let onsetLen = 0;

  if (preservedNoTone.startsWith('đ')) {
    onset = 'đ';
    onsetLen = 1;
  } else {
    for (const o of onsets) {
      if (plain.startsWith(o)) {
        onset = o;
        onsetLen = o.length;
        break;
      }
    }
    if (!onset && plain.length > 0 && !'aeiouy'.includes(plain[0])) {
      onset = plain[0];
      onsetLen = 1;
    }
  }

  // Giữ âm u sau q? (Quốc -> onset qu, rhyme -ốc)
  const rhymeRaw = preservedNoTone.slice(onsetLen);
  const rhymePlain = plain.slice(onsetLen);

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
    displayTitle: toTitleToken(clean),
    plain,
    onset,
    displayOnset: onset ? toTitleToken(onset) : 'Không có phụ âm đầu',
    rhymeDisplay: rhymeRaw ? `-${rhymeRaw}` : `-${rhymePlain || plain}`,
    rhymePlain: rhymePlain || plain,
    coda,
  };
}

interface OnsetGroupMeta {
  groupNumber: number;
  jpTarget: string;
  compatiblePrefixes: string[];
  note: string;
}

function getOnsetGroupMeta(hvOnset: string): OnsetGroupMeta {
  switch (hvOnset) {
    case 'l':
    case 'r':
      return {
        groupNumber: 1,
        jpTarget: 'R (ら, り, る, れ, ろ)',
        compatiblePrefixes: ['r'],
        note: 'Tiếng Nhật không có âm L, đổi thẳng sang hàng R.',
      };
    case 'đ':
      return {
        groupNumber: 2,
        jpTarget: 'T / D (た, だ...)',
        compatiblePrefixes: ['t', 'd'],
        note: 'Âm Đ cứng chuyển sang T hoặc D trong tiếng Nhật.',
      };
    case 'd':
    case 'gi':
    case 'v':
      return {
        groupNumber: 3,
        jpTarget: hvOnset === 'v' ? 'M / B' : 'Y / Z / J (hoặc K)',
        compatiblePrefixes: hvOnset === 'v' ? ['m', 'b', 'w'] : ['y', 'z', 'j', 'k', 'g'],
        note:
          hvOnset === 'v'
            ? 'Tiếng Nhật không có âm V nên chữ đầu V đổi sang M hoặc B.'
            : 'Chữ đầu D / Gi thường đổi thành Y, Z hoặc J (một số chữ gốc K về K).',
      };
    case 'c':
    case 'k':
    case 'q':
    case 'qu':
    case 'h':
    case 'kh':
    case 'ng':
    case 'ngh':
    case 'g':
    case 'gh':
      return {
        groupNumber: 4,
        jpTarget: 'K / G (か, が...)',
        compatiblePrefixes: ['k', 'g', 'h', 'w', 'y'],
        note: 'Nhóm âm cuống họng (C, K, Q, H, Kh, Ng) quy gọn về hàng K hoặc G.',
      };
    case 't':
    case 'x':
    case 's':
      return {
        groupNumber: 5,
        jpTarget: 'S / Sh / Z / J',
        compatiblePrefixes: ['s', 'sh', 'z', 'j', 't', 'd', 'ch'],
        note: 'Nhóm âm xì (T, X, S) chuyển về hàng S (sa, shi, su...) hoặc Z / J.',
      };
    case 'ch':
    case 'tr':
    case 'th':
      return {
        groupNumber: 6,
        jpTarget: 'Ch / Sh / T / J',
        compatiblePrefixes: ['ch', 'sh', 't', 'j', 's', 'z'],
        note: 'Nhóm âm bật hơi hoặc uốn lưỡi (Ch, Tr, Th) chuyển sang Ch, Sh hoặc T.',
      };
    case 'b':
    case 'p':
    case 'ph':
    case 'm':
    case 'nh':
    case 'n':
      return {
        groupNumber: 7,
        jpTarget: hvOnset === 'm' ? 'M / B' : hvOnset === 'nh' || hvOnset === 'n' ? 'N / Ny / J' : 'H / F / B / P',
        compatiblePrefixes:
          hvOnset === 'm'
            ? ['m', 'b']
            : hvOnset === 'nh' || hvOnset === 'n'
            ? ['n', 'j', 'ny']
            : ['h', 'f', 'b', 'p'],
        note:
          hvOnset === 'm'
            ? 'Chữ đầu M giữ là M hoặc biến sang B.'
            : hvOnset === 'nh' || hvOnset === 'n'
            ? 'Chữ đầu Nh / N chuyển sang N, Ny hoặc J.'
            : 'Chữ đầu B / Ph đổi sang H, F, B hoặc P.',
      };
    default:
      return {
        groupNumber: 0,
        jpTarget: 'Nguyên âm (あ, い, う, え, お)',
        compatiblePrefixes: ['a', 'i', 'u', 'e', 'o', 'y', 'w'],
        note: 'Chữ bắt đầu bằng nguyên âm nên giữ nguyên vần đầu.',
      };
  }
}

function extractJpOnsetUsed(romaji: string): string {
  for (const dig of ['ch', 'sh', 'ts', 'ny', 'ky', 'gy', 'hy', 'by', 'py', 'my', 'ry']) {
    if (romaji.startsWith(dig)) {
      return dig.charAt(0).toUpperCase() + dig.slice(1);
    }
  }
  const first = romaji[0] || '';
  if ('aiueo'.includes(first)) return 'Nguyên âm';
  return first.toUpperCase();
}

function extractJpRhymeUsed(hiragana: string, romaji: string): { kanaTail: string; romajiTail: string } {
  const first = romaji[0] || '';
  if ('aiueo'.includes(first)) {
    return { kanaTail: hiragana, romajiTail: formatKanaMacronRomaji(hiragana) };
  }
  const match = romaji.match(/^(ch|sh|ts|[kgsztdnhfbpmyrwj])(.+)$/);
  if (!match) {
    return { kanaTail: hiragana, romajiTail: formatKanaMacronRomaji(hiragana) };
  }
  const tailRaw = match[2];
  const macronTail = tailRaw
    .replace(/ou/g, 'ō')
    .replace(/oo/g, 'ō')
    .replace(/uu/g, 'ū')
    .replace(/aa/g, 'ā')
    .replace(/ee/g, 'ē');

  // Lấy phần kana từ chữ thứ 2 nếu là ghép 2 chữ trở lên có âm y ghép, hoặc ghép hiển thị rõ
  const kanaTail = hiragana.length >= 2 && 'ゃゅょ'.includes(hiragana[1]) ? hiragana.slice(1) : hiragana;
  return {
    kanaTail: hiragana.length >= 2 && !'ゃゅょ'.includes(hiragana[1]) ? hiragana.slice(1) : kanaTail,
    romajiTail: macronTail,
  };
}

function getRuleLabel(category: PhoneticRuleCategory): string {
  switch (category) {
    case 'nhap_thanh_c':
      return 'Nhóm 4 · Đuôi -c / -ch → く / き';
    case 'nhap_thanh_t':
      return 'Nhóm 3 · Đuôi -t → つ / ち';
    case 'nhap_thanh_p':
      return 'Nhóm 5 · Đuôi -p → う / つ';
    case 'nasal_mn':
      return 'Nhóm 1 · Đuôi -n / -m → ん';
    case 'nasal_ng_nh':
      return 'Nhóm 2 · Đuôi -ng / -nh → Trường âm う / い';
    case 'open_vowel':
      return 'Vần mở (không có phụ âm cuối)';
    default:
      return 'Biến thể cần nhớ riêng';
  }
}

function getConfidenceLabel(confidence: PhoneticConfidence): string {
  switch (confidence) {
    case 'exact_rule':
      return 'Khớp chuẩn quy tắc 3 bước';
    case 'historical_shift':
      return 'Gần đúng quy tắc (biến âm nhẹ)';
    default:
      return 'Ngoại lệ cần nhớ riêng';
  }
}

function evaluatePair(hv: ParsedHanViet, onReading: string, kanji: string): PhoneticRuleMatch {
  const hiragana = katakanaToHiragana(onReading);
  const romaji = katakanaToRomaji(onReading);
  const macronRomaji = formatKanaMacronRomaji(onReading);

  const onsetMeta = getOnsetGroupMeta(hv.onset);
  const onsetMatches = onsetMeta.compatiblePrefixes.some((p) => romaji.startsWith(p));
  const jpOnsetUsed = extractJpOnsetUsed(romaji);
  const { kanaTail, romajiTail } = extractJpRhymeUsed(hiragana, romaji);

  const endsKuKi = /(ku|ki)$/.test(romaji);
  const endsTsuChi = /(tsu|chi)$/.test(romaji);
  const endsN = romaji.endsWith('n');
  const endsU = romaji.endsWith('u');
  const endsLongOrI =
    /(ou|uu|ei|ai|ii|oi|ui|i|o|u)$/.test(romaji) && !endsKuKi && !endsTsuChi && !endsN;

  let category: PhoneticRuleCategory = 'historical_variant';
  let codaMatched = false;
  let step2Group = 0;
  let step2Expected = '';
  let step2Note = '';
  let explanation = '';

  if (hv.coda === 'm' || hv.coda === 'n') {
    category = 'nasal_mn';
    step2Group = 1;
    step2Expected = 'ん (n)';
    codaMatched = endsN;
    if (codaMatched) {
      step2Note = `Đuôi -${hv.coda} luôn chốt bằng chữ ん (n) tạo thành ${kanaTail} (${romajiTail}).`;
      explanation = `Đầu ${hv.displayOnset} chuyển thành ${jpOnsetUsed}, vần ${hv.rhymeDisplay} đuôi -${hv.coda} chuyển thành ${hiragana} (${macronRomaji}).`;
    } else {
      step2Note = `Đuôi -${hv.coda} thường kết bằng ん, nhưng chữ này đọc lệch thành ${hiragana} (${macronRomaji}).`;
      explanation = `Gốc ${hv.displayTitle} đuôi -${hv.coda} thường kết thúc bằng ん, trường hợp này đọc là ${hiragana} (${macronRomaji}).`;
    }
  } else if (hv.coda === 'ng' || hv.coda === 'nh') {
    category = 'nasal_ng_nh';
    step2Group = 2;
    step2Expected = hv.coda === 'nh' ? 'えい (ei) / よう (yō)' : 'おう (ō) / うう (ū) / よう (yō)';
    codaMatched = endsLongOrI;
    if (codaMatched) {
      step2Note = `Đuôi -${hv.coda} kéo dài thành trường âm ${kanaTail} (${romajiTail}), không dùng chữ ん.`;
      explanation = `Đầu ${hv.displayOnset} → ${jpOnsetUsed}, kết hợp vần ${hv.rhymeDisplay} kéo dài thành ${hiragana} (${macronRomaji}).`;
    } else {
      step2Note = `Đuôi -${hv.coda} thường kéo trường âm う/い, ở đây biến đổi thành ${hiragana} (${macronRomaji}).`;
      explanation = `Vần ${hv.rhymeDisplay} thường kéo dài thành trường âm, riêng chữ này đọc là ${hiragana} (${macronRomaji}).`;
    }
  } else if (hv.coda === 't') {
    category = 'nhap_thanh_t';
    step2Group = 3;
    step2Expected = 'つ (tsu) hoặc ち (chi)';
    codaMatched = endsTsuChi;
    const tailText = romaji.endsWith('chi') ? 'ち (chi)' : 'つ (tsu)';
    if (codaMatched) {
      step2Note = `Đuôi -t thêm ${tailText} ở cuối tạo thành ${hiragana} (${macronRomaji}).`;
      explanation = `Đầu ${hv.displayOnset} → ${jpOnsetUsed}, đuôi -t bật thành ${tailText} cho ra ${hiragana} (${macronRomaji}).`;
    } else {
      step2Note = `Đuôi -t thường ra つ/ち, chữ này đọc gọn thành ${hiragana} (${macronRomaji}).`;
      explanation = `Chữ có đuôi -t thường thêm つ/ち, trường hợp này nhớ riêng là ${hiragana} (${macronRomaji}).`;
    }
  } else if (hv.coda === 'c' || hv.coda === 'ch') {
    category = 'nhap_thanh_c';
    step2Group = 4;
    step2Expected = 'く (ku) hoặc き (ki)';
    codaMatched = endsKuKi;
    const tailText = romaji.endsWith('ki') ? 'き (ki)' : 'く (ku)';
    if (codaMatched) {
      step2Note = `Đuôi -${hv.coda} thêm ${tailText} ở cuối thành ${hiragana} (${macronRomaji}).`;
      explanation = `Đầu ${hv.displayOnset} → ${jpOnsetUsed}, đuôi -${hv.coda} đổi thành ${tailText} ghép ra ${hiragana} (${macronRomaji}).`;
    } else {
      step2Note = `Đuôi -${hv.coda} thường ra く/き, chữ này biến sang ${hiragana} (${macronRomaji}).`;
      explanation = `Đuôi -${hv.coda} hay chuyển sang く/き, trường hợp này đọc là ${hiragana} (${macronRomaji}).`;
    }
  } else if (hv.coda === 'p') {
    category = 'nhap_thanh_p';
    step2Group = 5;
    step2Expected = 'う (u) hoặc つ (tsu)';
    codaMatched = endsU || endsTsuChi;
    if (codaMatched) {
      step2Note = endsTsuChi
        ? `Đuôi -p ở chữ này chuyển sang つ (tsu) thành ${hiragana} (${macronRomaji}).`
        : `Đuôi -p rụng chữ p và kéo dài thành う (u) cho ra ${hiragana} (${macronRomaji}).`;
      explanation = `Đầu ${hv.displayOnset} → ${jpOnsetUsed}, đuôi -p chuyển thành ${endsTsuChi ? 'つ (tsu)' : 'trường âm う (u)'} = ${hiragana} (${macronRomaji}).`;
    } else {
      step2Note = `Đuôi -p thường biến thành う hoặc つ, chữ này đọc là ${hiragana} (${macronRomaji}).`;
      explanation = `Gốc đuôi -p này đọc đặc biệt thành ${hiragana} (${macronRomaji}).`;
    }
  } else {
    category = 'open_vowel';
    step2Group = 0;
    step2Expected = 'Âm tiết gọn hoặc kéo dài nguyên âm';
    codaMatched = !endsN && !endsKuKi && !endsTsuChi;
    if (codaMatched) {
      step2Note = `Vần ${hv.rhymeDisplay} không có phụ âm chặn ở cuối nên đọc gọn thành ${hiragana} (${macronRomaji}).`;
      explanation = `Đầu ${hv.displayOnset} → ${jpOnsetUsed}, vần mở ${hv.rhymeDisplay} ghép thành ${hiragana} (${macronRomaji}).`;
    } else {
      step2Note = `Vần mở này biến đổi riêng thành ${hiragana} (${macronRomaji}).`;
      explanation = `Chữ ${hv.displayTitle} có biến âm riêng sang tiếng Nhật là ${hiragana} (${macronRomaji}).`;
    }
  }

  let confidence: PhoneticConfidence = 'exception';
  if (codaMatched && onsetMatches) {
    confidence = 'exact_rule';
  } else if (codaMatched || onsetMatches) {
    confidence = 'historical_shift';
  }

  const matchedCluster =
    HOMOPHONE_CLUSTERS.find((cl) => cl.items.some((it) => it.kanji === kanji)) ||
    HOMOPHONE_CLUSTERS.find((cl) => cl.kana === hiragana);

  const onsetFormulaPart =
    hv.onset && onsetMeta.groupNumber > 0
      ? `${hv.displayOnset} (${jpOnsetUsed})`
      : `${jpOnsetUsed}`;
  const rhymeFormulaPart = `${hv.rhymeDisplay} (${romajiTail})`;
  const step3Assembly = `${onsetFormulaPart} + ${rhymeFormulaPart} = ${hiragana} (${macronRomaji})`;

  return {
    hanVietToken: hv.rawUpper,
    onReading,
    hiraganaOn: hiragana,
    romajiOn: romaji,
    macronRomajiOn: macronRomaji,
    category,
    categoryLabel: getRuleLabel(category),
    confidence,
    confidenceLabel: getConfidenceLabel(confidence),
    formula: `${hv.displayTitle} → ${hiragana} (${macronRomaji})`,
    explanation,
    step1Onset: {
      groupNumber: onsetMeta.groupNumber,
      hvOnset: hv.displayOnset,
      jpTarget: onsetMeta.jpTarget,
      jpUsed: jpOnsetUsed,
      note: onsetMeta.note,
    },
    step2Rhyme: {
      groupNumber: step2Group,
      hvRhyme: hv.rhymeDisplay,
      jpEnding: step2Expected,
      jpUsed: `${kanaTail} (${romajiTail})`,
      note: step2Note,
    },
    step3Assembly,
    matchedClusterId: matchedCluster?.id,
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
    const h = katakanaToHiragana(o);
    const first = h.trim()[0] || '';
    return 'かきくけこさしすせそたちつてとはひふへほ'.includes(first);
  });

  let soundChangeAlert: string | null = null;
  if (hasSokuonTrigger) {
    soundChangeAlert =
      'Âm On kết thúc bằng つ / ち / く / き thường biến thành âm ngắt っ (đọc dằn nhẹ chữ đứng sau) trong từ ghép. Ví dụ: 学 + 校 → がっこう (gakkō).';
  } else if (hasVoicelessOnset) {
    soundChangeAlert =
      'Khi đứng làm chữ thứ hai trong từ ghép quen thuộc, âm đầu か/さ/た/は hay bị đổi nặng thành が/ざ/だ/ば.';
  }

  const firstOnHira = cleanOn[0] ? `${katakanaToHiragana(cleanOn[0])} (${formatKanaMacronRomaji(cleanOn[0])})` : '';
  const firstKunClean = cleanKun[0] ? `${cleanKun[0]} (${formatKanaMacronRomaji(cleanKun[0].replace(/\./g, ''))})` : '';

  const summary =
    cleanOn.length > 0 && cleanKun.length > 0
      ? 'Ghép từ 2 chữ Hán trở lên ưu tiên đọc ON; đứng riêng hoặc có đuôi Hiragana theo sau đọc KUN.'
      : cleanOn.length > 0
      ? 'Chữ này hầu như chỉ dùng âm ON khi ghép từ (rất ít đứng riêng theo âm KUN).'
      : 'Chữ này thường dùng âm KUN trong câu nói và từ thuần Nhật.';

  return {
    summary,
    onContextNote:
      cleanOn.length > 0
        ? `Đọc là ${firstOnHira} khi ghép cạnh chữ Hán khác (ví dụ từ ghép 2+ chữ Hán).`
        : 'Ít gặp cách đọc ON riêng ở trình độ phổ thông.',
    kunContextNote:
      cleanKun.length > 0
        ? hasOkurigana
          ? `Có dấu chấm tách đuôi (${firstKunClean}): phần trước dấu chấm nằm trong chữ Hán, phần sau viết bằng Hiragana.`
          : `Đọc là ${firstKunClean} khi đứng một mình hoặc đi theo lối từ thuần Nhật.`
        : 'Thường dùng âm ON trong từ ghép.',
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
      matches.push(evaluatePair(parsedHv, onReading, kanji));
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
