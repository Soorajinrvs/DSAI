'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const cloud_score = require('./dsai-cloud-score');

test('cloud-score log scores (v628)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-cloud-score-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(cloud_score.parseCloudScoreRequest('cloud score 9/10'),
    { action: 'log', score: 9 });
  assert.equal(cloud_score.weekAverage(cloud_score.logCloudScore(dir, 10)), 10);
});
