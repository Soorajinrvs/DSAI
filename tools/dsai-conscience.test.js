'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const conscience = require('./dsai-conscience');

test('conscience log scores (v491)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-conscience-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(conscience.parseConscienceRequest('conscience 9/10'),
    { action: 'log', score: 9 });
  assert.equal(conscience.weekAverage(conscience.logConscience(dir, 10)), 10);
});
