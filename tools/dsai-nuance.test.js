'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const nuance = require('./dsai-nuance');

test('nuance log scores (v591)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-nuance-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(nuance.parseNuanceRequest('nuance 9/10'),
    { action: 'log', score: 9 });
  assert.equal(nuance.weekAverage(nuance.logNuance(dir, 10)), 10);
});
