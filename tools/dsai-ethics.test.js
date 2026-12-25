'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const ethics = require('./dsai-ethics');

test('ethics log scores (v490)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-ethics-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(ethics.parseEthicsRequest('ethics 9/10'),
    { action: 'log', score: 9 });
  assert.equal(ethics.weekAverage(ethics.logEthics(dir, 10)), 10);
});
