'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const freshAir = require('./dsai-fresh-air');

test('fresh air log scores (v277)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-fresh-air-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(freshAir.parseFreshAirRequest('fresh air 9/10'),
    { action: 'log', score: 9 });
  assert.equal(freshAir.weekAverage(freshAir.logFreshAir(dir, 10)), 10);
});
