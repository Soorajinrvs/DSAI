'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const overall_score = require('./dsai-overall-score');

test('overall-score log scores (v352)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-overall-score-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(overall_score.parseOverallScoreRequest('overall score 9/10'),
    { action: 'log', score: 9 });
  assert.equal(overall_score.weekAverage(overall_score.logOverallScore(dir, 10)), 10);
});
