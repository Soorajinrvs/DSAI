'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const chivalry = require('./dsai-chivalry');

test('chivalry log scores (v495)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-chivalry-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(chivalry.parseChivalryRequest('chivalry 9/10'),
    { action: 'log', score: 9 });
  assert.equal(chivalry.weekAverage(chivalry.logChivalry(dir, 10)), 10);
});
