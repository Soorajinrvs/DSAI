'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const fuel = require('./dsai-fuel');

test('fuel log monthly summary (v125)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-fuel-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(fuel.parseFuelRequest('fuel $60 for 40 litres'),
    { action: 'add', cost: 60, litres: 40 });
  const entries = fuel.addFuel(dir, 60, 40);
  assert.equal(fuel.monthSummary(entries).cost, 60);
});
