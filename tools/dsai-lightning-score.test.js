'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const lightning_score = require('./dsai-lightning-score');

test('lightning-score log scores (v631)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-lightning-score-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(lightning_score.parseLightningScoreRequest('lightning score 9/10'),
    { action: 'log', score: 9 });
  assert.equal(lightning_score.weekAverage(lightning_score.logLightningScore(dir, 10)), 10);
});
