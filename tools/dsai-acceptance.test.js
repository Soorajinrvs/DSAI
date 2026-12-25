'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const acceptance = require('./dsai-acceptance');

test('acceptance log scores (v239)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-acceptance-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(acceptance.parseAcceptanceRequest('acceptance 9/10'),
    { action: 'log', score: 9 });
  assert.equal(
    acceptance.weekAverage(acceptance.logAcceptance(dir, 10)), 10);
});
