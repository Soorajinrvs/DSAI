'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const resilience = require('./dsai-resilience');

test('resilience log scores (v229)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-resilience-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(resilience.parseResilienceRequest('resilience 8/10'),
    { action: 'log', score: 8 });
  assert.equal(
    resilience.weekAverage(resilience.logResilience(dir, 9)), 9);
});
