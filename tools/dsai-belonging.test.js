'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const belonging = require('./dsai-belonging');

test('belonging log scores (v359)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-belonging-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(belonging.parseBelongingRequest('belonging 9/10'),
    { action: 'log', score: 9 });
  assert.equal(belonging.weekAverage(belonging.logBelonging(dir, 10)), 10);
});
