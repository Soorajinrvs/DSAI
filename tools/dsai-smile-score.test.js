'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const smile_score = require('./dsai-smile-score');

test('smile-score log scores (v528)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-smile-score-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(smile_score.parseSmileScoreRequest('smile score 9/10'),
    { action: 'log', score: 9 });
  assert.equal(smile_score.weekAverage(smile_score.logSmileScore(dir, 10)), 10);
});
