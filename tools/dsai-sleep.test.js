'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const sleep = require('./dsai-sleep');

test('sleep log and average (v104)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-sleep-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(sleep.parseSleepRequest('slept 7.5 hours'),
    { action: 'log', hours: 7.5 });
  const days = sleep.logSleep(dir, 8);
  assert.equal(sleep.weekAverage(days), 8);
});
