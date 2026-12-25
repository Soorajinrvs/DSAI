'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const comprehension = require('./dsai-comprehension');

test('comprehension log scores (v460)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-comprehension-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(comprehension.parseComprehensionRequest('comprehension 9/10'),
    { action: 'log', score: 9 });
  assert.equal(comprehension.weekAverage(comprehension.logComprehension(dir, 10)), 10);
});
