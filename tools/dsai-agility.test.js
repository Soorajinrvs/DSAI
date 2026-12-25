'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const agility = require('./dsai-agility');

test('agility log scores (v287)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-agility-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(agility.parseAgilityRequest('agility 8/10'),
    { action: 'log', score: 8 });
  assert.equal(agility.weekAverage(agility.logAgility(dir, 9)), 9);
});
