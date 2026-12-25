'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const kindness = require('./dsai-kindness');

test('kindness log scores (v222)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-kindness-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(kindness.parseKindnessRequest('kindness 9/10'),
    { action: 'log', score: 9 });
  assert.equal(kindness.weekAverage(kindness.logKindness(dir, 10)), 10);
});
