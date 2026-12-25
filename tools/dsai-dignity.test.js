'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const dignity = require('./dsai-dignity');

test('dignity log scores (v398)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-dignity-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(dignity.parseDignityRequest('dignity 9/10'),
    { action: 'log', score: 9 });
  assert.equal(dignity.weekAverage(dignity.logDignity(dir, 10)), 10);
});
