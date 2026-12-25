'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const simplicity = require('./dsai-simplicity');

test('simplicity log scores (v377)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-simplicity-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(simplicity.parseSimplicityRequest('simplicity 9/10'),
    { action: 'log', score: 9 });
  assert.equal(simplicity.weekAverage(simplicity.logSimplicity(dir, 10)), 10);
});
