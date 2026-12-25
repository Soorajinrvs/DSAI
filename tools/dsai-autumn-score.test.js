'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const autumn_score = require('./dsai-autumn-score');

test('autumn-score log scores (v647)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-autumn-score-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(autumn_score.parseAutumnScoreRequest('autumn score 9/10'),
    { action: 'log', score: 9 });
  assert.equal(autumn_score.weekAverage(autumn_score.logAutumnScore(dir, 10)), 10);
});
