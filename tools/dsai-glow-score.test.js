'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const glow_score = require('./dsai-glow-score');

test('glow-score log scores (v662)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-glow-score-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(glow_score.parseGlowScoreRequest('glow score 9/10'),
    { action: 'log', score: 9 });
  assert.equal(glow_score.weekAverage(glow_score.logGlowScore(dir, 10)), 10);
});
