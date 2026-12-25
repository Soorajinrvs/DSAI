'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const peace = require('./dsai-peace');

test('peace log scores (v245)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-peace-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(peace.parsePeaceRequest('peace 9/10'),
    { action: 'log', score: 9 });
  assert.equal(peace.weekAverage(peace.logPeace(dir, 10)), 10);
});
