'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const flicker_score = require('./dsai-flicker-score');

test('flicker-score log scores (v675)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-flicker-score-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(flicker_score.parseFlickerScoreRequest('flicker score 9/10'),
    { action: 'log', score: 9 });
  assert.equal(flicker_score.weekAverage(flicker_score.logFlickerScore(dir, 10)), 10);
});
