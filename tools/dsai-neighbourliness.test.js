'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const neighbourliness = require('./dsai-neighbourliness');

test('neighbourliness log scores (v384)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-neighbourliness-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(neighbourliness.parseNeighbourlinessRequest('neighbourliness 9/10'),
    { action: 'log', score: 9 });
  assert.equal(neighbourliness.weekAverage(neighbourliness.logNeighbourliness(dir, 10)), 10);
});
