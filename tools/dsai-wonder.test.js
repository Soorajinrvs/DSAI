'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const wonder = require('./dsai-wonder');

test('wonder log scores (v259)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-wonder-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(wonder.parseWonderRequest('wonder 9/10'),
    { action: 'log', score: 9 });
  assert.equal(wonder.weekAverage(wonder.logWonder(dir, 10)), 10);
});
