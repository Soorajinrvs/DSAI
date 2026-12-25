'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const clarity = require('./dsai-clarity');

test('clarity log scores (v233)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-clarity-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(clarity.parseClarityRequest('clarity 9/10'),
    { action: 'log', score: 9 });
  assert.equal(clarity.weekAverage(clarity.logClarity(dir, 8)), 8);
});
