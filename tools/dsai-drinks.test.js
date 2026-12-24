'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const drinks = require('./dsai-drinks');

test('drinks log counts (v194)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-drinks-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(drinks.parseDrinkRequest('had 2 beers'),
    { action: 'add', drinks: 2 });
  assert.equal(drinks.addDrink(dir, 2), 2);
});
