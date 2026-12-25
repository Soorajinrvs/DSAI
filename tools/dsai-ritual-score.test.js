'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const ritual_score = require('./dsai-ritual-score');

test('ritual-score log scores (v558)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-ritual-score-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(ritual_score.parseRitualScoreRequest('ritual score 9/10'),
    { action: 'log', score: 9 });
  assert.equal(ritual_score.weekAverage(ritual_score.logRitualScore(dir, 10)), 10);
});
