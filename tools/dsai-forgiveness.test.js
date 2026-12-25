'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const forgiveness = require('./dsai-forgiveness');

test('forgiveness log scores (v241)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-forgiveness-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(forgiveness.parseForgivenessRequest('forgiveness 9/10'),
    { action: 'log', score: 9 });
  assert.equal(
    forgiveness.weekAverage(forgiveness.logForgiveness(dir, 10)), 10);
});
