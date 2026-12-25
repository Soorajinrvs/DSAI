'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const relaxation = require('./dsai-relaxation');

test('relaxation log scores (v332)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-relaxation-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(relaxation.parseRelaxationRequest('relaxation 9/10'),
    { action: 'log', score: 9 });
  assert.equal(relaxation.weekAverage(relaxation.logRelaxation(dir, 10)), 10);
});
