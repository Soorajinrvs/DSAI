'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const technique = require('./dsai-technique');

test('technique log scores (v570)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-technique-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(technique.parseTechniqueRequest('technique 9/10'),
    { action: 'log', score: 9 });
  assert.equal(technique.weekAverage(technique.logTechnique(dir, 10)), 10);
});
