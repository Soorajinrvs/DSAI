'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const framework_score = require('./dsai-framework-score');

test('framework-score log scores (v560)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-framework-score-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(framework_score.parseFrameworkScoreRequest('framework score 9/10'),
    { action: 'log', score: 9 });
  assert.equal(framework_score.weekAverage(framework_score.logFrameworkScore(dir, 10)), 10);
});
