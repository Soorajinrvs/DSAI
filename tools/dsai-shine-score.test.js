'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const shine_score = require('./dsai-shine-score');

test('shine-score log scores (v664)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-shine-score-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(shine_score.parseShineScoreRequest('shine score 9/10'),
    { action: 'log', score: 9 });
  assert.equal(shine_score.weekAverage(shine_score.logShineScore(dir, 10)), 10);
});
