'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const eco_score = require('./dsai-eco-score');

test('eco-score log scores (v380)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-eco-score-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(eco_score.parseEcoScoreRequest('eco score 9/10'),
    { action: 'log', score: 9 });
  assert.equal(eco_score.weekAverage(eco_score.logEcoScore(dir, 10)), 10);
});
