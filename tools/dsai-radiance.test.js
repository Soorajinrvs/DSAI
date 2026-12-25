'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const radiance = require('./dsai-radiance');

test('radiance log scores (v665)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-radiance-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(radiance.parseRadianceRequest('radiance 9/10'),
    { action: 'log', score: 9 });
  assert.equal(radiance.weekAverage(radiance.logRadiance(dir, 10)), 10);
});
