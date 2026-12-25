'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const nurture = require('./dsai-nurture');

test('nurture log scores (v429)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-nurture-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(nurture.parseNurtureRequest('nurture 9/10'),
    { action: 'log', score: 9 });
  assert.equal(nurture.weekAverage(nurture.logNurture(dir, 10)), 10);
});
