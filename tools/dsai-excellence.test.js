'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const excellence = require('./dsai-excellence');

test('excellence log scores (v408)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-excellence-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(excellence.parseExcellenceRequest('excellence 9/10'),
    { action: 'log', score: 9 });
  assert.equal(excellence.weekAverage(excellence.logExcellence(dir, 10)), 10);
});
