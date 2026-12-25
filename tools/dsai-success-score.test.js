'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const success_score = require('./dsai-success-score');

test('success-score log scores (v417)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-success-score-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(success_score.parseSuccessScoreRequest('success score 9/10'),
    { action: 'log', score: 9 });
  assert.equal(success_score.weekAverage(success_score.logSuccessScore(dir, 10)), 10);
});
