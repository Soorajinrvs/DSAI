'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const fairness = require('./dsai-fairness');

test('fairness log scores (v394)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-fairness-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(fairness.parseFairnessRequest('fairness 9/10'),
    { action: 'log', score: 9 });
  assert.equal(fairness.weekAverage(fairness.logFairness(dir, 10)), 10);
});
