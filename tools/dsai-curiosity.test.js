'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const curiosity = require('./dsai-curiosity');

test('curiosity log scores (v257)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-curiosity-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(curiosity.parseCuriosityRequest('curiosity 9/10'),
    { action: 'log', score: 9 });
  assert.equal(
    curiosity.weekAverage(curiosity.logCuriosity(dir, 10)), 10);
});
