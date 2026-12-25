'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const presence = require('./dsai-presence');

test('presence log scores (v238)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-presence-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(presence.parsePresenceRequest('presence 8/10'),
    { action: 'log', score: 8 });
  assert.equal(presence.weekAverage(presence.logPresence(dir, 9)), 9);
});
