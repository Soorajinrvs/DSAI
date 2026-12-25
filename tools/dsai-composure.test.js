'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const composure = require('./dsai-composure');

test('composure log scores (v578)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-composure-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(composure.parseComposureRequest('composure 9/10'),
    { action: 'log', score: 9 });
  assert.equal(composure.weekAverage(composure.logComposure(dir, 10)), 10);
});
