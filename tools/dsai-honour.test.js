'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const honour = require('./dsai-honour');

test('honour log scores (v399)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-honour-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(honour.parseHonourRequest('honour 9/10'),
    { action: 'log', score: 9 });
  assert.equal(honour.weekAverage(honour.logHonour(dir, 10)), 10);
});
