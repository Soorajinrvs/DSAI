'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const compassion = require('./dsai-compassion');

test('compassion log scores (v242)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-compassion-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(compassion.parseCompassionRequest('compassion 9/10'),
    { action: 'log', score: 9 });
  assert.equal(
    compassion.weekAverage(compassion.logCompassion(dir, 10)), 10);
});
