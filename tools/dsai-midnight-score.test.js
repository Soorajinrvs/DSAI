'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const midnight_score = require('./dsai-midnight-score');

test('midnight-score log scores (v643)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-midnight-score-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(midnight_score.parseMidnightScoreRequest('midnight score 9/10'),
    { action: 'log', score: 9 });
  assert.equal(midnight_score.weekAverage(midnight_score.logMidnightScore(dir, 10)), 10);
});
