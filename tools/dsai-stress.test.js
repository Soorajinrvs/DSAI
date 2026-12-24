'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const stress = require('./dsai-stress');

test('stress log scores (v200)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-stress-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(stress.parseStressRequest('stress 5/10'),
    { action: 'log', score: 5 });
  assert.equal(stress.weekAverage(stress.logStress(dir, 4)), 4);
});
