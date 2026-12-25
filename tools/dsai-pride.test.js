'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const pride = require('./dsai-pride');

test('pride log scores (v422)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-pride-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(pride.parsePrideRequest('pride 9/10'),
    { action: 'log', score: 9 });
  assert.equal(pride.weekAverage(pride.logPride(dir, 10)), 10);
});
