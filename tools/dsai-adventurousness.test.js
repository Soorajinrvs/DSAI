'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const adventurousness = require('./dsai-adventurousness');

test('adventurousness log scores (v502)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-adventurousness-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(adventurousness.parseAdventurousnessRequest('adventurousness 9/10'),
    { action: 'log', score: 9 });
  assert.equal(adventurousness.weekAverage(adventurousness.logAdventurousness(dir, 10)), 10);
});
