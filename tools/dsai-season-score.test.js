'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const season_score = require('./dsai-season-score');

test('season-score log scores (v649)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-season-score-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(season_score.parseSeasonScoreRequest('season score 9/10'),
    { action: 'log', score: 9 });
  assert.equal(season_score.weekAverage(season_score.logSeasonScore(dir, 10)), 10);
});
