'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const star_score = require('./dsai-star-score');

test('star-score log scores (v624)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-star-score-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(star_score.parseStarScoreRequest('star score 9/10'),
    { action: 'log', score: 9 });
  assert.equal(star_score.weekAverage(star_score.logStarScore(dir, 10)), 10);
});
