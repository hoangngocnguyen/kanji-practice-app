import { JlptLevel } from '../services/kanjiLevelService';
import { RadicalPositionType } from './radical';

export type PhoneticConfidence = 'exact_rule' | 'historical_shift' | 'exception';

export type PhoneticRuleCategory =
  | 'nhap_thanh_c'
  | 'nhap_thanh_t'
  | 'nhap_thanh_p'
  | 'nasal_mn'
  | 'nasal_ng_nh'
  | 'open_vowel'
  | 'historical_variant';

export interface PhoneticRuleMatch {
  hanVietToken: string;
  onReading: string;
  hiraganaOn: string;
  romajiOn: string;
  macronRomajiOn: string;
  category: PhoneticRuleCategory;
  categoryLabel: string;
  confidence: PhoneticConfidence;
  confidenceLabel: string;
  formula: string;
  explanation: string;
  step1Onset: {
    groupNumber: number;
    hvOnset: string;
    jpTarget: string;
    jpUsed: string;
    note: string;
  };
  step2Rhyme: {
    groupNumber: number;
    hvRhyme: string;
    jpEnding: string;
    jpUsed: string;
    note: string;
  };
  step3Assembly: string;
  matchedClusterId?: string;
}

export interface OnKunUsageTip {
  summary: string;
  onContextNote: string;
  kunContextNote: string;
  soundChangeAlert: string | null;
}

export interface KanjiPhonologyAnalysis {
  kanji: string;
  hanViet: string;
  bestMatch: PhoneticRuleMatch | null;
  allMatches: PhoneticRuleMatch[];
  usageTip: OnKunUsageTip;
}

export type RikushoType = 'hinh_thanh' | 'hoi_y' | 'tuong_hinh' | 'chi_su';

export interface CuratedKanjiMember {
  kanji: string;
  hanViet: string;
  meaning: string;
  on: string[];
  kun: string[];
  jlpt: JlptLevel;
  rikusho: RikushoType;
  /** Bộ thủ ý phù (semantic radical) */
  semanticPart: string;
  semanticHanViet: string;
  semanticMeaning: string;
  /** Thành phần thanh phù (phonetic stem) hoặc thành phần ghép thứ 2 nếu là Hội ý */
  phoneticPart: string;
  phoneticHanViet: string;
  phoneticMeaning: string;
  positionLayout: RadicalPositionType;
  /** Cụm nghĩa con khi duyệt theo bộ thủ lớn */
  semanticCluster?: string;
  /** Giải thích khoa học cách hình thành nghĩa & âm */
  explanation: string;
  /** Từ mẫu đối chiếu ON vs KUN */
  sampleOnWord?: { word: string; reading: string; meaning: string };
  sampleKunWord?: { word: string; reading: string; meaning: string };
}

export interface PhoneticStemFamily {
  stem: string;
  stemHanViet: string;
  stemMeaning: string;
  coreOnyomi: string[];
  phoneticRuleSummary: string;
  members: CuratedKanjiMember[];
  confusableNote?: string;
}

export interface SemanticRadicalCluster {
  clusterId: string;
  title: string;
  description: string;
  kanjiList: string[];
}

export interface RadicalFamilyProfile {
  radical: string;
  variants: string[];
  hanViet: string;
  coreMeaning: string;
  cognitiveTip: string;
  clusters: SemanticRadicalCluster[];
}

export interface ConfusableTwinGroup {
  id: string;
  title: string;
  sharedStem: string;
  sharedOnyomi: string;
  tip: string;
  items: Array<{
    kanji: string;
    radical: string;
    radicalMeaning: string;
    hanViet: string;
    meaning: string;
    on: string;
  }>;
}

export type DecoderQuizMode = 'hv_to_on' | 'build_radical' | 'on_vs_kun';

export interface DecoderQuizQuestion {
  id: string;
  mode: DecoderQuizMode;
  targetKanji: string;
  hanViet: string;
  meaning: string;
  promptTitle: string;
  promptSubtitle: string;
  cueBadge?: string;
  stemChar?: string;
  stemReading?: string;
  options: Array<{
    id: string;
    label: string;
    subLabel?: string;
  }>;
  correctOptionId: string;
  explanation: string;
  ruleFormula: string;
}
