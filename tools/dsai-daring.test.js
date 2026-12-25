'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const daring = require('./dsai-daring');

test('daring log scores (v501)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-daring-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(daring.parseDaringRequest('daring 9/10'),
    { action: 'log', score: 9 });
  assert.equal(daring.weekAverage(daring.logDaring(dir, 10)), 10);
});
