'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const charisma = require('./dsai-charisma');

test('charisma log scores (v581)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-charisma-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(charisma.parseCharismaRequest('charisma 9/10'),
    { action: 'log', score: 9 });
  assert.equal(charisma.weekAverage(charisma.logCharisma(dir, 10)), 10);
});
