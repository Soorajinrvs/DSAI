'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const blessedness = require('./dsai-blessedness');

test('blessedness log scores (v482)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-blessedness-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(blessedness.parseBlessednessRequest('blessedness 9/10'),
    { action: 'log', score: 9 });
  assert.equal(blessedness.weekAverage(blessedness.logBlessedness(dir, 10)), 10);
});
