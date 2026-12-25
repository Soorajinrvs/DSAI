'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const sensitivity_score = require('./dsai-sensitivity-score');

test('sensitivity-score log scores (v593)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-sensitivity-score-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(sensitivity_score.parseSensitivityScoreRequest('sensitivity score 9/10'),
    { action: 'log', score: 9 });
  assert.equal(sensitivity_score.weekAverage(sensitivity_score.logSensitivityScore(dir, 10)), 10);
});
