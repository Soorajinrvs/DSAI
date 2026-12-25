'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const throughput_score = require('./dsai-throughput-score');

test('throughput-score log scores (v566)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-throughput-score-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(throughput_score.parseThroughputScoreRequest('throughput score 9/10'),
    { action: 'log', score: 9 });
  assert.equal(throughput_score.weekAverage(throughput_score.logThroughputScore(dir, 10)), 10);
});
