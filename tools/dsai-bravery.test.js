'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const bravery = require('./dsai-bravery');

test('bravery log scores (v497)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-bravery-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(bravery.parseBraveryRequest('bravery 9/10'),
    { action: 'log', score: 9 });
  assert.equal(bravery.weekAverage(bravery.logBravery(dir, 10)), 10);
});
