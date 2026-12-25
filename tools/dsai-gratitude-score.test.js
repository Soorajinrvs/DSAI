'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const gratitudeScore = require('./dsai-gratitude-score');

test('gratitude score log (v212)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-gratitude-score-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(
    gratitudeScore.parseGratitudeScoreRequest('gratitude score 9/10'),
    { action: 'log', score: 9 });
  assert.equal(gratitudeScore.weekAverage(
    gratitudeScore.logGratitudeScore(dir, 10)), 10);
});
