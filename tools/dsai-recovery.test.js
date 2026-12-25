'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const recovery = require('./dsai-recovery');

test('recovery log scores (v293)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-recovery-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(recovery.parseRecoveryRequest('recovery 8/10'),
    { action: 'log', score: 8 });
  assert.equal(recovery.weekAverage(recovery.logRecovery(dir, 9)), 9);
});
