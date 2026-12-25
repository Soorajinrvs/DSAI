'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const mountain_score = require('./dsai-mountain-score');

test('mountain-score log scores (v620)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-mountain-score-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(mountain_score.parseMountainScoreRequest('mountain score 9/10'),
    { action: 'log', score: 9 });
  assert.equal(mountain_score.weekAverage(mountain_score.logMountainScore(dir, 10)), 10);
});
