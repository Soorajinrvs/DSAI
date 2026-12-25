'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const reliability = require('./dsai-reliability');

test('reliability log scores (v370)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-reliability-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(reliability.parseReliabilityRequest('reliability 9/10'),
    { action: 'log', score: 9 });
  assert.equal(reliability.weekAverage(reliability.logReliability(dir, 10)), 10);
});
