'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const sunrise_score = require('./dsai-sunrise-score');

test('sunrise-score log scores (v633)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-sunrise-score-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(sunrise_score.parseSunriseScoreRequest('sunrise score 9/10'),
    { action: 'log', score: 9 });
  assert.equal(sunrise_score.weekAverage(sunrise_score.logSunriseScore(dir, 10)), 10);
});
