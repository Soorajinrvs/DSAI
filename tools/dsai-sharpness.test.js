'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const sharpness = require('./dsai-sharpness');

test('sharpness log scores (v453)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-sharpness-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(sharpness.parseSharpnessRequest('sharpness 9/10'),
    { action: 'log', score: 9 });
  assert.equal(sharpness.weekAverage(sharpness.logSharpness(dir, 10)), 10);
});
