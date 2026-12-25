'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const fondness = require('./dsai-fondness');

test('fondness log scores (v434)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-fondness-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(fondness.parseFondnessRequest('fondness 9/10'),
    { action: 'log', score: 9 });
  assert.equal(fondness.weekAverage(fondness.logFondness(dir, 10)), 10);
});
