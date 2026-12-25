'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const awareness_score = require('./dsai-awareness-score');

test('awareness-score log scores (v473)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-awareness-score-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(awareness_score.parseAwarenessScoreRequest('awareness score 9/10'),
    { action: 'log', score: 9 });
  assert.equal(awareness_score.weekAverage(awareness_score.logAwarenessScore(dir, 10)), 10);
});
