'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const brotherhood = require('./dsai-brotherhood');

test('brotherhood log scores (v606)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-brotherhood-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(brotherhood.parseBrotherhoodRequest('brotherhood 9/10'),
    { action: 'log', score: 9 });
  assert.equal(brotherhood.weekAverage(brotherhood.logBrotherhood(dir, 10)), 10);
});
