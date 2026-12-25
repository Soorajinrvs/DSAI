'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const tidiness = require('./dsai-tidiness');

test('tidiness log scores (v374)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-tidiness-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(tidiness.parseTidinessRequest('tidiness 9/10'),
    { action: 'log', score: 9 });
  assert.equal(tidiness.weekAverage(tidiness.logTidiness(dir, 10)), 10);
});
