'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const stillness = require('./dsai-stillness');

test('stillness log scores (v269)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-stillness-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(stillness.parseStillnessRequest('stillness 9/10'),
    { action: 'log', score: 9 });
  assert.equal(
    stillness.weekAverage(stillness.logStillness(dir, 10)), 10);
});
