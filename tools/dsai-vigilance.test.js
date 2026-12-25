'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const vigilance = require('./dsai-vigilance');

test('vigilance log scores (v541)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-vigilance-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(vigilance.parseVigilanceRequest('vigilance 9/10'),
    { action: 'log', score: 9 });
  assert.equal(vigilance.weekAverage(vigilance.logVigilance(dir, 10)), 10);
});
