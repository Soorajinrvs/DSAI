'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const holiness = require('./dsai-holiness');

test('holiness log scores (v483)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-holiness-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(holiness.parseHolinessRequest('holiness 9/10'),
    { action: 'log', score: 9 });
  assert.equal(holiness.weekAverage(holiness.logHoliness(dir, 10)), 10);
});
