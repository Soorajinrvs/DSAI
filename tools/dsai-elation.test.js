'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const elation = require('./dsai-elation');

test('elation log scores (v532)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-elation-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(elation.parseElationRequest('elation 9/10'),
    { action: 'log', score: 9 });
  assert.equal(elation.weekAverage(elation.logElation(dir, 10)), 10);
});
