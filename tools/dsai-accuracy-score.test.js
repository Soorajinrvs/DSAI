'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const accuracy_score = require('./dsai-accuracy-score');

test('accuracy-score log scores (v550)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-accuracy-score-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(accuracy_score.parseAccuracyScoreRequest('accuracy score 9/10'),
    { action: 'log', score: 9 });
  assert.equal(accuracy_score.weekAverage(accuracy_score.logAccuracyScore(dir, 10)), 10);
});
