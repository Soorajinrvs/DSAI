'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const effectiveness = require('./dsai-effectiveness');

test('effectiveness log scores (v564)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-effectiveness-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(effectiveness.parseEffectivenessRequest('effectiveness 9/10'),
    { action: 'log', score: 9 });
  assert.equal(effectiveness.weekAverage(effectiveness.logEffectiveness(dir, 10)), 10);
});
