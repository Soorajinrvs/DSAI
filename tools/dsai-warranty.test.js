'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const warranty = require('./dsai-warranty');

test('warranty expiry tracking (v127)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-warranty-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(warranty.parseWarrantyRequest('warranty fridge expires 15/01/2028'),
    { action: 'add', item: 'fridge', expires: '2028-01-15' });
  const list = warranty.addWarranty(dir, 'fridge', '2028-01-15');
  assert.match(warranty.formatWarranties(list, new Date('2026-12-24T10:00:00')),
    /days left/);
});

test('document expiry phrasing (v128)', () => {
  assert.deepEqual(warranty.parseWarrantyRequest('my passport expires 15/01/2030'),
    { action: 'add', item: 'passport', expires: '2030-01-15' });
});
