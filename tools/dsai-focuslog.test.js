'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const focusLog = require('./dsai-focuslog');

test('focus minutes log (v190)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-focus-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(focusLog.parseFocusLogRequest('focused 25 minutes'),
    { action: 'add', minutes: 25 });
  assert.equal(focusLog.addMinutes(dir, 25), 25);
  assert.equal(focusLog.weekTotal(focusLog.loadFocus(dir)), 25);
});
