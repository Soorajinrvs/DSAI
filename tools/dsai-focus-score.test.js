'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const focusScore = require('./dsai-focus-score');

test('focus score log (v215)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-focus-score-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(focusScore.parseFocusScoreRequest('focus score 8/10'),
    { action: 'log', score: 8 });
  assert.equal(
    focusScore.weekAverage(focusScore.logFocusScore(dir, 9)), 9);
});
