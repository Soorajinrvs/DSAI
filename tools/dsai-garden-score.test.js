'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const garden_score = require('./dsai-garden-score');

test('garden-score log scores (v618)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-garden-score-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(garden_score.parseGardenScoreRequest('garden score 9/10'),
    { action: 'log', score: 9 });
  assert.equal(garden_score.weekAverage(garden_score.logGardenScore(dir, 10)), 10);
});
