'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const afternoon_score = require('./dsai-afternoon-score');

test('afternoon-score log scores (v644)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-afternoon-score-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(afternoon_score.parseAfternoonScoreRequest('afternoon score 9/10'),
    { action: 'log', score: 9 });
  assert.equal(afternoon_score.weekAverage(afternoon_score.logAfternoonScore(dir, 10)), 10);
});
