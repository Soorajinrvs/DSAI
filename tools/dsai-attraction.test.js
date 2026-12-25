'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const attraction = require('./dsai-attraction');

test('attraction log scores (v438)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-attraction-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(attraction.parseAttractionRequest('attraction 9/10'),
    { action: 'log', score: 9 });
  assert.equal(attraction.weekAverage(attraction.logAttraction(dir, 10)), 10);
});
