'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const sustainability = require('./dsai-sustainability');

test('sustainability log scores (v379)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-sustainability-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(sustainability.parseSustainabilityRequest('sustainability 9/10'),
    { action: 'log', score: 9 });
  assert.equal(sustainability.weekAverage(sustainability.logSustainability(dir, 10)), 10);
});
