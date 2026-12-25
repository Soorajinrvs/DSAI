'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const method_score = require('./dsai-method-score');

test('method-score log scores (v555)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-method-score-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(method_score.parseMethodScoreRequest('method score 9/10'),
    { action: 'log', score: 9 });
  assert.equal(method_score.weekAverage(method_score.logMethodScore(dir, 10)), 10);
});
