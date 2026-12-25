'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const life_score = require('./dsai-life-score');

test('life-score log scores (v351)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-life-score-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(life_score.parseLifeScoreRequest('life score 9/10'),
    { action: 'log', score: 9 });
  assert.equal(life_score.weekAverage(life_score.logLifeScore(dir, 10)), 10);
});
