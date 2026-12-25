'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const midday_score = require('./dsai-midday-score');

test('midday-score log scores (v642)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-midday-score-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(midday_score.parseMiddayScoreRequest('midday score 9/10'),
    { action: 'log', score: 9 });
  assert.equal(midday_score.weekAverage(midday_score.logMiddayScore(dir, 10)), 10);
});
