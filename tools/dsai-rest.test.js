'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const rest = require('./dsai-rest');

test('rest log scores (v331)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-rest-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(rest.parseRestRequest('rest 9/10'),
    { action: 'log', score: 9 });
  assert.equal(rest.weekAverage(rest.logRest(dir, 10)), 10);
});
