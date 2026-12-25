'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const softness = require('./dsai-softness');

test('softness log scores (v432)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-softness-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(softness.parseSoftnessRequest('softness 9/10'),
    { action: 'log', score: 9 });
  assert.equal(softness.weekAverage(softness.logSoftness(dir, 10)), 10);
});
