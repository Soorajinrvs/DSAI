'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const smartness = require('./dsai-smartness');

test('smartness log scores (v520)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-smartness-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(smartness.parseSmartnessRequest('smartness 9/10'),
    { action: 'log', score: 9 });
  assert.equal(smartness.weekAverage(smartness.logSmartness(dir, 10)), 10);
});
