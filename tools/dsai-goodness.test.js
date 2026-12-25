'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const goodness = require('./dsai-goodness');

test('goodness log scores (v487)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-goodness-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(goodness.parseGoodnessRequest('goodness 9/10'),
    { action: 'log', score: 9 });
  assert.equal(goodness.weekAverage(goodness.logGoodness(dir, 10)), 10);
});
