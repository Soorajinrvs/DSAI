'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const process_score = require('./dsai-process-score');

test('process-score log scores (v561)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-process-score-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(process_score.parseProcessScoreRequest('process score 9/10'),
    { action: 'log', score: 9 });
  assert.equal(process_score.weekAverage(process_score.logProcessScore(dir, 10)), 10);
});
