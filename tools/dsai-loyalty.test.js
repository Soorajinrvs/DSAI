'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const loyalty = require('./dsai-loyalty');

test('loyalty log scores (v400)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-loyalty-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(loyalty.parseLoyaltyRequest('loyalty 9/10'),
    { action: 'log', score: 9 });
  assert.equal(loyalty.weekAverage(loyalty.logLoyalty(dir, 10)), 10);
});
