'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const dusk_score = require('./dsai-dusk-score');

test('dusk-score log scores (v636)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-dusk-score-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(dusk_score.parseDuskScoreRequest('dusk score 9/10'),
    { action: 'log', score: 9 });
  assert.equal(dusk_score.weekAverage(dusk_score.logDuskScore(dir, 10)), 10);
});
