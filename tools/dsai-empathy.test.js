'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const empathy = require('./dsai-empathy');

test('empathy log scores (v390)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-empathy-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(empathy.parseEmpathyRequest('empathy 9/10'),
    { action: 'log', score: 9 });
  assert.equal(empathy.weekAverage(empathy.logEmpathy(dir, 10)), 10);
});
