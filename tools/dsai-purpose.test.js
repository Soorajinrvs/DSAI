'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const purpose = require('./dsai-purpose');

test('purpose log scores (v235)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-purpose-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(purpose.parsePurposeRequest('purpose 9/10'),
    { action: 'log', score: 9 });
  assert.equal(purpose.weekAverage(purpose.logPurpose(dir, 10)), 10);
});
