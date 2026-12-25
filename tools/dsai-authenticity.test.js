'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const authenticity = require('./dsai-authenticity');

test('authenticity log scores (v367)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-authenticity-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(authenticity.parseAuthenticityRequest('authenticity 9/10'),
    { action: 'log', score: 9 });
  assert.equal(authenticity.weekAverage(authenticity.logAuthenticity(dir, 10)), 10);
});
