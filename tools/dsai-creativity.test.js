'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const creativity = require('./dsai-creativity');

test('creativity log scores (v219)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-creativity-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(creativity.parseCreativityRequest('creativity 8/10'),
    { action: 'log', score: 8 });
  assert.equal(
    creativity.weekAverage(creativity.logCreativity(dir, 9)), 9);
});
