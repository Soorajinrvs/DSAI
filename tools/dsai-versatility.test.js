'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const versatility = require('./dsai-versatility');

test('versatility log scores (v515)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-versatility-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(versatility.parseVersatilityRequest('versatility 9/10'),
    { action: 'log', score: 9 });
  assert.equal(versatility.weekAverage(versatility.logVersatility(dir, 10)), 10);
});
