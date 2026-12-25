'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const trust = require('./dsai-trust');

test('trust log scores (v251)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-trust-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(trust.parseTrustRequest('trust 9/10'),
    { action: 'log', score: 9 });
  assert.equal(trust.weekAverage(trust.logTrust(dir, 10)), 10);
});
