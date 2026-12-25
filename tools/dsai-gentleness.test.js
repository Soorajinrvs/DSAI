'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const gentleness = require('./dsai-gentleness');

test('gentleness log scores (v431)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-gentleness-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(gentleness.parseGentlenessRequest('gentleness 9/10'),
    { action: 'log', score: 9 });
  assert.equal(gentleness.weekAverage(gentleness.logGentleness(dir, 10)), 10);
});
