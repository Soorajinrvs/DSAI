'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const luminosity = require('./dsai-luminosity');

test('luminosity log scores (v666)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-luminosity-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(luminosity.parseLuminosityRequest('luminosity 9/10'),
    { action: 'log', score: 9 });
  assert.equal(luminosity.weekAverage(luminosity.logLuminosity(dir, 10)), 10);
});
