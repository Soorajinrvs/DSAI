'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const care_score = require('./dsai-care-score');

test('care-score log scores (v428)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-care-score-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(care_score.parseCareScoreRequest('care score 9/10'),
    { action: 'log', score: 9 });
  assert.equal(care_score.weekAverage(care_score.logCareScore(dir, 10)), 10);
});
