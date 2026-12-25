'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const service_score = require('./dsai-service-score');

test('service-score log scores (v405)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-service-score-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(service_score.parseServiceScoreRequest('service score 9/10'),
    { action: 'log', score: 9 });
  assert.equal(service_score.weekAverage(service_score.logServiceScore(dir, 10)), 10);
});
