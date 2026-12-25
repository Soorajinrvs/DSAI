'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const patience = require('./dsai-patience');

test('patience log scores (v221)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-patience-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(patience.parsePatienceRequest('patience 7/10'),
    { action: 'log', score: 7 });
  assert.equal(patience.weekAverage(patience.logPatience(dir, 8)), 8);
});
