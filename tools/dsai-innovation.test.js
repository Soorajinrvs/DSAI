'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const innovation = require('./dsai-innovation');

test('innovation log scores (v506)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-innovation-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(innovation.parseInnovationRequest('innovation 9/10'),
    { action: 'log', score: 9 });
  assert.equal(innovation.weekAverage(innovation.logInnovation(dir, 10)), 10);
});
