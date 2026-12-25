'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const longing = require('./dsai-longing');

test('longing log scores (v442)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-longing-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(longing.parseLongingRequest('longing 9/10'),
    { action: 'log', score: 9 });
  assert.equal(longing.weekAverage(longing.logLonging(dir, 10)), 10);
});
