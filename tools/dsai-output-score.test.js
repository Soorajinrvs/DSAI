'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const output_score = require('./dsai-output-score');

test('output-score log scores (v565)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-output-score-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(output_score.parseOutputScoreRequest('output score 9/10'),
    { action: 'log', score: 9 });
  assert.equal(output_score.weekAverage(output_score.logOutputScore(dir, 10)), 10);
});
