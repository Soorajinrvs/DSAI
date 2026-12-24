'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const bills = require('./dsai-bills');

test('bills due tracking (v174)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-bills-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(bills.parseBillRequest('bill electricity $180 due 15/01/2027'),
    { action: 'add', name: 'electricity', amount: 180, due: '2027-01-15' });
  bills.addBill(dir, 'electricity', 180, '2027-01-15');
  assert.match(bills.formatBills(bills.loadBills(dir),
    new Date('2026-12-24T10:00:00')), /due in 22 days/);
});
