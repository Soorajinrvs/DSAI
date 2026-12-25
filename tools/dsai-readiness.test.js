'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const readiness = require('./dsai-readiness');

test('readiness log scores (v295)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-readiness-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(readiness.parseReadinessRequest('readiness 8/10'),
    { action: 'log', score: 8 });
  assert.equal(readiness.weekAverage(readiness.logReadiness(dir, 9)), 9);
});
