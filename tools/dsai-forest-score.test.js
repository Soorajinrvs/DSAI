'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const forest_score = require('./dsai-forest-score');

test('forest-score log scores (v617)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-forest-score-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(forest_score.parseForestScoreRequest('forest score 9/10'),
    { action: 'log', score: 9 });
  assert.equal(forest_score.weekAverage(forest_score.logForestScore(dir, 10)), 10);
});
