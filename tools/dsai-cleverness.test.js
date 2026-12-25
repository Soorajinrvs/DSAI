'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const cleverness = require('./dsai-cleverness');

test('cleverness log scores (v518)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-cleverness-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(cleverness.parseClevernessRequest('cleverness 9/10'),
    { action: 'log', score: 9 });
  assert.equal(cleverness.weekAverage(cleverness.logCleverness(dir, 10)), 10);
});
