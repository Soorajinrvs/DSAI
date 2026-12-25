'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const generosity = require('./dsai-generosity');

test('generosity log scores (v254)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-generosity-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(generosity.parseGenerosityRequest('generosity 9/10'),
    { action: 'log', score: 9 });
  assert.equal(
    generosity.weekAverage(generosity.logGenerosity(dir, 10)), 10);
});
