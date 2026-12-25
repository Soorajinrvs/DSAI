'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const world_score = require('./dsai-world-score');

test('world-score log scores (v613)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-world-score-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(world_score.parseWorldScoreRequest('world score 9/10'),
    { action: 'log', score: 9 });
  assert.equal(world_score.weekAverage(world_score.logWorldScore(dir, 10)), 10);
});
