'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const sisterhood = require('./dsai-sisterhood');

test('sisterhood log scores (v607)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-sisterhood-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(sisterhood.parseSisterhoodRequest('sisterhood 9/10'),
    { action: 'log', score: 9 });
  assert.equal(sisterhood.weekAverage(sisterhood.logSisterhood(dir, 10)), 10);
});
