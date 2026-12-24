'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const water = require('./dsai-water');

test('water tracker counts glasses (v102)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-water-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(water.parseWaterRequest('drank a glass of water'),
    { action: 'add', glasses: 1 });
  assert.equal(water.parseWaterRequest('water is wet'), null);
  assert.equal(water.addGlass(dir, 2), 2);
  assert.equal(water.addGlass(dir, 1), 3);
});
