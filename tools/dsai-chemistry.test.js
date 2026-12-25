'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const chemistry = require('./dsai-chemistry');

test('chemistry log scores (v439)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-chemistry-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(chemistry.parseChemistryRequest('chemistry 9/10'),
    { action: 'log', score: 9 });
  assert.equal(chemistry.weekAverage(chemistry.logChemistry(dir, 10)), 10);
});
