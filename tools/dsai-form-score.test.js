'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const form_score = require('./dsai-form-score');

test('form-score log scores (v571)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-form-score-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(form_score.parseFormScoreRequest('form score 9/10'),
    { action: 'log', score: 9 });
  assert.equal(form_score.weekAverage(form_score.logFormScore(dir, 10)), 10);
});
