'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const fearlessness = require('./dsai-fearlessness');

test('fearlessness log scores (v499)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-fearlessness-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(fearlessness.parseFearlessnessRequest('fearlessness 9/10'),
    { action: 'log', score: 9 });
  assert.equal(fearlessness.weekAverage(fearlessness.logFearlessness(dir, 10)), 10);
});
