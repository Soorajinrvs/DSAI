'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const teaching = require('./dsai-teaching');

test('teaching log scores (v387)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-teaching-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(teaching.parseTeachingRequest('teaching 9/10'),
    { action: 'log', score: 9 });
  assert.equal(teaching.weekAverage(teaching.logTeaching(dir, 10)), 10);
});
