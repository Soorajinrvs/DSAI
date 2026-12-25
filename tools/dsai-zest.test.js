'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const zest = require('./dsai-zest');

test('zest log scores (v299)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-zest-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(zest.parseZestRequest('zest 9/10'),
    { action: 'log', score: 9 });
  assert.equal(zest.weekAverage(zest.logZest(dir, 10)), 10);
});
