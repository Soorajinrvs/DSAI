'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const halo_score = require('./dsai-halo-score');

test('halo-score log scores (v679)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-halo-score-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(halo_score.parseHaloScoreRequest('halo score 9/10'),
    { action: 'log', score: 9 });
  assert.equal(halo_score.weekAverage(halo_score.logHaloScore(dir, 10)), 10);
});
