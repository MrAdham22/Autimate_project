process.env.DB_HOST ||= '127.0.0.1';
process.env.DB_USER ||= 'test';
process.env.DB_PASSWORD ||= 'test';
process.env.DB_NAME ||= 'autimate_test';
process.env.JWT_SECRET ||= 'test-secret-that-is-at-least-32-characters-long';

const { test, after } = require('node:test');
const assert = require('node:assert/strict');
const pool = require('../config/database');
const { ruleBasedInsights } = require('../services/aiService');

after(() => pool.end());

const summary = {
  Routine: { plays: 14, accuracy: 62, trend: 12 },
  Emotion: { plays: 14, accuracy: 81, trend: 3 },
  Memory: { plays: 6, accuracy: 48, trend: -8 },
};

test('rule-based insights mention progress, strengths and weak spots', () => {
  const list = ruleBasedInsights(summary, 'en');
  assert.ok(list.length >= 2 && list.length <= 4);
  assert.match(list[0], /Routine.*12 points/);
  assert.ok(list.some((s) => /Emotion.*strength/.test(s)));
  assert.ok(list.some((s) => /Memory.*extra support/.test(s)));
});

test('rule-based insights are written in Arabic when asked', () => {
  const list = ruleBasedInsights(summary, 'ar');
  assert.ok(list.every((s) => /[؀-ۿ]/.test(s)));
});

test('a single lucky session is not called a strength', () => {
  const list = ruleBasedInsights(
    { Routine: { plays: 1, accuracy: 100, trend: null }, Emotion: { plays: 10, accuracy: 60, trend: 0 } },
    'en'
  );
  assert.ok(!list.some((s) => /Routine.*strength/.test(s)));
});

test('a child with no games gets a getting-started tip', () => {
  const list = ruleBasedInsights({ Routine: { plays: 0, accuracy: null, trend: null } }, 'en');
  assert.equal(list.length, 1);
  assert.match(list[0], /No games played yet/);
});
