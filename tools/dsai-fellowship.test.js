'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const fellowship = require('./dsai-fellowship');

test('fellowship log scores (v601)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-fellowship-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(fellowship.parseFellowshipRequest('fellowship 9/10'),
    { action: 'log', score: 9 });
  assert.equal(fellowship.weekAverage(fellowship.logFellowship(dir, 10)), 10);
});
