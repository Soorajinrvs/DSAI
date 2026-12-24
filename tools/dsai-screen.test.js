'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const screen = require('./dsai-screen');

test('screen time log (v191)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-screen-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(screen.parseScreenRequest('screen time 120 minutes'),
    { action: 'add', minutes: 120 });
  assert.equal(screen.addMinutes(dir, 120), 120);
});
