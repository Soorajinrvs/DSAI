'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const fitness = require('./dsai-fitness');

test('fitness log scores (v328)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-fitness-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(fitness.parseFitnessRequest('fitness 9/10'),
    { action: 'log', score: 9 });
  assert.equal(fitness.weekAverage(fitness.logFitness(dir, 10)), 10);
});
