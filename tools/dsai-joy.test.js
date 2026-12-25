'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const joy = require('./dsai-joy');

test('joy log scores (v244)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-joy-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(joy.parseJoyRequest('joy 9/10'),
    { action: 'log', score: 9 });
  assert.equal(joy.weekAverage(joy.logJoy(dir, 10)), 10);
});
