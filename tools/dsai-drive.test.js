'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const drive = require('./dsai-drive');

test('drive log scores (v304)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-drive-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(drive.parseDriveRequest('drive 9/10'),
    { action: 'log', score: 9 });
  assert.equal(drive.weekAverage(drive.logDrive(dir, 10)), 10);
});
