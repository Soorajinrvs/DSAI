'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const balance = require('./dsai-balance');

test('balance log scores (v232)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-balance-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(balance.parseBalanceRequest('balance 8/10'),
    { action: 'log', score: 8 });
  assert.equal(balance.weekAverage(balance.logBalance(dir, 7)), 7);
});
