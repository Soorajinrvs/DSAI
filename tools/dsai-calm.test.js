'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const calm = require('./dsai-calm');

test('calm log scores (v208)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-calm-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(calm.parseCalmRequest('calm 8/10'),
    { action: 'log', score: 8 });
  assert.equal(calm.weekAverage(calm.logCalm(dir, 7)), 7);
});
