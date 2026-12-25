'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const lightness = require('./dsai-lightness');

test('lightness log scores (v363)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-lightness-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(lightness.parseLightnessRequest('lightness 9/10'),
    { action: 'log', score: 9 });
  assert.equal(lightness.weekAverage(lightness.logLightness(dir, 10)), 10);
});
