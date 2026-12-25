'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const day_score = require('./dsai-day-score');

test('day-score log scores (v349)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-day-score-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(day_score.parseDayScoreRequest('day score 9/10'),
    { action: 'log', score: 9 });
  assert.equal(day_score.weekAverage(day_score.logDayScore(dir, 10)), 10);
});
