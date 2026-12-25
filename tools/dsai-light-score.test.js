'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const light_score = require('./dsai-light-score');

test('light-score log scores (v661)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-light-score-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(light_score.parseLightScoreRequest('light score 9/10'),
    { action: 'log', score: 9 });
  assert.equal(light_score.weekAverage(light_score.logLightScore(dir, 10)), 10);
});
