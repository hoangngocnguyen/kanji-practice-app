export type JlptLevel = 'N5' | 'N4' | 'N3' | 'N2' | 'N1';

export type JlptScoringCategory = 'vocab' | 'grammar' | 'reading' | 'listening';

export type JlptExamRunMode = 'real_exam' | 'practice';

export type JlptExamPackageKind = 'full_mock' | 'skill_practice';

export type JlptExamStatus = 'draft' | 'published';

export type JlptArrowDirection = 'up' | 'down' | 'left' | 'right';

export interface JlptSpeakerArrow {
  /** Horizontal coordinate in percentage (0-100) relative to image */
  x: number;
  /** Vertical coordinate in percentage (0-100) relative to image */
  y: number;
  /** Arrow pointing direction toward the speaker */
  direction: JlptArrowDirection;
  /** Optional short label e.g. 'Người nói' */
  label?: string;
}

export interface JlptSessionDef {
  /** 1-based index of official test session (N5-N3: 1..3, N2-N1: 1..2) */
  index: number;
  code: 'vocab' | 'grammar_reading' | 'vocab_grammar_reading' | 'listening';
  titleVi: string;
  titleJa: string;
  durationMinutes: number;
  description: string;
}

export interface JlptMondaiDef {
  id: string;
  /** e.g. "問題1", "問題2"... */
  code: string;
  sessionIndex: number;
  scoringCategory: JlptScoringCategory;
  titleVi: string;
  titleJa: string;
  defaultQuestionCount: number;
  choiceCount: 3 | 4;
  /** True for Mondai 3 (Summary) and Quick Response where question/options stay hidden during audio */
  hideStemDuringAudio?: boolean;
  /** Seconds given to pre-read options before audio plays (e.g. Listening Mondai 2) */
  preReadSeconds?: number;
  hasImage?: boolean;
  hasSpeakerArrow?: boolean;
  /** Split-pane reading layout or multi-question shared audio/passage */
  hasSharedPassage?: boolean;
  audioMode?: 'per_question' | 'per_mondai';
  defaultWeight?: number;
  /** Characteristic JLPT test design notes & common trap patterns */
  characteristicNote: string;
}

export interface JlptScoringSectionSpec {
  id: 'combined_knowledge_reading' | 'language_knowledge' | 'reading' | 'listening';
  titleVi: string;
  titleJa: string;
  categories: JlptScoringCategory[];
  maxScore: number;
  cutoffScore: number;
}

export interface JlptLevelSpec {
  level: JlptLevel;
  totalMinutes: number;
  totalMaxScore: 180;
  totalPassScore: number;
  listeningMondaiCount: 4 | 5;
  sessions: JlptSessionDef[];
  scoringSections: JlptScoringSectionSpec[];
  mondaiTemplates: JlptMondaiDef[];
}

export interface JlptQuestion {
  id: string;
  sessionIndex: number;
  mondaiId: string;
  mondaiCode: string;
  orderInExam: number;
  scoringCategory: JlptScoringCategory;
  /** Main question prompt or underlined sentence */
  prompt: string;
  /** Optional supplementary instruction or Furigana-annotated text */
  promptSub?: string;
  /** Optional shared passage identifier (Reading / N2-N1 Integrated Listening) */
  passageGroupId?: string;
  passageTitle?: string;
  passageText?: string;
  /** Illustration URL (Supabase Storage or data URL / relative SVG path) */
  imageUrl?: string;
  /** Interactive speaker indicator pin on Mondai 4 / picture questions */
  speakerArrow?: JlptSpeakerArrow | null;
  /** Audio track URL (MP3/WAV) */
  audioUrl?: string;
  /** Optional slice start time (seconds) for full-Mondai audio tracks */
  audioStartSec?: number;
  /** Optional slice end time (seconds) */
  audioEndSec?: number;
  /** Optional pre-read countdown override (seconds) */
  preReadSeconds?: number;
  /** 3 or 4 multiple-choice options */
  options: string[];
  /** 0-based index of the correct option */
  correctIndex: number;
  /** Weight used for scaled score approximation */
  weight: number;
  /** Listening dialogue / monologue script */
  script?: string;
  /** Characteristic trap analysis note (Vietnamese) */
  trapNote?: string;
  /** Detailed explanation in Vietnamese */
  explanation?: string;
}

