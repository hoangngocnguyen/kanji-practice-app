import { CardReviewDirection, CardStudyMode, SrsState } from './deck';

export interface VocabExampleSentence {
  id: string;
  jp: string;
  kana?: string;
  vi: string;
}

export interface VocabCard {
  id: string;
  folderId: string;
  word: string;
  reading: string;
  meaning: string;
  partOfSpeech?: string;
  hanViet?: string;
  note?: string;
  examples: VocabExampleSentence[];
  cardMode?: CardStudyMode;
  srsState: SrsState;
  reverseSrsState?: SrsState;
  createdAt: number;
  updatedAt: number;
}

export interface VocabReviewItem {
  reviewId: string;
  card: VocabCard;
  direction: CardReviewDirection;
  srsState: SrsState;
}

export interface VocabFolder {
  id: string;
  parentId: string | null;
  name: string;
  description?: string;
  linkedKanjiFolderId?: string | null;
  isPublic?: boolean;
  shareSlug?: string;
  sortOrder: number;
  createdAt: number;
  updatedAt: number;
}

export type VocabPracticeMode = 'flashcard' | 'quiz' | 'fill' | 'cloze' | 'dictation';

export interface VocabDeckExportBundle {
  schemaVersion: 1;
  appName: 'NekoKanjiVocab';
  exportedAt: number;
  rootFolderId: string;
  folders: VocabFolder[];
  cards: VocabCard[];
}
