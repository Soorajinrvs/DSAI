'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const movement = require('./dsai-movement');

test('movement log scores (v278)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-movement-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(movement.parseMovementRequest('movement 8/10'),
    { action: 'log', score: 8 });
  assert.equal(movement.weekAverage(movement.logMovement(dir, 9)), 9);
});
