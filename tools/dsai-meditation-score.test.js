'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const meditation_score = require('./dsai-meditation-score');

test('meditation-score log scores (v477)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-meditation-score-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(meditation_score.parseMeditationScoreRequest('meditation score 9/10'),
    { action: 'log', score: 9 });
  assert.equal(meditation_score.weekAverage(meditation_score.logMeditationScore(dir, 10)), 10);
});
