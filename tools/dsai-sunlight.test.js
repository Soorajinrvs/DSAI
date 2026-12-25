'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const sunlight = require('./dsai-sunlight');

test('sunlight log scores (v275)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-sunlight-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(sunlight.parseSunlightRequest('sunlight 9/10'),
    { action: 'log', score: 9 });
  assert.equal(sunlight.weekAverage(sunlight.logSunlight(dir, 10)), 10);
});
