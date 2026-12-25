'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const yearning = require('./dsai-yearning');

test('yearning log scores (v443)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-yearning-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(yearning.parseYearningRequest('yearning 9/10'),
    { action: 'log', score: 9 });
  assert.equal(yearning.weekAverage(yearning.logYearning(dir, 10)), 10);
});
