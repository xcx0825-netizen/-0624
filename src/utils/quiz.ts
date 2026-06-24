import type {
  AnswerKey,
  ExamAnswerDetail,
  ExamHistoryEntry,
  Question,
  QuizStats,
  UserProgress,
} from '../types';
import { sampleUnique, shuffleArray } from './shuffle';

const ANSWER_KEYS: AnswerKey[] = ['A', 'B', 'C', 'D', 'E'];

export function getQuestionIndexMap(questions: Question[]): Map<number, number> {
  return new Map(questions.map((question, index) => [question.id, index]));
}

export function getQuestionById(questions: Question[], id: number | null | undefined): Question | undefined {
  if (typeof id !== 'number') {
    return undefined;
  }
  return questions.find((question) => question.id === id);
}

export function orderedQuestions(questions: Question[], questionIds?: number[]): Question[] {
  if (!questionIds || questionIds.length === 0) {
    return [...questions].sort((a, b) => a.id - b.id);
  }
  const byId = new Map(questions.map((question) => [question.id, question]));
  return questionIds.map((id) => byId.get(id)).filter((item): item is Question => Boolean(item));
}

export function filterQuestionIds(
  questions: Question[],
  progress: UserProgress,
  options: {
    onlyUnanswered?: boolean;
    subsetIds?: number[];
  } = {},
): number[] {
  const pool = options.subsetIds && options.subsetIds.length > 0 ? options.subsetIds : questions.map((question) => question.id);
  if (!options.onlyUnanswered) {
    return [...pool];
  }
  return pool.filter((id) => !progress.answeredMap[String(id)]);
}

export function pickRandomQuestionId(
  questions: Question[],
  progress: UserProgress,
  recentLimit = 10,
  poolIds?: number[],
): number | null {
  const pool = (poolIds && poolIds.length > 0 ? poolIds : questions.map((question) => question.id)).filter(
    (id) => !progress.recentRandomIds.slice(-recentLimit).includes(id),
  );
  const source = pool.length > 0 ? pool : poolIds && poolIds.length > 0 ? poolIds : questions.map((question) => question.id);
  if (source.length === 0) {
    return null;
  }
  return shuffleArray(source)[0] ?? null;
}

export function summarizeText(text: string, maxLength = 80): string {
  const normalized = text.replace(/\s+/g, ' ').trim();
  if (normalized.length <= maxLength) {
    return normalized;
  }
  return `${normalized.slice(0, maxLength)}...`;
}

export function getQuestionSearchSnippet(question: Question, keyword: string): string {
  const haystack = `${question.stem} ${Object.values(question.options).join(' ')}`;
  const index = haystack.toLowerCase().indexOf(keyword.toLowerCase());
  if (index === -1) {
    return summarizeText(question.stem, 90);
  }
  const start = Math.max(0, index - 18);
  return summarizeText(haystack.slice(start, start + 90), 90);
}

export function searchQuestions(questions: Question[], query: string): { question: Question; snippet: string }[] {
  const trimmed = query.trim();
  if (!trimmed) {
    return [];
  }
  const questionNumber = Number(trimmed);
  const lower = trimmed.toLowerCase();
  return questions
    .filter((question) => {
      const haystack = `${question.id} ${question.stem} ${Object.values(question.options).join(' ')}`.toLowerCase();
      if (!Number.isNaN(questionNumber) && question.id === questionNumber) {
        return true;
      }
      return haystack.includes(lower);
    })
    .slice(0, 200)
    .map((question) => ({ question, snippet: getQuestionSearchSnippet(question, trimmed) }));
}

export function evaluateAnswer(question: Question, selectedAnswer: AnswerKey | null): ExamAnswerDetail {
  return {
    questionId: question.id,
    selectedAnswer,
    correctAnswer: question.answer,
    isCorrect: selectedAnswer === question.answer,
  };
}

export function buildExamQuestionIds(questions: Question[], count: number): number[] {
  const ordered = questions.map((question) => question.id);
  return sampleUnique(ordered, Math.max(1, Math.min(count, ordered.length)));
}

export function scoreExam(details: ExamAnswerDetail[]): { correct: number; wrong: number; score: number } {
  const correct = details.filter((item) => item.isCorrect).length;
  const wrong = details.length - correct;
  const score = details.length === 0 ? 0 : Math.round((correct / details.length) * 100);
  return { correct, wrong, score };
}

export function createExamHistoryEntry(questionIds: number[], details: ExamAnswerDetail[]): ExamHistoryEntry {
  const result = scoreExam(details);
  return {
    id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
    createdAt: new Date().toISOString(),
    questionIds,
    total: questionIds.length,
    correct: result.correct,
    wrong: result.wrong,
    score: result.score,
  };
}

