'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const tolerance = require('./dsai-tolerance');

test('tolerance log scores (v392)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-tolerance-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(tolerance.parseToleranceRequest('tolerance 9/10'),
    { action: 'log', score: 9 });
  assert.equal(tolerance.weekAverage(tolerance.logTolerance(dir, 10)), 10);
});
