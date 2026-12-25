'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const brightness = require('./dsai-brightness');

test('brightness log scores (v364)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-brightness-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(brightness.parseBrightnessRequest('brightness 9/10'),
    { action: 'log', score: 9 });
  assert.equal(brightness.weekAverage(brightness.logBrightness(dir, 10)), 10);
});
