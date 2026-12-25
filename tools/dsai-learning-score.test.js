'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const learning_score = require('./dsai-learning-score');

test('learning-score log scores (v336)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-learning-score-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(learning_score.parseLearningScoreRequest('learning score 9/10'),
    { action: 'log', score: 9 });
  assert.equal(learning_score.weekAverage(learning_score.logLearningScore(dir, 10)), 10);
});
