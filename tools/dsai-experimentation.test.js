'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const experimentation = require('./dsai-experimentation');

test('experimentation log scores (v507)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-experimentation-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(experimentation.parseExperimentationRequest('experimentation 9/10'),
    { action: 'log', score: 9 });
  assert.equal(experimentation.weekAverage(experimentation.logExperimentation(dir, 10)), 10);
});
