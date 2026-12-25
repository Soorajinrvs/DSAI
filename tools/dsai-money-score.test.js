'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const money_score = require('./dsai-money-score');

test('money-score log scores (v347)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-money-score-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(money_score.parseMoneyScoreRequest('money score 9/10'),
    { action: 'log', score: 9 });
  assert.equal(money_score.weekAverage(money_score.logMoneyScore(dir, 10)), 10);
});
