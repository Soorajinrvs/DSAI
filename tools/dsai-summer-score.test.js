'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const summer_score = require('./dsai-summer-score');

test('summer-score log scores (v646)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-summer-score-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(summer_score.parseSummerScoreRequest('summer score 9/10'),
    { action: 'log', score: 9 });
  assert.equal(summer_score.weekAverage(summer_score.logSummerScore(dir, 10)), 10);
});
