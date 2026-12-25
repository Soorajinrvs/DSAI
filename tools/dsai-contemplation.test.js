'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const contemplation = require('./dsai-contemplation');

test('contemplation log scores (v476)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-contemplation-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(contemplation.parseContemplationRequest('contemplation 9/10'),
    { action: 'log', score: 9 });
  assert.equal(contemplation.weekAverage(contemplation.logContemplation(dir, 10)), 10);
});
