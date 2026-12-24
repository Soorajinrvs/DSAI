'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const happiness = require('./dsai-happiness');

test('happiness log scores (v210)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-happiness-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(happiness.parseHappinessRequest('happiness 9/10'),
    { action: 'log', score: 9 });
  assert.equal(
    happiness.weekAverage(happiness.logHappiness(dir, 8)), 8);
});
