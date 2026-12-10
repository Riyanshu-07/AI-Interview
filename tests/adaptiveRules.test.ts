import assert from 'node:assert/strict';
import test from 'node:test';
import {
  clampScore,
  MAX_QUESTIONS,
  MIN_QUESTIONS,
  normalizeDifficulty,
  resolveCompletionBounds,
} from '../src/utils/adaptiveRules.ts';

test('normalizeDifficulty handles casing, whitespace, and invalid values', () => {
  assert.equal(normalizeDifficulty(' intermediate '), 'INTERMEDIATE');
  assert.equal(normalizeDifficulty('advanced'), 'ADVANCED');
  assert.equal(normalizeDifficulty('expert', 'INTERMEDIATE'), 'INTERMEDIATE');
  assert.equal(normalizeDifficulty(null), 'BEGINNER');
});

test('clampScore keeps evaluation metrics bounded between 0 and 100', () => {
  assert.equal(clampScore(84.6), 85);
  assert.equal(clampScore(-12), 0);
  assert.equal(clampScore(140), 100);
  assert.equal(clampScore('not-a-number'), 0);
});

test('resolveCompletionBounds enforces minimum and maximum question limits', () => {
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
