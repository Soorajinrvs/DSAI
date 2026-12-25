'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const family = require('./dsai-family');

test('family log scores (v343)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-family-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(family.parseFamilyRequest('family 9/10'),
    { action: 'log', score: 9 });
  assert.equal(family.weekAverage(family.logFamily(dir, 10)), 10);
});
