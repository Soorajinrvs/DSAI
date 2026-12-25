'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const practice_score = require('./dsai-practice-score');

test('practice-score log scores (v412)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-practice-score-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(practice_score.parsePracticeScoreRequest('practice score 9/10'),
    { action: 'log', score: 9 });
  assert.equal(practice_score.weekAverage(practice_score.logPracticeScore(dir, 10)), 10);
});
