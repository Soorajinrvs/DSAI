'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const ocean_score = require('./dsai-ocean-score');

test('ocean-score log scores (v616)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-ocean-score-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(ocean_score.parseOceanScoreRequest('ocean score 9/10'),
    { action: 'log', score: 9 });
  assert.equal(ocean_score.weekAverage(ocean_score.logOceanScore(dir, 10)), 10);
});
