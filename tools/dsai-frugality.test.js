'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const frugality = require('./dsai-frugality');

test('frugality log scores (v376)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-frugality-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(frugality.parseFrugalityRequest('frugality 9/10'),
    { action: 'log', score: 9 });
  assert.equal(frugality.weekAverage(frugality.logFrugality(dir, 10)), 10);
});
