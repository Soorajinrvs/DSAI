'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const daylight_score = require('./dsai-daylight-score');

test('daylight-score log scores (v638)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-daylight-score-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(daylight_score.parseDaylightScoreRequest('daylight score 9/10'),
    { action: 'log', score: 9 });
  assert.equal(daylight_score.weekAverage(daylight_score.logDaylightScore(dir, 10)), 10);
});
