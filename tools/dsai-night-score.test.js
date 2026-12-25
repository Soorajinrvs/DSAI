'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const night_score = require('./dsai-night-score');

test('night-score log scores (v641)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-night-score-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(night_score.parseNightScoreRequest('night score 9/10'),
    { action: 'log', score: 9 });
  assert.equal(night_score.weekAverage(night_score.logNightScore(dir, 10)), 10);
});
