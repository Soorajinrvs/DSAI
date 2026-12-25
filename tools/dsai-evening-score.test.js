'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const evening_score = require('./dsai-evening-score');

test('evening-score log scores (v640)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-evening-score-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(evening_score.parseEveningScoreRequest('evening score 9/10'),
    { action: 'log', score: 9 });
  assert.equal(evening_score.weekAverage(evening_score.logEveningScore(dir, 10)), 10);
});
