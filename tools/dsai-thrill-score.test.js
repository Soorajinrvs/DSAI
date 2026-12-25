'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const thrill_score = require('./dsai-thrill-score');

test('thrill-score log scores (v534)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-thrill-score-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(thrill_score.parseThrillScoreRequest('thrill score 9/10'),
    { action: 'log', score: 9 });
  assert.equal(thrill_score.weekAverage(thrill_score.logThrillScore(dir, 10)), 10);
});
