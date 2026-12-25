'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const boredom = require('./dsai-boredom');

test('boredom log scores (v447)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-boredom-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(boredom.parseBoredomRequest('boredom 9/10'),
    { action: 'log', score: 9 });
  assert.equal(boredom.weekAverage(boredom.logBoredom(dir, 10)), 10);
});
