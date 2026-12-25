'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const growth = require('./dsai-growth');

test('growth log scores (v414)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-growth-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(growth.parseGrowthRequest('growth 9/10'),
    { action: 'log', score: 9 });
  assert.equal(growth.weekAverage(growth.logGrowth(dir, 10)), 10);
});
