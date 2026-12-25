'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const invention = require('./dsai-invention');

test('invention log scores (v505)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-invention-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(invention.parseInventionRequest('invention 9/10'),
    { action: 'log', score: 9 });
  assert.equal(invention.weekAverage(invention.logInvention(dir, 10)), 10);
});
