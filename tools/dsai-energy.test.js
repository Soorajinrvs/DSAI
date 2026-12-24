'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const energy = require('./dsai-energy');

test('energy log scores (v198)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-energy-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(energy.parseEnergyRequest('energy 7/10'),
    { action: 'log', score: 7 });
  assert.equal(energy.weekAverage(energy.logEnergy(dir, 8)), 8);
});
