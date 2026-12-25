'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const strategy = require('./dsai-strategy');

test('strategy log scores (v467)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-strategy-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(strategy.parseStrategyRequest('strategy 9/10'),
    { action: 'log', score: 9 });
  assert.equal(strategy.weekAverage(strategy.logStrategy(dir, 10)), 10);
});
