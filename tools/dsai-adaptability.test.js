'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const adaptability = require('./dsai-adaptability');

test('adaptability log scores (v514)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-adaptability-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(adaptability.parseAdaptabilityRequest('adaptability 9/10'),
    { action: 'log', score: 9 });
  assert.equal(adaptability.weekAverage(adaptability.logAdaptability(dir, 10)), 10);
});
