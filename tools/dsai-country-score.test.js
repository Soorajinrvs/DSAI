'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const country_score = require('./dsai-country-score');

test('country-score log scores (v612)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-country-score-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(country_score.parseCountryScoreRequest('country score 9/10'),
    { action: 'log', score: 9 });
  assert.equal(country_score.weekAverage(country_score.logCountryScore(dir, 10)), 10);
});
