'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const commitment = require('./dsai-commitment');

test('commitment log scores (v402)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-commitment-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(commitment.parseCommitmentRequest('commitment 9/10'),
    { action: 'log', score: 9 });
  assert.equal(commitment.weekAverage(commitment.logCommitment(dir, 10)), 10);
});
