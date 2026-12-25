'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const romance = require('./dsai-romance');

test('romance log scores (v437)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-romance-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(romance.parseRomanceRequest('romance 9/10'),
    { action: 'log', score: 9 });
  assert.equal(romance.weekAverage(romance.logRomance(dir, 10)), 10);
});
