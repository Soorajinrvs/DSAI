'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const work_score = require('./dsai-work-score');

test('work-score log scores (v345)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-work-score-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(work_score.parseWorkScoreRequest('work score 9/10'),
    { action: 'log', score: 9 });
  assert.equal(work_score.weekAverage(work_score.logWorkScore(dir, 10)), 10);
});
