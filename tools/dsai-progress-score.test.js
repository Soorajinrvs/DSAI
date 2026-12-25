'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const progress_score = require('./dsai-progress-score');

test('progress-score log scores (v415)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-progress-score-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(progress_score.parseProgressScoreRequest('progress score 9/10'),
    { action: 'log', score: 9 });
  assert.equal(progress_score.weekAverage(progress_score.logProgressScore(dir, 10)), 10);
});
