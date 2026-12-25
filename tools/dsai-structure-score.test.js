'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const structure_score = require('./dsai-structure-score');

test('structure-score log scores (v559)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-structure-score-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(structure_score.parseStructureScoreRequest('structure score 9/10'),
    { action: 'log', score: 9 });
  assert.equal(structure_score.weekAverage(structure_score.logStructureScore(dir, 10)), 10);
});
