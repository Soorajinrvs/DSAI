'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const hope = require('./dsai-hope');

test('hope log scores (v248)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-hope-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(hope.parseHopeRequest('hope 9/10'),
    { action: 'log', score: 9 });
  assert.equal(hope.weekAverage(hope.logHope(dir, 10)), 10);
});
