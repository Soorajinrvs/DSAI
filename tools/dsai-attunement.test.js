'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const attunement = require('./dsai-attunement');

test('attunement log scores (v594)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-attunement-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(attunement.parseAttunementRequest('attunement 9/10'),
    { action: 'log', score: 9 });
  assert.equal(attunement.weekAverage(attunement.logAttunement(dir, 10)), 10);
});
