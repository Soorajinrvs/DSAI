'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const watchfulness = require('./dsai-watchfulness');

test('watchfulness log scores (v542)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-watchfulness-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(watchfulness.parseWatchfulnessRequest('watchfulness 9/10'),
    { action: 'log', score: 9 });
  assert.equal(watchfulness.weekAverage(watchfulness.logWatchfulness(dir, 10)), 10);
});
