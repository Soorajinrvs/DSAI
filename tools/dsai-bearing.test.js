'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const bearing = require('./dsai-bearing');

test('bearing log scores (v580)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-bearing-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(bearing.parseBearingRequest('bearing 9/10'),
    { action: 'log', score: 9 });
  assert.equal(bearing.weekAverage(bearing.logBearing(dir, 10)), 10);
});
