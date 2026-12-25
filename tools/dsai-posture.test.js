'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const posture = require('./dsai-posture');

test('posture log scores (v280)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-posture-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(posture.parsePostureRequest('posture 8/10'),
    { action: 'log', score: 8 });
  assert.equal(posture.weekAverage(posture.logPosture(dir, 9)), 9);
});
