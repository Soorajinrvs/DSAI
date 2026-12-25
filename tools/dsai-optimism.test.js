'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const optimism = require('./dsai-optimism');

test('optimism log scores (v230)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-optimism-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(optimism.parseOptimismRequest('optimism 9/10'),
    { action: 'log', score: 9 });
  assert.equal(optimism.weekAverage(optimism.logOptimism(dir, 8)), 8);
});
