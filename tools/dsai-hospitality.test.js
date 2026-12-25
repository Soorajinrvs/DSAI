'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const hospitality = require('./dsai-hospitality');

test('hospitality log scores (v385)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-hospitality-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(hospitality.parseHospitalityRequest('hospitality 9/10'),
    { action: 'log', score: 9 });
  assert.equal(hospitality.weekAverage(hospitality.logHospitality(dir, 10)), 10);
});
