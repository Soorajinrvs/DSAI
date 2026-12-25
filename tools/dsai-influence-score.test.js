'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const influence_score = require('./dsai-influence-score');

test('influence-score log scores (v584)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-influence-score-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(influence_score.parseInfluenceScoreRequest('influence score 9/10'),
    { action: 'log', score: 9 });
  assert.equal(influence_score.weekAverage(influence_score.logInfluenceScore(dir, 10)), 10);
});
