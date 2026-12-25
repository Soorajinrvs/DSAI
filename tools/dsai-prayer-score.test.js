'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const prayer_score = require('./dsai-prayer-score');

test('prayer-score log scores (v478)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-prayer-score-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(prayer_score.parsePrayerScoreRequest('prayer score 9/10'),
    { action: 'log', score: 9 });
  assert.equal(prayer_score.weekAverage(prayer_score.logPrayerScore(dir, 10)), 10);
});
