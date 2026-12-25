'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const system_score = require('./dsai-system-score');

test('system-score log scores (v554)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-system-score-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(system_score.parseSystemScoreRequest('system score 9/10'),
    { action: 'log', score: 9 });
  assert.equal(system_score.weekAverage(system_score.logSystemScore(dir, 10)), 10);
});
