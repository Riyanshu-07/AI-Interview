import assert from 'node:assert/strict';
import test from 'node:test';
import {
  clampDurationMinutes,
  clampQuestionCount,
  clampScore,
  MAX_QUESTIONS,
  MIN_QUESTIONS,
  normalizeDifficulty,
  normalizeExperienceLevel,
  normalizeInterviewType,
  parsePositiveIntId,
  resolveCompletionBounds,
} from '../src/utils/adaptiveRules.ts';

test('normalizeDifficulty handles casing, whitespace, and invalid values', () => {
  assert.equal(normalizeDifficulty(' intermediate '), 'INTERMEDIATE');
  assert.equal(normalizeDifficulty('advanced'), 'ADVANCED');
  assert.equal(normalizeDifficulty('expert', 'INTERMEDIATE'), 'INTERMEDIATE');
  assert.equal(normalizeDifficulty(null), 'BEGINNER');
});

test('normalizeInterviewType and normalizeExperienceLevel sanitize inputs', () => {
  assert.equal(normalizeInterviewType('behavioral'), 'BEHAVIORAL');
  assert.equal(normalizeInterviewType('unknown', 'MIXED'), 'MIXED');
  assert.equal(normalizeExperienceLevel('senior'), 'SENIOR');
  assert.equal(normalizeExperienceLevel('intern', 'ENTRY'), 'ENTRY');
});

test('clampQuestionCount and clampDurationMinutes bound configuration fields', () => {
  assert.equal(clampQuestionCount(1), MIN_QUESTIONS);
  assert.equal(clampQuestionCount(25), MAX_QUESTIONS);
  assert.equal(clampQuestionCount('6'), 6);
  assert.equal(clampDurationMinutes(2), 5);
  assert.equal(clampDurationMinutes(120), 90);
});

test('parsePositiveIntId rejects invalid and negative IDs', () => {
  assert.equal(parsePositiveIntId('1011'), 1011);
  assert.equal(parsePositiveIntId(42), 42);
  assert.equal(parsePositiveIntId('abc'), null);
  assert.equal(parsePositiveIntId('-5'), null);
  assert.equal(parsePositiveIntId(0), null);
});

test('clampScore keeps evaluation metrics bounded between 0 and 100', () => {
  assert.equal(clampScore(84.6), 85);
  assert.equal(clampScore(-12), 0);
  assert.equal(clampScore(140), 100);
  assert.equal(clampScore('not-a-number'), 0);
});

test('resolveCompletionBounds enforces minimum, target, and maximum question limits', () => {
  const earlyFinishAttempt = resolveCompletionBounds({
    questionNumber: MIN_QUESTIONS - 1,
    requestedCompleted: true,
    requestedReason: 'Done early',
    requestedNextQuestion: 'Explain database indexing.',
  });
  assert.equal(earlyFinishAttempt.completed, false);
  assert.equal(
    earlyFinishAttempt.nextQuestionText,
    'Explain database indexing.'
  );

  const customTargetReached = resolveCompletionBounds({
    questionNumber: 5,
    requestedCompleted: false,
    requestedReason: 'Continue',
    requestedNextQuestion: 'Should clear',
    targetQuestionCount: 5,
  });
  assert.equal(customTargetReached.completed, true);
  assert.equal(customTargetReached.nextQuestionText, '');

  const maxLimitReached = resolveCompletionBounds({
    questionNumber: MAX_QUESTIONS,
    requestedCompleted: false,
    requestedReason: 'Continue',
    requestedNextQuestion: 'Should be cleared',
  });
  assert.equal(maxLimitReached.completed, true);
  assert.equal(maxLimitReached.nextQuestionText, '');
  assert.equal(
    maxLimitReached.completionReason,
    'Maximum interview question limit reached.'
  );
});

test('parsePositiveIntId rejects decimal and floating-point values', () => {
  assert.equal(parsePositiveIntId('12.5'), null);
  assert.equal(parsePositiveIntId(12.5), null);
  assert.equal(parsePositiveIntId(' 77 '), 77);
});

test('clampQuestionCount and clampDurationMinutes use fallbacks on non-numeric input', () => {
  assert.equal(clampQuestionCount(undefined), 5);
  assert.equal(clampQuestionCount('invalid', 7), 7);
  assert.equal(clampDurationMinutes(undefined), 20);
  assert.equal(clampDurationMinutes('invalid', 30), 30);
});
