'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const majesty = require('./dsai-majesty');

test('majesty log scores (v670)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-majesty-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(majesty.parseMajestyRequest('majesty 9/10'),
    { action: 'log', score: 9 });
  assert.equal(majesty.weekAverage(majesty.logMajesty(dir, 10)), 10);
});
