'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const productivity = require('./dsai-productivity');

test('productivity log scores (v204)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-productivity-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(productivity.parseProductivityRequest('productivity 8/10'),
    { action: 'log', score: 8 });
  assert.equal(
    productivity.weekAverage(productivity.logProductivity(dir, 9)), 9);
});
