'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const town_score = require('./dsai-town-score');

test('town-score log scores (v610)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-town-score-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(town_score.parseTownScoreRequest('town score 9/10'),
    { action: 'log', score: 9 });
  assert.equal(town_score.weekAverage(town_score.logTownScore(dir, 10)), 10);
});
