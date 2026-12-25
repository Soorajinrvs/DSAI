'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const coding = require('./dsai-coding');

test('coding log scores (v339)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-coding-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(coding.parseCodingRequest('coding 9/10'),
    { action: 'log', score: 9 });
  assert.equal(coding.weekAverage(coding.logCoding(dir, 10)), 10);
});
