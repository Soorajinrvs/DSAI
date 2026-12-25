'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const harmony_score = require('./dsai-harmony-score');

test('harmony-score log scores (v596)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-harmony-score-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(harmony_score.parseHarmonyScoreRequest('harmony score 9/10'),
    { action: 'log', score: 9 });
  assert.equal(harmony_score.weekAverage(harmony_score.logHarmonyScore(dir, 10)), 10);
});
