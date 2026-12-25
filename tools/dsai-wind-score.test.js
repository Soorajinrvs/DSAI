'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const wind_score = require('./dsai-wind-score');

test('wind-score log scores (v626)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-wind-score-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(wind_score.parseWindScoreRequest('wind score 9/10'),
    { action: 'log', score: 9 });
  assert.equal(wind_score.weekAverage(wind_score.logWindScore(dir, 10)), 10);
});
