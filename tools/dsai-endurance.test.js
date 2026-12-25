'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const endurance = require('./dsai-endurance');

test('endurance log scores (v284)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-endurance-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(endurance.parseEnduranceRequest('endurance 8/10'),
    { action: 'log', score: 8 });
  assert.equal(endurance.weekAverage(endurance.logEndurance(dir, 9)), 9);
});
