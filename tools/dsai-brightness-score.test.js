'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const brightness_score = require('./dsai-brightness-score');

test('brightness-score log scores (v521)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-brightness-score-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(brightness_score.parseBrightnessScoreRequest('brightness score 9/10'),
    { action: 'log', score: 9 });
  assert.equal(brightness_score.weekAverage(brightness_score.logBrightnessScore(dir, 10)), 10);
});
