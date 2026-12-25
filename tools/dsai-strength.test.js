'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const strength = require('./dsai-strength');

test('strength log scores (v283)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-strength-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(strength.parseStrengthRequest('strength 8/10'),
    { action: 'log', score: 8 });
  assert.equal(strength.weekAverage(strength.logStrength(dir, 9)), 9);
});
