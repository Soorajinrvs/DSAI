'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const subtlety = require('./dsai-subtlety');

test('subtlety log scores (v590)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-subtlety-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(subtlety.parseSubtletyRequest('subtlety 9/10'),
    { action: 'log', score: 9 });
  assert.equal(subtlety.weekAverage(subtlety.logSubtlety(dir, 10)), 10);
});
