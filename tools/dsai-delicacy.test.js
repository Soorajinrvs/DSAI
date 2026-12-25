'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const delicacy = require('./dsai-delicacy');

test('delicacy log scores (v592)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-delicacy-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(delicacy.parseDelicacyRequest('delicacy 9/10'),
    { action: 'log', score: 9 });
  assert.equal(delicacy.weekAverage(delicacy.logDelicacy(dir, 10)), 10);
});
