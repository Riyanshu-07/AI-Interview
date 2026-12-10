import type { Difficulty } from '../types.ts';

export const MIN_QUESTIONS = 3;
export const MAX_QUESTIONS = 10;
export const LEVELS: Difficulty[] = ['BEGINNER', 'INTERMEDIATE', 'ADVANCED'];

export function normalizeDifficulty(
  value: unknown,
  fallback: Difficulty = 'BEGINNER'
): Difficulty {
  if (typeof value === 'string') {
    const upper = value.trim().toUpperCase() as Difficulty;
    if (LEVELS.includes(upper)) {
      return upper;
    }
  }
  return fallback;
}

export function clampScore(value: unknown): number {
  const num = Number(value);
  if (!Number.isFinite(num)) return 0;
  return Math.max(0, Math.min(100, Math.round(num)));
}

export function resolveCompletionBounds(params: {
  questionNumber: number;
  requestedCompleted: boolean;
  requestedReason?: string;
  requestedNextQuestion?: string | null;
}): {
  completed: boolean;
  completionReason: string;
  nextQuestionText: string;
} {
  const {
    questionNumber,
    requestedCompleted,
    requestedReason,
    requestedNextQuestion,
  } = params;

  let completed = Boolean(requestedCompleted);
  let completionReason =
    requestedReason?.trim() || 'Continuing adaptive assessment.';
  let nextQuestionText =
    typeof requestedNextQuestion === 'string'
      ? requestedNextQuestion.trim()
      : '';

  if (questionNumber >= MAX_QUESTIONS) {
    completed = true;
    nextQuestionText = '';
    completionReason = 'Maximum interview question limit reached.';
  } else if (questionNumber < MIN_QUESTIONS) {
    completed = false;
  }

  if (completed) {
    nextQuestionText = '';
  }

  return { completed, completionReason, nextQuestionText };
}
