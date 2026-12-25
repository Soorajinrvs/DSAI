'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const mercy = require('./dsai-mercy');

test('mercy log scores (v396)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-mercy-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(mercy.parseMercyRequest('mercy 9/10'),
    { action: 'log', score: 9 });
  assert.equal(mercy.weekAverage(mercy.logMercy(dir, 10)), 10);
});
