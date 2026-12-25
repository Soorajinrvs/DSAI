'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const contentment = require('./dsai-contentment');

test('contentment log scores (v355)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-contentment-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(contentment.parseContentmentRequest('contentment 9/10'),
    { action: 'log', score: 9 });
  assert.equal(contentment.weekAverage(contentment.logContentment(dir, 10)), 10);
});
