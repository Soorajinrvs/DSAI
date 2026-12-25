'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const gallantry = require('./dsai-gallantry');

test('gallantry log scores (v494)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-gallantry-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(gallantry.parseGallantryRequest('gallantry 9/10'),
    { action: 'log', score: 9 });
  assert.equal(gallantry.weekAverage(gallantry.logGallantry(dir, 10)), 10);
});
