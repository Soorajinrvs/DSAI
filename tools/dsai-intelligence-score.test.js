'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const intelligence_score = require('./dsai-intelligence-score');

test('intelligence-score log scores (v519)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-intelligence-score-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(intelligence_score.parseIntelligenceScoreRequest('intelligence score 9/10'),
    { action: 'log', score: 9 });
  assert.equal(intelligence_score.weekAverage(intelligence_score.logIntelligenceScore(dir, 10)), 10);
});
