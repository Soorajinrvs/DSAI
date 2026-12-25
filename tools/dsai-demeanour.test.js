'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const demeanour = require('./dsai-demeanour');

test('demeanour log scores (v579)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-demeanour-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(demeanour.parseDemeanourRequest('demeanour 9/10'),
    { action: 'log', score: 9 });
  assert.equal(demeanour.weekAverage(demeanour.logDemeanour(dir, 10)), 10);
});
