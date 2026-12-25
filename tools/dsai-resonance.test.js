'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const resonance = require('./dsai-resonance');

test('resonance log scores (v595)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-resonance-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(resonance.parseResonanceRequest('resonance 9/10'),
    { action: 'log', score: 9 });
  assert.equal(resonance.weekAverage(resonance.logResonance(dir, 10)), 10);
});
