'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const awe = require('./dsai-awe');

test('awe log scores (v260)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-awe-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(awe.parseAweRequest('awe 9/10'),
    { action: 'log', score: 9 });
  assert.equal(awe.weekAverage(awe.logAwe(dir, 10)), 10);
});
