'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const twinkle = require('./dsai-twinkle');

test('twinkle log scores (v676)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-twinkle-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(twinkle.parseTwinkleRequest('twinkle 9/10'),
    { action: 'log', score: 9 });
  assert.equal(twinkle.weekAverage(twinkle.logTwinkle(dir, 10)), 10);
});
