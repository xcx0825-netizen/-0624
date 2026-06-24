export type AnswerKey = 'A' | 'B' | 'C' | 'D' | 'E';

export type AnswerOptionMap = Record<AnswerKey, string>;

export interface Question {
  id: number;
  stem: string;
  options: AnswerOptionMap;
  answer: AnswerKey;
  category: string;
  explanation: string;
}

export interface ExamAnswerDetail {
  questionId: number;
  selectedAnswer: AnswerKey | null;
  correctAnswer: AnswerKey;
  isCorrect: boolean;
}

export interface ExamHistoryEntry {
  id: string;
  createdAt: string;
  questionIds: number[];
  total: number;
  correct: number;
  wrong: number;
  score: number;
}

export interface UserSettings {
  autoRemoveWrongOnCorrect: boolean;
}

export interface UserProgress {
  answeredMap: Record<string, boolean>;
  correctMap: Record<string, boolean>;
  wrongBook: number[];
  wrongCountMap: Record<string, number>;
  favoriteIds: number[];
  lastPracticeQuestionId: number | null;
  examHistory: ExamHistoryEntry[];
  totalAnsweredCount: number;
  totalCorrectCount: number;
  recentRandomIds: number[];
  settings: UserSettings;
}

export interface QuizStats {
  totalQuestions: number;
  answeredCount: number;
  correctCount: number;
  wrongCount: number;
  favoriteCount: number;
  accuracy: number;
}

export interface PracticeContext {
  source: 'all' | 'wrongbook' | 'favorites' | 'custom';
  title: string;
  questionIds?: number[];
  focusQuestionId?: number | null;
  randomMode?: boolean;
  onlyUnanswered?: boolean;
}

export interface SearchResultItem {
  question: Question;
  snippet: string;
}

export interface ParsedQuestionsReport {
  sourceFile: string;
  totalParsed: number;
  missingStemIds: number[];
  missingOptionIds: number[];
  missingAnswerIds: number[];
  invalidAnswerIds: number[];
  duplicateIds: number[];
  failedFragments: string[];
  previews: string[];
  expectedTotal?: number | null;
}

