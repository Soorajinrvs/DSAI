'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const brilliance = require('./dsai-brilliance');

test('brilliance log scores (v667)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-brilliance-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(brilliance.parseBrillianceRequest('brilliance 9/10'),
    { action: 'log', score: 9 });
  assert.equal(brilliance.weekAverage(brilliance.logBrilliance(dir, 10)), 10);
});
