'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const recall = require('./dsai-recall');

test('recall log scores (v456)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-recall-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(recall.parseRecallRequest('recall 9/10'),
    { action: 'log', score: 9 });
  assert.equal(recall.weekAverage(recall.logRecall(dir, 10)), 10);
});
