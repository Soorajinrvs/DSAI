'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const integrity = require('./dsai-integrity');

test('integrity log scores (v368)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-integrity-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(integrity.parseIntegrityRequest('integrity 9/10'),
    { action: 'log', score: 9 });
  assert.equal(integrity.weekAverage(integrity.logIntegrity(dir, 10)), 10);
});
