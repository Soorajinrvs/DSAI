'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const panache = require('./dsai-panache');

test('panache log scores (v574)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-panache-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(panache.parsePanacheRequest('panache 9/10'),
    { action: 'log', score: 9 });
  assert.equal(panache.weekAverage(panache.logPanache(dir, 10)), 10);
});
