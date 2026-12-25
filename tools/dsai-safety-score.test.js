'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const safety_score = require('./dsai-safety-score');

test('safety-score log scores (v360)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-safety-score-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(safety_score.parseSafetyScoreRequest('safety score 9/10'),
    { action: 'log', score: 9 });
  assert.equal(safety_score.weekAverage(safety_score.logSafetyScore(dir, 10)), 10);
});
