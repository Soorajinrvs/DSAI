'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const intuition = require('./dsai-intuition');

test('intuition log scores (v470)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-intuition-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(intuition.parseIntuitionRequest('intuition 9/10'),
    { action: 'log', score: 9 });
  assert.equal(intuition.weekAverage(intuition.logIntuition(dir, 10)), 10);
});
