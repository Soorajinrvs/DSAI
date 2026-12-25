'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const charm_score = require('./dsai-charm-score');

test('charm-score log scores (v582)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-charm-score-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(charm_score.parseCharmScoreRequest('charm score 9/10'),
    { action: 'log', score: 9 });
  assert.equal(charm_score.weekAverage(charm_score.logCharmScore(dir, 10)), 10);
});
