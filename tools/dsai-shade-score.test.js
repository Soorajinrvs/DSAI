'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const shade_score = require('./dsai-shade-score');

test('shade-score log scores (v660)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-shade-score-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(shade_score.parseShadeScoreRequest('shade score 9/10'),
    { action: 'log', score: 9 });
  assert.equal(shade_score.weekAverage(shade_score.logShadeScore(dir, 10)), 10);
});
