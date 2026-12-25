'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const resourcefulness = require('./dsai-resourcefulness');

test('resourcefulness log scores (v516)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-resourcefulness-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(resourcefulness.parseResourcefulnessRequest('resourcefulness 9/10'),
    { action: 'log', score: 9 });
  assert.equal(resourcefulness.weekAverage(resourcefulness.logResourcefulness(dir, 10)), 10);
});