export function getStats(questions: Question[], progress: UserProgress): QuizStats {
  const answeredCount = Object.keys(progress.answeredMap).filter((key) => progress.answeredMap[key]).length;
  const correctCount = Object.keys(progress.correctMap).filter((key) => progress.correctMap[key]).length;
  return {
    totalQuestions: questions.length,
    answeredCount,
    correctCount,
    wrongCount: progress.wrongBook.length,
    favoriteCount: progress.favoriteIds.length,
    accuracy: answeredCount === 0 ? 0 : Math.round((correctCount / answeredCount) * 100),
  };
}

export function sortWrongBookByFrequency(wrongBook: number[], wrongCountMap: Record<string, number>): number[] {
  return [...wrongBook].sort((a, b) => (wrongCountMap[String(b)] ?? 0) - (wrongCountMap[String(a)] ?? 0) || a - b);
}

export function appendRecentRandomIds(progress: UserProgress, questionId: number, recentLimit = 10): UserProgress {
  const next = [...progress.recentRandomIds, questionId];
  return {
    ...progress,
    recentRandomIds: next.slice(-recentLimit),
  };
}

export function markPracticeResult(
  progress: UserProgress,
  question: Question,
  selectedAnswer: AnswerKey | null,
  options: {
    autoRemoveWrongOnCorrect?: boolean;
    source?: 'all' | 'wrongbook' | 'favorites' | 'custom';
    keepWrongBook?: boolean;
  } = {},
): UserProgress {
  const next: UserProgress = {
    ...progress,
    answeredMap: { ...progress.answeredMap, [String(question.id)]: true },
    correctMap: { ...progress.correctMap, [String(question.id)]: selectedAnswer === question.answer },
    totalAnsweredCount: progress.totalAnsweredCount + 1,
    totalCorrectCount: progress.totalCorrectCount + (selectedAnswer === question.answer ? 1 : 0),
  };

  if (selectedAnswer === question.answer) {
    if (options.autoRemoveWrongOnCorrect) {
      next.wrongBook = next.wrongBook.filter((id) => id !== question.id);
    }
  } else {
    if (!next.wrongBook.includes(question.id)) {
      next.wrongBook = [...next.wrongBook, question.id];
    }
    next.wrongCountMap = {
      ...next.wrongCountMap,
      [String(question.id)]: (progress.wrongCountMap[String(question.id)] ?? 0) + 1,
    };
  }

  return next;
}

export function toggleFavorite(progress: UserProgress, questionId: number): UserProgress {
  const exists = progress.favoriteIds.includes(questionId);
  return {
    ...progress,
    favoriteIds: exists ? progress.favoriteIds.filter((id) => id !== questionId) : [...progress.favoriteIds, questionId],
  };
}

export function removeFromWrongBook(progress: UserProgress, questionId: number): UserProgress {
  return {
    ...progress,
    wrongBook: progress.wrongBook.filter((id) => id !== questionId),
  };
}

export function updateWrongBookWithCorrectness(progress: UserProgress, questionId: number, isCorrect: boolean): UserProgress {
  if (!isCorrect) {
    return progress;
  }
  return {
    ...progress,
    wrongBook: progress.wrongBook.filter((id) => id !== questionId),
  };
}

export function buildSubsetQuestionIds(questions: Question[], ids: number[]): Question[] {
  const byId = new Map(questions.map((question) => [question.id, question]));
  return ids.map((id) => byId.get(id)).filter((item): item is Question => Boolean(item));
}

export function ensureQuestionIds(questionIds: number[], questions: Question[]): number[] {
  const allowed = new Set(questions.map((question) => question.id));
  return questionIds.filter((id) => allowed.has(id));
}

export function reorderByMode(questionIds: number[], mode: 'sequential' | 'random' | 'subset' = 'sequential'): number[] {
  if (mode === 'random') {
    return shuffleArray(questionIds);
  }
  return [...questionIds].sort((a, b) => a - b);
}

export function buildPracticePool(
  questions: Question[],
  progress: UserProgress,
  options: {
    onlyUnanswered?: boolean;
    subsetIds?: number[];
    randomMode?: boolean;
  } = {},
): number[] {
  const pool = filterQuestionIds(questions, progress, options);
  return options.randomMode ? shuffleArray(pool) : [...pool].sort((a, b) => a - b);
}

export function normalizeQuestionIds(questionIds: number[]): number[] {
  return Array.from(new Set(questionIds)).sort((a, b) => a - b);
}

export function getRandomizedExamIds(questions: Question[], count: number): number[] {
  return buildExamQuestionIds(questions, count);
}

export const ANSWER_KEYS_ALL = ANSWER_KEYS;

