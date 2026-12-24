'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const inventory = require('./dsai-inventory');

test('home inventory total (v168)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-inventory-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(inventory.parseInventoryRequest('inventory laptop $1500'),
    { action: 'add', name: 'laptop', value: 1500 });
  inventory.addItem(dir, 'laptop', 1500);
  const items = inventory.addItem(dir, 'bike', 500);
  assert.match(inventory.formatInventory(items), /Total value: \*\*\$2000\.00\*\*/);
});
