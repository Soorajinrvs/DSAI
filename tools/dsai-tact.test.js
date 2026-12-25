'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const tact = require('./dsai-tact');

test('tact log scores (v588)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-tact-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(tact.parseTactRequest('tact 9/10'),
    { action: 'log', score: 9 });
  assert.equal(tact.weekAverage(tact.logTact(dir, 10)), 10);
});
