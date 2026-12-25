'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const spring_score = require('./dsai-spring-score');

test('spring-score log scores (v645)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-spring-score-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(spring_score.parseSpringScoreRequest('spring score 9/10'),
    { action: 'log', score: 9 });
  assert.equal(spring_score.weekAverage(spring_score.logSpringScore(dir, 10)), 10);
});
