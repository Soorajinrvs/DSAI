'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const sky_score = require('./dsai-sky-score');

test('sky-score log scores (v621)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-sky-score-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(sky_score.parseSkyScoreRequest('sky score 9/10'),
    { action: 'log', score: 9 });
  assert.equal(sky_score.weekAverage(sky_score.logSkyScore(dir, 10)), 10);
});
