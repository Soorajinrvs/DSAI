'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const nature_score = require('./dsai-nature-score');

test('nature-score log scores (v615)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-nature-score-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(nature_score.parseNatureScoreRequest('nature score 9/10'),
    { action: 'log', score: 9 });
  assert.equal(nature_score.weekAverage(nature_score.logNatureScore(dir, 10)), 10);
});
