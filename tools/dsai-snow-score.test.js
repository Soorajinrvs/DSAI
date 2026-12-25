'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const snow_score = require('./dsai-snow-score');

test('snow-score log scores (v627)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-snow-score-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(snow_score.parseSnowScoreRequest('snow score 9/10'),
    { action: 'log', score: 9 });
  assert.equal(snow_score.weekAverage(snow_score.logSnowScore(dir, 10)), 10);
});
