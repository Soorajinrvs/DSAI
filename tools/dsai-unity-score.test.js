'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const unity_score = require('./dsai-unity-score');

test('unity-score log scores (v598)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-unity-score-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(unity_score.parseUnityScoreRequest('unity score 9/10'),
    { action: 'log', score: 9 });
  assert.equal(unity_score.weekAverage(unity_score.logUnityScore(dir, 10)), 10);
});
