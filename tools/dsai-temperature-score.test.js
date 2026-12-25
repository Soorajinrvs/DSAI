'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const temperature_score = require('./dsai-temperature-score');

test('temperature-score log scores (v652)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-temperature-score-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(temperature_score.parseTemperatureScoreRequest('temperature score 9/10'),
    { action: 'log', score: 9 });
  assert.equal(temperature_score.weekAverage(temperature_score.logTemperatureScore(dir, 10)), 10);
});
