'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const carefulness = require('./dsai-carefulness');

test('carefulness log scores (v543)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-carefulness-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(carefulness.parseCarefulnessRequest('carefulness 9/10'),
    { action: 'log', score: 9 });
  assert.equal(carefulness.weekAverage(carefulness.logCarefulness(dir, 10)), 10);
});
