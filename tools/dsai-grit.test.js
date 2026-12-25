'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const grit = require('./dsai-grit');

test('grit log scores (v324)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-grit-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(grit.parseGritRequest('grit 9/10'),
    { action: 'log', score: 9 });
  assert.equal(grit.weekAverage(grit.logGrit(dir, 10)), 10);
});
