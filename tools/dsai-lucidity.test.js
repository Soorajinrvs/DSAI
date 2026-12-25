'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const lucidity = require('./dsai-lucidity');

test('lucidity log scores (v454)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-lucidity-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(lucidity.parseLucidityRequest('lucidity 9/10'),
    { action: 'log', score: 9 });
  assert.equal(lucidity.weekAverage(lucidity.logLucidity(dir, 10)), 10);
});
