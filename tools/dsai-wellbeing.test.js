'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const wellbeing = require('./dsai-wellbeing');

test('wellbeing log scores (v325)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-wellbeing-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(wellbeing.parseWellbeingRequest('wellbeing 9/10'),
    { action: 'log', score: 9 });
  assert.equal(wellbeing.weekAverage(wellbeing.logWellbeing(dir, 10)), 10);
});
