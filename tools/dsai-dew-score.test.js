'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const dew_score = require('./dsai-dew-score');

test('dew-score log scores (v656)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-dew-score-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(dew_score.parseDewScoreRequest('dew score 9/10'),
    { action: 'log', score: 9 });
  assert.equal(dew_score.weekAverage(dew_score.logDewScore(dir, 10)), 10);
});
