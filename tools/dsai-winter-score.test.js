'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const winter_score = require('./dsai-winter-score');

test('winter-score log scores (v648)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-winter-score-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(winter_score.parseWinterScoreRequest('winter score 9/10'),
    { action: 'log', score: 9 });
  assert.equal(winter_score.weekAverage(winter_score.logWinterScore(dir, 10)), 10);
});
