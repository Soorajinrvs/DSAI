'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const debts = require('./dsai-debts');

test('debts owed both ways (v164)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-debts-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(debts.parseDebtRequest('Alex owes me $20'),
    { action: 'add', who: 'Alex', amount: 20 });
  assert.deepEqual(debts.parseDebtRequest('I owe Sam $15'),
    { action: 'add', who: 'Sam', amount: -15 });
  debts.addDebt(dir, 'Alex', 20);
  assert.match(debts.formatDebts(debts.loadDebts(dir)), /Alex owes you/);
});
