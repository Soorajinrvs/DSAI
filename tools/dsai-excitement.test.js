'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const excitement = require('./dsai-excitement');

test('excitement log scores (v535)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-excitement-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(excitement.parseExcitementRequest('excitement 9/10'),
    { action: 'log', score: 9 });
  assert.equal(excitement.weekAverage(excitement.logExcitement(dir, 10)), 10);
});
