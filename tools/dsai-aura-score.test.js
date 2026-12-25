'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const aura_score = require('./dsai-aura-score');

test('aura-score log scores (v680)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-aura-score-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(aura_score.parseAuraScoreRequest('aura score 9/10'),
    { action: 'log', score: 9 });
  assert.equal(aura_score.weekAverage(aura_score.logAuraScore(dir, 10)), 10);
});
