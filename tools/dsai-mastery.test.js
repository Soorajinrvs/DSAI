'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const mastery = require('./dsai-mastery');

test('mastery log scores (v409)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-mastery-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(mastery.parseMasteryRequest('mastery 9/10'),
    { action: 'log', score: 9 });
  assert.equal(mastery.weekAverage(mastery.logMastery(dir, 10)), 10);
});
