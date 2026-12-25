'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const twilight = require('./dsai-twilight');

test('twilight log scores (v637)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-twilight-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(twilight.parseTwilightRequest('twilight 9/10'),
    { action: 'log', score: 9 });
  assert.equal(twilight.weekAverage(twilight.logTwilight(dir, 10)), 10);
});
