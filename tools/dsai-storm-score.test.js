'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const storm_score = require('./dsai-storm-score');

test('storm-score log scores (v629)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-storm-score-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(storm_score.parseStormScoreRequest('storm score 9/10'),
    { action: 'log', score: 9 });
  assert.equal(storm_score.weekAverage(storm_score.logStormScore(dir, 10)), 10);
});
