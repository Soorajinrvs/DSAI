'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const moon_score = require('./dsai-moon-score');

test('moon-score log scores (v623)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-moon-score-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(moon_score.parseMoonScoreRequest('moon score 9/10'),
    { action: 'log', score: 9 });
  assert.equal(moon_score.weekAverage(moon_score.logMoonScore(dir, 10)), 10);
});
