'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const rain_score = require('./dsai-rain-score');

test('rain-score log scores (v625)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-rain-score-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(rain_score.parseRainScoreRequest('rain score 9/10'),
    { action: 'log', score: 9 });
  assert.equal(rain_score.weekAverage(rain_score.logRainScore(dir, 10)), 10);
});
