'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const faith = require('./dsai-faith');

test('faith log scores (v250)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-faith-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(faith.parseFaithRequest('faith 9/10'),
    { action: 'log', score: 9 });
  assert.equal(faith.weekAverage(faith.logFaith(dir, 10)), 10);
});
