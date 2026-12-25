'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const humidity_score = require('./dsai-humidity-score');

test('humidity-score log scores (v653)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-humidity-score-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(humidity_score.parseHumidityScoreRequest('humidity score 9/10'),
    { action: 'log', score: 9 });
  assert.equal(humidity_score.weekAverage(humidity_score.logHumidityScore(dir, 10)), 10);
});
