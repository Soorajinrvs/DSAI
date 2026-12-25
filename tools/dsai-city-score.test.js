'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const city_score = require('./dsai-city-score');

test('city-score log scores (v611)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-city-score-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(city_score.parseCityScoreRequest('city score 9/10'),
    { action: 'log', score: 9 });
  assert.equal(city_score.weekAverage(city_score.logCityScore(dir, 10)), 10);
});
