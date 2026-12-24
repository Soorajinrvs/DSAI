'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const serves = require('./dsai-serves');

test('fruit and veg serves log (v196)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-serves-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(serves.parseServeRequest('had 3 serves of veg'),
    { action: 'add', serves: 3 });
  assert.equal(serves.addServe(dir, 3), 3);
});
