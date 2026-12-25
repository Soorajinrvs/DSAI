'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const passion = require('./dsai-passion');

test('passion log scores (v302)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-passion-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(passion.parsePassionRequest('passion 9/10'),
    { action: 'log', score: 9 });
  assert.equal(passion.weekAverage(passion.logPassion(dir, 10)), 10);
});
