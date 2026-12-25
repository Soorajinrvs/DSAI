'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const tranquility = require('./dsai-tranquility');

test('tranquility log scores (v268)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-tranquility-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(tranquility.parseTranquilityRequest('tranquility 9/10'),
    { action: 'log', score: 9 });
  assert.equal(tranquility.weekAverage(
    tranquility.logTranquility(dir, 10)), 10);
});
