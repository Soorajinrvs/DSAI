'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const home_score = require('./dsai-home-score');

test('home-score log scores (v346)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-home-score-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(home_score.parseHomeScoreRequest('home score 9/10'),
    { action: 'log', score: 9 });
  assert.equal(home_score.weekAverage(home_score.logHomeScore(dir, 10)), 10);
});
