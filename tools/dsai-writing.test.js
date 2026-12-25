'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const writing = require('./dsai-writing');

test('writing log scores (v340)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-writing-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(writing.parseWritingRequest('writing 9/10'),
    { action: 'log', score: 9 });
  assert.equal(writing.weekAverage(writing.logWriting(dir, 10)), 10);
});
