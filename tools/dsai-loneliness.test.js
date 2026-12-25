'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const loneliness = require('./dsai-loneliness');

test('loneliness log scores (v446)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-loneliness-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(loneliness.parseLonelinessRequest('loneliness 9/10'),
    { action: 'log', score: 9 });
  assert.equal(loneliness.weekAverage(loneliness.logLoneliness(dir, 10)), 10);
});
