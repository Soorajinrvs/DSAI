'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const dazzle = require('./dsai-dazzle');

test('dazzle log scores (v671)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-dazzle-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(dazzle.parseDazzleRequest('dazzle 9/10'),
    { action: 'log', score: 9 });
  assert.equal(dazzle.weekAverage(dazzle.logDazzle(dir, 10)), 10);
});
