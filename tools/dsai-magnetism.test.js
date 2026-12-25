'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const magnetism = require('./dsai-magnetism');

test('magnetism log scores (v583)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-magnetism-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(magnetism.parseMagnetismRequest('magnetism 9/10'),
    { action: 'log', score: 9 });
  assert.equal(magnetism.weekAverage(magnetism.logMagnetism(dir, 10)), 10);
});
