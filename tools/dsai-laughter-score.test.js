'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const laughter_score = require('./dsai-laughter-score');

test('laughter-score log scores (v527)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-laughter-score-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(laughter_score.parseLaughterScoreRequest('laughter score 9/10'),
    { action: 'log', score: 9 });
  assert.equal(laughter_score.weekAverage(laughter_score.logLaughterScore(dir, 10)), 10);
});
