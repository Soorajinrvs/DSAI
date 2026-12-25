'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const wakefulness = require('./dsai-wakefulness');

test('wakefulness log scores (v452)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-wakefulness-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(wakefulness.parseWakefulnessRequest('wakefulness 9/10'),
    { action: 'log', score: 9 });
  assert.equal(wakefulness.weekAverage(wakefulness.logWakefulness(dir, 10)), 10);
});
