'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const memory_score = require('./dsai-memory-score');

test('memory-score log scores (v455)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-memory-score-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(memory_score.parseMemoryScoreRequest('memory score 9/10'),
    { action: 'log', score: 9 });
  assert.equal(memory_score.weekAverage(memory_score.logMemoryScore(dir, 10)), 10);
});
