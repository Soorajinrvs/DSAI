'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const sacrifice = require('./dsai-sacrifice');

test('sacrifice log scores (v404)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-sacrifice-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(sacrifice.parseSacrificeRequest('sacrifice 9/10'),
    { action: 'log', score: 9 });
  assert.equal(sacrifice.weekAverage(sacrifice.logSacrifice(dir, 10)), 10);
});
