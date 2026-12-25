'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const closeness = require('./dsai-closeness');

test('closeness log scores (v435)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-closeness-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(closeness.parseClosenessRequest('closeness 9/10'),
    { action: 'log', score: 9 });
  assert.equal(closeness.weekAverage(closeness.logCloseness(dir, 10)), 10);
});
