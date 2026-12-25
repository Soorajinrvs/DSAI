'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const concentration = require('./dsai-concentration');

test('concentration log scores (v459)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-concentration-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(concentration.parseConcentrationRequest('concentration 9/10'),
    { action: 'log', score: 9 });
  assert.equal(concentration.weekAverage(concentration.logConcentration(dir, 10)), 10);
});
