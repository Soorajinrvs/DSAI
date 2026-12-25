'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const climate_score = require('./dsai-climate-score');

test('climate-score log scores (v651)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-climate-score-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(climate_score.parseClimateScoreRequest('climate score 9/10'),
    { action: 'log', score: 9 });
  assert.equal(climate_score.weekAverage(climate_score.logClimateScore(dir, 10)), 10);
});
