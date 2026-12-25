'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const hail_score = require('./dsai-hail-score');

test('hail-score log scores (v659)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-hail-score-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(hail_score.parseHailScoreRequest('hail score 9/10'),
    { action: 'log', score: 9 });
  assert.equal(hail_score.weekAverage(hail_score.logHailScore(dir, 10)), 10);
});
