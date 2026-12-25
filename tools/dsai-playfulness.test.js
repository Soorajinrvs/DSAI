'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const playfulness = require('./dsai-playfulness');

test('playfulness log scores (v524)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-playfulness-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(playfulness.parsePlayfulnessRequest('playfulness 9/10'),
    { action: 'log', score: 9 });
  assert.equal(playfulness.weekAverage(playfulness.logPlayfulness(dir, 10)), 10);
});
