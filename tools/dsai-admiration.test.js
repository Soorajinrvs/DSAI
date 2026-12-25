'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const admiration = require('./dsai-admiration');

test('admiration log scores (v425)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-admiration-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(admiration.parseAdmirationRequest('admiration 9/10'),
    { action: 'log', score: 9 });
  assert.equal(admiration.weekAverage(admiration.logAdmiration(dir, 10)), 10);
});
