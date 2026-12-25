'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const solidarity = require('./dsai-solidarity');

test('solidarity log scores (v600)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-solidarity-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(solidarity.parseSolidarityRequest('solidarity 9/10'),
    { action: 'log', score: 9 });
  assert.equal(solidarity.weekAverage(solidarity.logSolidarity(dir, 10)), 10);
});
