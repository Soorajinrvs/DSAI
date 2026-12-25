'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const kinship = require('./dsai-kinship');

test('kinship log scores (v605)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-kinship-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(kinship.parseKinshipRequest('kinship 9/10'),
    { action: 'log', score: 9 });
  assert.equal(kinship.weekAverage(kinship.logKinship(dir, 10)), 10);
});
