'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const minimalism = require('./dsai-minimalism');

test('minimalism log scores (v378)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-minimalism-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(minimalism.parseMinimalismRequest('minimalism 9/10'),
    { action: 'log', score: 9 });
  assert.equal(minimalism.weekAverage(minimalism.logMinimalism(dir, 10)), 10);
});
