'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const health = require('./dsai-health');

test('health log scores (v327)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-health-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(health.parseHealthRequest('health 9/10'),
    { action: 'log', score: 9 });
  assert.equal(health.weekAverage(health.logHealth(dir, 10)), 10);
});
