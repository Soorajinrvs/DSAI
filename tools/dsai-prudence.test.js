'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const prudence = require('./dsai-prudence');

test('prudence log scores (v545)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-prudence-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(prudence.parsePrudenceRequest('prudence 9/10'),
    { action: 'log', score: 9 });
  assert.equal(prudence.weekAverage(prudence.logPrudence(dir, 10)), 10);
});
