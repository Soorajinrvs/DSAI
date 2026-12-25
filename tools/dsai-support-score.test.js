'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const support_score = require('./dsai-support-score');

test('support-score log scores (v427)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-support-score-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(support_score.parseSupportScoreRequest('support score 9/10'),
    { action: 'log', score: 9 });
  assert.equal(support_score.weekAverage(support_score.logSupportScore(dir, 10)), 10);
});
