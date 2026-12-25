'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const routine_score = require('./dsai-routine-score');

test('routine-score log scores (v556)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-routine-score-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(routine_score.parseRoutineScoreRequest('routine score 9/10'),
    { action: 'log', score: 9 });
  assert.equal(routine_score.weekAverage(routine_score.logRoutineScore(dir, 10)), 10);
});
