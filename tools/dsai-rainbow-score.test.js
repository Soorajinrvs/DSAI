'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const rainbow_score = require('./dsai-rainbow-score');

test('rainbow-score log scores (v632)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-rainbow-score-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(rainbow_score.parseRainbowScoreRequest('rainbow score 9/10'),
    { action: 'log', score: 9 });
  assert.equal(rainbow_score.weekAverage(rainbow_score.logRainbowScore(dir, 10)), 10);
});
