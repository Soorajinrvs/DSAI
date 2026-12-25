'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const style_score = require('./dsai-style-score');

test('style-score log scores (v572)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-style-score-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(style_score.parseStyleScoreRequest('style score 9/10'),
    { action: 'log', score: 9 });
  assert.equal(style_score.weekAverage(style_score.logStyleScore(dir, 10)), 10);
});
