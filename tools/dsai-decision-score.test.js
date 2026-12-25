'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const decision_score = require('./dsai-decision-score');

test('decision-score log scores (v465)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-decision-score-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(decision_score.parseDecisionScoreRequest('decision score 9/10'),
    { action: 'log', score: 9 });
  assert.equal(decision_score.weekAverage(decision_score.logDecisionScore(dir, 10)), 10);
});
