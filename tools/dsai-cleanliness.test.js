'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const cleanliness = require('./dsai-cleanliness');

test('cleanliness log scores (v375)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-cleanliness-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(cleanliness.parseCleanlinessRequest('cleanliness 9/10'),
    { action: 'log', score: 9 });
  assert.equal(cleanliness.weekAverage(cleanliness.logCleanliness(dir, 10)), 10);
});
