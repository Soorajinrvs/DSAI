'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const righteousness = require('./dsai-righteousness');

test('righteousness log scores (v488)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-righteousness-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(righteousness.parseRighteousnessRequest('righteousness 9/10'),
    { action: 'log', score: 9 });
  assert.equal(righteousness.weekAverage(righteousness.logRighteousness(dir, 10)), 10);
});
