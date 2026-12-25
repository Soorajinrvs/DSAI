'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const equanimity = require('./dsai-equanimity');

test('equanimity log scores (v265)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-equanimity-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(equanimity.parseEquanimityRequest('equanimity 8/10'),
    { action: 'log', score: 8 });
  assert.equal(
    equanimity.weekAverage(equanimity.logEquanimity(dir, 9)), 9);
});
