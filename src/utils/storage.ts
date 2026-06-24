import type { ExamHistoryEntry, UserProgress } from '../types';

const STORAGE_KEY = 'doctor-quiz-progress-v1';

const DEFAULT_PROGRESS: UserProgress = {
  answeredMap: {},
  correctMap: {},
  wrongBook: [],
  wrongCountMap: {},
  favoriteIds: [],
  lastPracticeQuestionId: null,
  examHistory: [],
  totalAnsweredCount: 0,
  totalCorrectCount: 0,
  recentRandomIds: [],
  settings: {
    autoRemoveWrongOnCorrect: true,
  },
};

function isObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function toNumberArray(value: unknown): number[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return value
    .map((item) => Number(item))
    .filter((item) => Number.isFinite(item));
}

function toBooleanMap(value: unknown): Record<string, boolean> {
  if (!isObject(value)) {
    return {};
  }
  const result: Record<string, boolean> = {};
  for (const [key, item] of Object.entries(value)) {
    result[key] = Boolean(item);
  }
  return result;
}

function toNumberMap(value: unknown): Record<string, number> {
  if (!isObject(value)) {
    return {};
  }
  const result: Record<string, number> = {};
  for (const [key, item] of Object.entries(value)) {
    const numberValue = Number(item);
    if (Number.isFinite(numberValue)) {
      result[key] = numberValue;
    }
  }
  return result;
}

function toExamHistory(value: unknown): ExamHistoryEntry[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return value
    .map((item) => {
      if (!isObject(item)) {
        return null;
      }
      const id = typeof item.id === 'string' ? item.id : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
      const createdAt = typeof item.createdAt === 'string' ? item.createdAt : new Date().toISOString();
      const questionIds = toNumberArray(item.questionIds);
      const total = Number(item.total);
      const correct = Number(item.correct);
      const wrong = Number(item.wrong);
      const score = Number(item.score);
      if (![total, correct, wrong, score].every(Number.isFinite)) {
        return null;
      }
      return {
        id,
        createdAt,
        questionIds,
        total,
        correct,
        wrong,
        score,
      };
    })
    .filter((item): item is ExamHistoryEntry => Boolean(item));
}

function normalizeProgress(value: unknown): UserProgress {
  if (!isObject(value)) {
    return structuredClone(DEFAULT_PROGRESS);
  }
  const next: UserProgress = {
    answeredMap: toBooleanMap(value.answeredMap),
    correctMap: toBooleanMap(value.correctMap),
    wrongBook: Array.from(new Set(toNumberArray(value.wrongBook))),
    wrongCountMap: toNumberMap(value.wrongCountMap),
    favoriteIds: Array.from(new Set(toNumberArray(value.favoriteIds))),
    lastPracticeQuestionId: value.lastPracticeQuestionId == null ? null : Number(value.lastPracticeQuestionId),
    examHistory: toExamHistory(value.examHistory),
    totalAnsweredCount: Number(value.totalAnsweredCount) || 0,
    totalCorrectCount: Number(value.totalCorrectCount) || 0,
    recentRandomIds: toNumberArray(value.recentRandomIds).slice(-10),
    settings: {
      autoRemoveWrongOnCorrect:
        isObject(value.settings) && typeof value.settings.autoRemoveWrongOnCorrect === 'boolean'
          ? value.settings.autoRemoveWrongOnCorrect
          : DEFAULT_PROGRESS.settings.autoRemoveWrongOnCorrect,
    },
  };
  if (!Number.isFinite(next.lastPracticeQuestionId as number)) {
    next.lastPracticeQuestionId = null;
  }
  return next;
}

export function loadProgress(): UserProgress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return structuredClone(DEFAULT_PROGRESS);
    }
    return normalizeProgress(JSON.parse(raw));
  } catch {
    return structuredClone(DEFAULT_PROGRESS);
  }
}

export function saveProgress(progress: UserProgress): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota or serialization issues to avoid breaking the UI.
  }
}

export function resetProgress(): UserProgress {
  const next = structuredClone(DEFAULT_PROGRESS);
  saveProgress(next);
  return next;
}

export function exportProgress(progress: UserProgress): string {
  return JSON.stringify(progress, null, 2);
}

export function importProgress(rawJson: string): UserProgress {
  return normalizeProgress(JSON.parse(rawJson));
}

export function downloadProgress(progress: UserProgress, filename = 'doctor-quiz-record.json'): void {
  const blob = new Blob([exportProgress(progress)], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

export function getProgressStorageKey(): string {
  return STORAGE_KEY;
}

