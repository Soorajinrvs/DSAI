'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const solitude = require('./dsai-solitude');

test('solitude log scores (v272)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-solitude-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(solitude.parseSolitudeRequest('solitude 8/10'),
    { action: 'log', score: 8 });
  assert.equal(solitude.weekAverage(solitude.logSolitude(dir, 9)), 9);
});
