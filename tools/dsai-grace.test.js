'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const grace = require('./dsai-grace');

test('grace log scores (v397)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-grace-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(grace.parseGraceRequest('grace 9/10'),
    { action: 'log', score: 9 });
  assert.equal(grace.weekAverage(grace.logGrace(dir, 10)), 10);
});
