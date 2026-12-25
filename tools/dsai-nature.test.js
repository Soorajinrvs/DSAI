'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const nature = require('./dsai-nature');

test('nature log scores (v274)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-nature-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(nature.parseNatureRequest('nature 9/10'),
    { action: 'log', score: 9 });
  assert.equal(nature.weekAverage(nature.logNature(dir, 10)), 10);
});
