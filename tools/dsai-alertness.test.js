'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const alertness = require('./dsai-alertness');

test('alertness log scores (v451)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-alertness-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(alertness.parseAlertnessRequest('alertness 9/10'),
    { action: 'log', score: 9 });
  assert.equal(alertness.weekAverage(alertness.logAlertness(dir, 10)), 10);
});
