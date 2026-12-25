'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const perception = require('./dsai-perception');

test('perception log scores (v472)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-perception-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(perception.parsePerceptionRequest('perception 9/10'),
    { action: 'log', score: 9 });
  assert.equal(perception.weekAverage(perception.logPerception(dir, 10)), 10);
});
