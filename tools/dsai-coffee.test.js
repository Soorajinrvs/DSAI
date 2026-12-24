'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const coffee = require('./dsai-coffee');

test('coffee log counts cups (v193)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-coffee-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(coffee.parseCoffeeRequest('had a coffee'),
    { action: 'add', cups: 1 });
  assert.equal(coffee.addCup(dir, 2), 2);
});
