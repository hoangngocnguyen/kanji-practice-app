import { JlptLevel } from '../services/kanjiLevelService';

export type RadicalThemeId = 'people' | 'nature' | 'life' | 'other';

export type RadicalGroupKind =
  | 'hoi_y'
  | 'hinh_thanh'
  | 'other_role'
  | 'confusable';

export interface CuratedClusterKanjiEntry {
  kanji: string;
  /** Short structural breakdown e.g. "女 (mẹ) + 子 (con)" */
  formula?: string;
  /** Concise 1-line Vietnamese explanation */
  note: string;
  /** Optional quiet note e.g. "Jinmeiyō / tên riêng" or "Không chứa 子" */
  usageTag?: string;
  /** For group 4 (confusable): the character's actual radical */
  trueRadical?: string;
  /** Human-readable name for trueRadical e.g. "Quyết (亅)" */
  trueRadicalName?: string;
  /** Optional JLPT fallback when not in catalog yet */
  jlptFallback?: JlptLevel;
}

export interface CuratedRadicalGroup {
  kind: RadicalGroupKind;
  title: string;
  subtitle: string;
  items: CuratedClusterKanjiEntry[];
}

export interface CuratedRadicalStudyProfile {
  radical: string;
  /** Clean variant string shown alongside the main radical e.g. "氵" */
  displayVariant?: string;
  theme: RadicalThemeId;
  hanViet: string;
  coreMeaning: string;
  cognitiveTip: string;
  groups: CuratedRadicalGroup[];
}

export interface ResolvedRadicalKanjiItem extends CuratedClusterKanjiEntry {
  hanViet: string;
  meaning: string;
  jlpt: JlptLevel | '';
  on: string[];
  kun: string[];
  strokeCount: number;
}

export interface ResolvedRadicalGroup {
  kind: RadicalGroupKind;
  title: string;
  subtitle: string;
  items: ResolvedRadicalKanjiItem[];
}

export interface ResolvedRadicalStudyProfile {
  radical: string;
  displayVariant?: string;
  radicalNumber: number;
  strokeCount: number;
  theme: RadicalThemeId;
  hanViet: string;
  coreMeaning: string;
  cognitiveTip: string;
  isCurated: boolean;
  totalKanjiCount: number;
  groups: ResolvedRadicalGroup[];
}

export type RadicalQuizKind = 'belongs' | 'formula' | 'true_radical';

export interface RadicalQuizQuestion {
  id: string;
  kind: RadicalQuizKind;
  prompt: string;
  hint?: string;
  targetKanji?: string;
  options: Array<{
    id: string;
    label: string;
    subLabel?: string;
    isKanji?: boolean;
  }>;
  correctOptionId: string;
  explanation: string;
  relatedKanji: string[];
}
