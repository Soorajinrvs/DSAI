'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const coordination = require('./dsai-coordination');

test('coordination log scores (v289)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-coordination-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(coordination.parseCoordinationRequest('coordination 8/10'),
    { action: 'log', score: 8 });
  assert.equal(coordination.weekAverage(
    coordination.logCoordination(dir, 9)), 9);
});
