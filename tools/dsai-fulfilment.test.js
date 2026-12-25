'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const fulfilment = require('./dsai-fulfilment');

test('fulfilment log scores (v357)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-fulfilment-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(fulfilment.parseFulfilmentRequest('fulfilment 9/10'),
    { action: 'log', score: 9 });
  assert.equal(fulfilment.weekAverage(fulfilment.logFulfilment(dir, 10)), 10);
});
