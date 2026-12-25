'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const dedication = require('./dsai-dedication');

test('dedication log scores (v403)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-dedication-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(dedication.parseDedicationRequest('dedication 9/10'),
    { action: 'log', score: 9 });
  assert.equal(dedication.weekAverage(dedication.logDedication(dir, 10)), 10);
});
