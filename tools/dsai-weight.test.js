'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const weight = require('./dsai-weight');

test('weight log and trend (v115)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-weight-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(weight.parseWeightRequest('weight 72.5 kg'),
    { action: 'log', kg: 72.5 });
  weight.logWeight(dir, 73, new Date('2026-12-01T10:00:00'));
  const days = weight.logWeight(dir, 72.5, new Date('2026-12-24T10:00:00'));
  assert.equal(weight.trend(days).change, -0.5);
});
