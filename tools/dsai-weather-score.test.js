'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const weather_score = require('./dsai-weather-score');

test('weather-score log scores (v650)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-weather-score-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(weather_score.parseWeatherScoreRequest('weather score 9/10'),
    { action: 'log', score: 9 });
  assert.equal(weather_score.weekAverage(weather_score.logWeatherScore(dir, 10)), 10);
});
