'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const stamina = require('./dsai-stamina');

test('stamina log scores (v286)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-stamina-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(stamina.parseStaminaRequest('stamina 8/10'),
    { action: 'log', score: 8 });
  assert.equal(stamina.weekAverage(stamina.logStamina(dir, 9)), 9);
});
