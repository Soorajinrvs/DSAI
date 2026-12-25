'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const week_score = require('./dsai-week-score');

test('week-score log scores (v350)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-week-score-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(week_score.parseWeekScoreRequest('week score 9/10'),
    { action: 'log', score: 9 });
  assert.equal(week_score.weekAverage(week_score.logWeekScore(dir, 10)), 10);
});
