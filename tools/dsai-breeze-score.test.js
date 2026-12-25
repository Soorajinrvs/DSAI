'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const breeze_score = require('./dsai-breeze-score');

test('breeze-score log scores (v654)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-breeze-score-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(breeze_score.parseBreezeScoreRequest('breeze score 9/10'),
    { action: 'log', score: 9 });
  assert.equal(breeze_score.weekAverage(breeze_score.logBreezeScore(dir, 10)), 10);
});
