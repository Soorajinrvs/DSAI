'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const sleepQuality = require('./dsai-sleep-quality');

test('sleep quality log (v216)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-sleep-quality-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(
    sleepQuality.parseSleepQualityRequest('sleep quality 8/10'),
    { action: 'log', score: 8 });
  assert.equal(sleepQuality.weekAverage(
    sleepQuality.logSleepQuality(dir, 7)), 7);
});