export interface JlptExamPackage {
  id: string;
  title: string;
  subtitle?: string;
  level: JlptLevel;
  kind: JlptExamPackageKind;
  status: JlptExamStatus;
  version: number;
  sessions: JlptSessionDef[];
  mondaiList: JlptMondaiDef[];
  questions: JlptQuestion[];
  passScore: number;
  totalMinutes: number;
  authorName?: string;
  createdAt: string;
  updatedAt: string;
  isBuiltinSample?: boolean;
}

export interface JlptExamSummary {
  id: string;
  title: string;
  subtitle?: string;
  level: JlptLevel;
  kind: JlptExamPackageKind;
  status: JlptExamStatus;
  version: number;
  totalMinutes: number;
  passScore: number;
  sessionCount: number;
  questionCount: number;
  listeningMondaiCount: number;
  authorName?: string;
  updatedAt: string;
  isBuiltinSample?: boolean;
}

export interface JlptSectionScoreResult {
  id: JlptScoringSectionSpec['id'];
  titleVi: string;
  titleJa: string;
  scaledScore: number;
  maxScore: number;
  cutoffScore: number;
  passedCutoff: boolean;
  rawCorrect: number;
  rawTotal: number;
}

export interface JlptMondaiAccuracyResult {
  mondaiId: string;
  mondaiCode: string;
  titleVi: string;
  scoringCategory: JlptScoringCategory;
  sessionIndex: number;
  correctCount: number;
  totalCount: number;
  accuracyPercent: number;
}

export interface JlptSessionStatResult {
  sessionIndex: number;
  titleVi: string;
  correctCount: number;
  totalCount: number;
  accuracyPercent: number;
}

export type JlptVerdictStatus = 'passed' | 'failed_by_sectional_cutoff' | 'failed_by_total';

export interface JlptScoringResult {
  level: JlptLevel;
  totalScaledScore: number;
  totalMaxScore: number;
  totalPassScore: number;
  verdict: JlptVerdictStatus;
  passed: boolean;
  verdictReasonVi: string;
  sections: JlptSectionScoreResult[];
  mondaiBreakdown: JlptMondaiAccuracyResult[];
  sessionBreakdown: JlptSessionStatResult[];
  rawCorrect: number;
  rawTotal: number;
}

export interface JlptDraftState {
  examId: string;
  examVersion: number;
  runMode: JlptExamRunMode;
  /** Optional filter when practicing a specific skill or single Mondai */
  practiceFilter?: {
    scoringCategory?: JlptScoringCategory | 'all';
    mondaiId?: string | 'all';
    instantCheck?: boolean;
    showFurigana?: boolean;
  };
  currentSessionIndex: number;
  lockedSessionIndices: number[];
  sessionRemainingSeconds: Record<number, number>;
  answers: Record<string, number>;
  flaggedQuestionIds: string[];
  scratchpadNotes: Record<string, string>;
  audioPlayCounts: Record<string, number>;
  startedAt: string;
  updatedAt: string;
}

export interface JlptAttemptRecord {
  id: string;
  examId: string;
  examTitle: string;
  level: JlptLevel;
  runMode: JlptExamRunMode;
  practiceScopeLabel?: string;
  answers: Record<string, number>;
  flaggedQuestionIds: string[];
  scratchpadNotes?: Record<string, string>;
  scoring: JlptScoringResult;
  durationSpentSec: number;
  submittedAt: string;
  syncedToCloud: boolean;
}

export interface JlptOfflinePackageMeta {
  examId: string;
  title: string;
  level: JlptLevel;
  version: number;
  mediaCount: number;
  totalBytes: number;
  downloadedAt: string;
}
