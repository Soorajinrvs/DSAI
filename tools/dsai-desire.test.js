'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const desire = require('./dsai-desire');

test('desire log scores (v441)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-desire-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(desire.parseDesireRequest('desire 9/10'),
    { action: 'log', score: 9 });
  assert.equal(desire.weekAverage(desire.logDesire(dir, 10)), 10);
});
