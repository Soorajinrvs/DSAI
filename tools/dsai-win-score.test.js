'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const win_score = require('./dsai-win-score');

test('win-score log scores (v418)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-win-score-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(win_score.parseWinScoreRequest('win score 9/10'),
    { action: 'log', score: 9 });
  assert.equal(win_score.weekAverage(win_score.logWinScore(dir, 10)), 10);
});
