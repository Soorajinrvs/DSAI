'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const efficiency_score = require('./dsai-efficiency-score');

test('efficiency-score log scores (v563)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-efficiency-score-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(efficiency_score.parseEfficiencyScoreRequest('efficiency score 9/10'),
    { action: 'log', score: 9 });
  assert.equal(efficiency_score.weekAverage(efficiency_score.logEfficiencyScore(dir, 10)), 10);
});
