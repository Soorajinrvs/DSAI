'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const thoroughness = require('./dsai-thoroughness');

test('thoroughness log scores (v547)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-thoroughness-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(thoroughness.parseThoroughnessRequest('thoroughness 9/10'),
    { action: 'log', score: 9 });
  assert.equal(thoroughness.weekAverage(thoroughness.logThoroughness(dir, 10)), 10);
});
