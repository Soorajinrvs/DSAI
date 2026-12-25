'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const preparedness = require('./dsai-preparedness');

test('preparedness log scores (v540)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-preparedness-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(preparedness.parsePreparednessRequest('preparedness 9/10'),
    { action: 'log', score: 9 });
  assert.equal(preparedness.weekAverage(preparedness.logPreparedness(dir, 10)), 10);
});
