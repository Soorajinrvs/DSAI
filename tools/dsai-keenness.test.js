'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const keenness = require('./dsai-keenness');

test('keenness log scores (v538)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-keenness-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(keenness.parseKeennessRequest('keenness 9/10'),
    { action: 'log', score: 9 });
  assert.equal(keenness.weekAverage(keenness.logKeenness(dir, 10)), 10);
});
