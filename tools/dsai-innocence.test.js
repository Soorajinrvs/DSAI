'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const innocence = require('./dsai-innocence');

test('innocence log scores (v485)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-innocence-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(innocence.parseInnocenceRequest('innocence 9/10'),
    { action: 'log', score: 9 });
  assert.equal(innocence.weekAverage(innocence.logInnocence(dir, 10)), 10);
});
