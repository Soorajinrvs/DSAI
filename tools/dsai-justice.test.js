'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const justice = require('./dsai-justice');

test('justice log scores (v395)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-justice-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(justice.parseJusticeRequest('justice 9/10'),
    { action: 'log', score: 9 });
  assert.equal(justice.weekAverage(justice.logJustice(dir, 10)), 10);
});
