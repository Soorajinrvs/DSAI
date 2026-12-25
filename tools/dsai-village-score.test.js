'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const village_score = require('./dsai-village-score');

test('village-score log scores (v609)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-village-score-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(village_score.parseVillageScoreRequest('village score 9/10'),
    { action: 'log', score: 9 });
  assert.equal(village_score.weekAverage(village_score.logVillageScore(dir, 10)), 10);
});
