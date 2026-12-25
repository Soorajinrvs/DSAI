'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const mist_score = require('./dsai-mist-score');

test('mist-score log scores (v657)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-mist-score-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(mist_score.parseMistScoreRequest('mist score 9/10'),
    { action: 'log', score: 9 });
  assert.equal(mist_score.weekAverage(mist_score.logMistScore(dir, 10)), 10);
});
