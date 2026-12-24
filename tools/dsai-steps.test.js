'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const steps = require('./dsai-steps');

test('steps log accumulates (v118)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-steps-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(steps.parseStepsRequest('walked 8,000 steps'),
    { action: 'add', steps: 8000 });
  assert.equal(steps.addSteps(dir, 8000), 8000);
  assert.equal(steps.addSteps(dir, 500), 8500);
});
