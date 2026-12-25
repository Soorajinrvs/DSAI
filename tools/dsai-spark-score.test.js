'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const spark_score = require('./dsai-spark-score');

test('spark-score log scores (v440)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-spark-score-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(spark_score.parseSparkScoreRequest('spark score 9/10'),
    { action: 'log', score: 9 });
  assert.equal(spark_score.weekAverage(spark_score.logSparkScore(dir, 10)), 10);
});
