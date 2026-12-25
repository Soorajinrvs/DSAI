'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const vitality = require('./dsai-vitality');

test('vitality log scores (v296)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-vitality-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(vitality.parseVitalityRequest('vitality 9/10'),
    { action: 'log', score: 9 });
  assert.equal(vitality.weekAverage(vitality.logVitality(dir, 10)), 10);
});
