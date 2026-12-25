'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const exactness = require('./dsai-exactness');

test('exactness log scores (v551)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-exactness-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(exactness.parseExactnessRequest('exactness 9/10'),
    { action: 'log', score: 9 });
  assert.equal(exactness.weekAverage(exactness.logExactness(dir, 10)), 10);
});
