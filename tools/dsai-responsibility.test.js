'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const responsibility = require('./dsai-responsibility');

test('responsibility log scores (v369)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-responsibility-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(responsibility.parseResponsibilityRequest('responsibility 9/10'),
    { action: 'log', score: 9 });
  assert.equal(responsibility.weekAverage(responsibility.logResponsibility(dir, 10)), 10);
});
