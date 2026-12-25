'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const glory = require('./dsai-glory');

test('glory log scores (v421)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-glory-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(glory.parseGloryRequest('glory 9/10'),
    { action: 'log', score: 9 });
  assert.equal(glory.weekAverage(glory.logGlory(dir, 10)), 10);
});
