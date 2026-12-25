'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const triumph = require('./dsai-triumph');

test('triumph log scores (v420)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-triumph-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(triumph.parseTriumphRequest('triumph 9/10'),
    { action: 'log', score: 9 });
  assert.equal(triumph.weekAverage(triumph.logTriumph(dir, 10)), 10);
});
