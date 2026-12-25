'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const courage = require('./dsai-courage');

test('courage log scores (v224)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-courage-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(courage.parseCourageRequest('courage 8/10'),
    { action: 'log', score: 8 });
  assert.equal(courage.weekAverage(courage.logCourage(dir, 9)), 9);
});
