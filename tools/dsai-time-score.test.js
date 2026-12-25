'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const time_score = require('./dsai-time-score');

test('time-score log scores (v348)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-time-score-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(time_score.parseTimeScoreRequest('time score 9/10'),
    { action: 'log', score: 9 });
  assert.equal(time_score.weekAverage(time_score.logTimeScore(dir, 10)), 10);
});
