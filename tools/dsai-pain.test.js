'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const pain = require('./dsai-pain');

test('pain log scores (v202)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-pain-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(pain.parsePainRequest('pain 3/10'),
    { action: 'log', score: 3 });
  assert.equal(pain.weekAverage(pain.logPain(dir, 2)), 2);
});
