'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const ray_score = require('./dsai-ray-score');

test('ray-score log scores (v678)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-ray-score-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(ray_score.parseRayScoreRequest('ray score 9/10'),
    { action: 'log', score: 9 });
  assert.equal(ray_score.weekAverage(ray_score.logRayScore(dir, 10)), 10);
});
