'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const openness = require('./dsai-openness');

test('openness log scores (v366)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-openness-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(openness.parseOpennessRequest('openness 9/10'),
    { action: 'log', score: 9 });
  assert.equal(openness.weekAverage(openness.logOpenness(dir, 10)), 10);
});
