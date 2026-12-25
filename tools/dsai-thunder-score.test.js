'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const thunder_score = require('./dsai-thunder-score');

test('thunder-score log scores (v630)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-thunder-score-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(thunder_score.parseThunderScoreRequest('thunder score 9/10'),
    { action: 'log', score: 9 });
  assert.equal(thunder_score.weekAverage(thunder_score.logThunderScore(dir, 10)), 10);
});
