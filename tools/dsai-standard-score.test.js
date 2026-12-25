'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const standard_score = require('./dsai-standard-score');

test('standard-score log scores (v568)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-standard-score-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(standard_score.parseStandardScoreRequest('standard score 9/10'),
    { action: 'log', score: 9 });
  assert.equal(standard_score.weekAverage(standard_score.logStandardScore(dir, 10)), 10);
});
