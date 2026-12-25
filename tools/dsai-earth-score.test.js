'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const earth_score = require('./dsai-earth-score');

test('earth-score log scores (v614)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-earth-score-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(earth_score.parseEarthScoreRequest('earth score 9/10'),
    { action: 'log', score: 9 });
  assert.equal(earth_score.weekAverage(earth_score.logEarthScore(dir, 10)), 10);
});
