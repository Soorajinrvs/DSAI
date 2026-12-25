'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const speed = require('./dsai-speed');

test('speed log scores (v290)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-speed-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(speed.parseSpeedRequest('speed 8/10'),
    { action: 'log', score: 8 });
  assert.equal(speed.weekAverage(speed.logSpeed(dir, 9)), 9);
});
