import type {
  Difficulty,
  ExperienceLevel,
  InterviewType,
} from '../types.ts';

export const MIN_QUESTIONS = 3;
export const MAX_QUESTIONS = 10;
export const LEVELS: Difficulty[] = ['BEGINNER', 'INTERMEDIATE', 'ADVANCED'];
export const INTERVIEW_TYPES: InterviewType[] = [
  'TECHNICAL',
  'HR',
  'BEHAVIORAL',
  'MIXED',
];
export const EXPERIENCE_LEVELS: ExperienceLevel[] = [
  'ENTRY',
  'MID',
  'SENIOR',
  'LEAD',
];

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

export function normalizeInterviewType(
  value: unknown,
  fallback: InterviewType = 'TECHNICAL'
): InterviewType {
  if (typeof value === 'string') {
    const upper = value.trim().toUpperCase() as InterviewType;
    if (INTERVIEW_TYPES.includes(upper)) {
      return upper;
    }
  }
  return fallback;
}

export function normalizeExperienceLevel(
  value: unknown,
  fallback: ExperienceLevel = 'MID'
): ExperienceLevel {
  if (typeof value === 'string') {
    const upper = value.trim().toUpperCase() as ExperienceLevel;
    if (EXPERIENCE_LEVELS.includes(upper)) {
      return upper;
    }
  }
  return fallback;
}

export function clampQuestionCount(value: unknown, fallback = 5): number {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(MIN_QUESTIONS, Math.min(MAX_QUESTIONS, Math.round(num)));
}

export function clampDurationMinutes(value: unknown, fallback = 20): number {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(5, Math.min(90, Math.round(num)));
}

export function clampScore(value: unknown): number {
  const num = Number(value);
  if (!Number.isFinite(num)) return 0;
  return Math.max(0, Math.min(100, Math.round(num)));
}

export function parsePositiveIntId(value: unknown): number | null {
  if (typeof value === 'number') {
    return Number.isInteger(value) && value > 0 ? value : null;
  }
  if (typeof value === 'string' && /^\d+$/.test(value.trim())) {
    const num = Number(value.trim());
    return Number.isSafeInteger(num) && num > 0 ? num : null;
  }
  return null;
}

export function resolveCompletionBounds(params: {
  questionNumber: number;
  requestedCompleted: boolean;
  requestedReason?: string;
  requestedNextQuestion?: string | null;
  targetQuestionCount?: number;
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
    targetQuestionCount,
  } = params;

  const upperBound = clampQuestionCount(targetQuestionCount, MAX_QUESTIONS);
  let completed = Boolean(requestedCompleted);
  let completionReason =
    requestedReason?.trim() || 'Continuing adaptive assessment.';
  let nextQuestionText =
    typeof requestedNextQuestion === 'string'
      ? requestedNextQuestion.trim()
      : '';

  if (questionNumber >= upperBound) {
    completed = true;
    nextQuestionText = '';
    completionReason =
      upperBound === MAX_QUESTIONS
        ? 'Maximum interview question limit reached.'
        : `Completed all ${upperBound} planned interview questions.`;
  } else if (targetQuestionCount !== undefined && questionNumber < upperBound) {
    // Respect user's explicit target question count unless they manually end early
    completed = false;
  } else if (questionNumber < MIN_QUESTIONS) {
    completed = false;
  }

  if (completed) {
    nextQuestionText = '';
  }

  return { completed, completionReason, nextQuestionText };
}
