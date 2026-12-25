'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const grace_score = require('./dsai-grace-score');

test('grace-score log scores (v576)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-grace-score-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(grace_score.parseGraceScoreRequest('grace score 9/10'),
    { action: 'log', score: 9 });
  assert.equal(grace_score.weekAverage(grace_score.logGraceScore(dir, 10)), 10);
});
