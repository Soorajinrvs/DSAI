'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const elegance = require('./dsai-elegance');

test('elegance log scores (v575)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-elegance-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(elegance.parseEleganceRequest('elegance 9/10'),
    { action: 'log', score: 9 });
  assert.equal(elegance.weekAverage(elegance.logElegance(dir, 10)), 10);
});
