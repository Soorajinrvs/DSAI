'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const sunset_score = require('./dsai-sunset-score');

test('sunset-score log scores (v634)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-sunset-score-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(sunset_score.parseSunsetScoreRequest('sunset score 9/10'),
    { action: 'log', score: 9 });
  assert.equal(sunset_score.weekAverage(sunset_score.logSunsetScore(dir, 10)), 10);
});
