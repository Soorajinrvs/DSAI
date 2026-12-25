'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const ambition = require('./dsai-ambition');

test('ambition log scores (v305)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-ambition-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(ambition.parseAmbitionRequest('ambition 9/10'),
    { action: 'log', score: 9 });
  assert.equal(ambition.weekAverage(ambition.logAmbition(dir, 10)), 10);
});
