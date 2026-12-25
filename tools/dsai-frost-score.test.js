'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const frost_score = require('./dsai-frost-score');

test('frost-score log scores (v655)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-frost-score-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(frost_score.parseFrostScoreRequest('frost score 9/10'),
    { action: 'log', score: 9 });
  assert.equal(frost_score.weekAverage(frost_score.logFrostScore(dir, 10)), 10);
});
