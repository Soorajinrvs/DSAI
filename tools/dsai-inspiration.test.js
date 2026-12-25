'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const inspiration = require('./dsai-inspiration');

test('inspiration log scores (v321)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-inspiration-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(inspiration.parseInspirationRequest('inspiration 9/10'),
    { action: 'log', score: 9 });
  assert.equal(inspiration.weekAverage(
    inspiration.logInspiration(dir, 10)), 10);
});
