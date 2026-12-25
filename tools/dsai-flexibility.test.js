'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const flexibility = require('./dsai-flexibility');

test('flexibility log scores (v281)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-flexibility-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(flexibility.parseFlexibilityRequest('flexibility 8/10'),
    { action: 'log', score: 8 });
  assert.equal(flexibility.weekAverage(
    flexibility.logFlexibility(dir, 9)), 9);
});
