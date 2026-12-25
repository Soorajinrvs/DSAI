'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const glimmer = require('./dsai-glimmer');

test('glimmer log scores (v674)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-glimmer-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(glimmer.parseGlimmerRequest('glimmer 9/10'),
    { action: 'log', score: 9 });
  assert.equal(glimmer.weekAverage(glimmer.logGlimmer(dir, 10)), 10);
});
