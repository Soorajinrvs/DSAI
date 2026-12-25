'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const instinct = require('./dsai-instinct');

test('instinct log scores (v471)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-instinct-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(instinct.parseInstinctRequest('instinct 9/10'),
    { action: 'log', score: 9 });
  assert.equal(instinct.weekAverage(instinct.logInstinct(dir, 10)), 10);
});
