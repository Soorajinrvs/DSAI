'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const river_score = require('./dsai-river-score');

test('river-score log scores (v619)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-river-score-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(river_score.parseRiverScoreRequest('river score 9/10'),
    { action: 'log', score: 9 });
  assert.equal(river_score.weekAverage(river_score.logRiverScore(dir, 10)), 10);
});
