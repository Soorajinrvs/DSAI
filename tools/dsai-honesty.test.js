'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const honesty = require('./dsai-honesty');

test('honesty log scores (v225)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-honesty-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(honesty.parseHonestyRequest('honesty 10/10'),
    { action: 'log', score: 10 });
  assert.equal(honesty.weekAverage(honesty.logHonesty(dir, 9)), 9);
});
