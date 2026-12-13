import assert from 'node:assert/strict';
import test from 'node:test';
import {
  analyzeSpeechDelivery,
  formatDurationClock,
} from '../src/utils/speechCoaching.ts';

test('formatDurationClock renders mm:ss zero-padded output', () => {
  assert.equal(formatDurationClock(0), '00:00');
  assert.equal(formatDurationClock(9), '00:09');
  assert.equal(formatDurationClock(75), '01:15');
  assert.equal(formatDurationClock(-4), '00:00');
});

test('analyzeSpeechDelivery computes WPM and detects filler phrases', () => {
  const sample =
    'Um, I basically use constructor injection in Spring Boot, and actually HikariCP manages the connection pool.';
  const result = analyzeSpeechDelivery(sample, 10);

  assert.equal(result.wordCount, 16);
  assert.equal(result.fillerCount, 3);
  assert.equal(result.wpm, 96);
  assert.equal(result.paceTone, 'neutral');
});

test('analyzeSpeechDelivery flags ideal speaking pace between 105 and 155 WPM', () => {
  const words = new Array(25).fill('service').join(' ');
  const result = analyzeSpeechDelivery(words, 12);

  assert.equal(result.wpm, 125);
  assert.equal(result.paceTone, 'nominal');
  assert.equal(result.fillerCount, 0);
});

test('analyzeSpeechDelivery handles empty transcripts and short durations safely', () => {
  const emptyResult = analyzeSpeechDelivery('   ', 10);
  assert.equal(emptyResult.wordCount, 0);
  assert.equal(emptyResult.fillerCount, 0);
  assert.equal(emptyResult.wpm, null);
  assert.equal(emptyResult.paceTone, 'neutral');

  const shortDuration = analyzeSpeechDelivery('Short draft answer', 0);
  assert.equal(shortDuration.wordCount, 3);
  assert.equal(shortDuration.wpm, null);
  assert.equal(shortDuration.paceLabel, 'Concise draft');
});

test('analyzeSpeechDelivery flags elevated pace above 155 WPM', () => {
  const words = new Array(30).fill('cache').join(' ');
  const result = analyzeSpeechDelivery(words, 10);

  assert.equal(result.wpm, 180);
  assert.equal(result.paceTone, 'elevated');
});
