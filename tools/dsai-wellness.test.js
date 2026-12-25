'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const wellness = require('./dsai-wellness');

test('wellness log scores (v326)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-wellness-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(wellness.parseWellnessRequest('wellness 9/10'),
    { action: 'log', score: 9 });
  assert.equal(wellness.weekAverage(wellness.logWellness(dir, 10)), 10);
});
