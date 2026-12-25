'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const valour = require('./dsai-valour');

test('valour log scores (v496)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-valour-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(valour.parseValourRequest('valour 9/10'),
    { action: 'log', score: 9 });
  assert.equal(valour.weekAverage(valour.logValour(dir, 10)), 10);
});
