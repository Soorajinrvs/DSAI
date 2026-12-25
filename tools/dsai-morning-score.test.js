'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const morning_score = require('./dsai-morning-score');

test('morning-score log scores (v639)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-morning-score-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(morning_score.parseMorningScoreRequest('morning score 9/10'),
    { action: 'log', score: 9 });
  assert.equal(morning_score.weekAverage(morning_score.logMorningScore(dir, 10)), 10);
});
