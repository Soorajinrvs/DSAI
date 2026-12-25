'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const sparkle_score = require('./dsai-sparkle-score');

test('sparkle-score log scores (v663)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-sparkle-score-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(sparkle_score.parseSparkleScoreRequest('sparkle score 9/10'),
    { action: 'log', score: 9 });
  assert.equal(sparkle_score.weekAverage(sparkle_score.logSparkleScore(dir, 10)), 10);
});
