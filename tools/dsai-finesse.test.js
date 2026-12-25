'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const finesse = require('./dsai-finesse');

test('finesse log scores (v589)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-finesse-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(finesse.parseFinesseRequest('finesse 9/10'),
    { action: 'log', score: 9 });
  assert.equal(finesse.weekAverage(finesse.logFinesse(dir, 10)), 10);
});
