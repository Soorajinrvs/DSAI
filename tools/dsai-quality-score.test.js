'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const quality_score = require('./dsai-quality-score');

test('quality-score log scores (v567)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-quality-score-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(quality_score.parseQualityScoreRequest('quality score 9/10'),
    { action: 'log', score: 9 });
  assert.equal(quality_score.weekAverage(quality_score.logQualityScore(dir, 10)), 10);
});
