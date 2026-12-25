'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const precision_score = require('./dsai-precision-score');

test('precision-score log scores (v549)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-precision-score-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(precision_score.parsePrecisionScoreRequest('precision score 9/10'),
    { action: 'log', score: 9 });
  assert.equal(precision_score.weekAverage(precision_score.logPrecisionScore(dir, 10)), 10);
});
