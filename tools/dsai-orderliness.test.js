'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const orderliness = require('./dsai-orderliness');

test('orderliness log scores (v553)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-orderliness-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(orderliness.parseOrderlinessRequest('orderliness 9/10'),
    { action: 'log', score: 9 });
  assert.equal(orderliness.weekAverage(orderliness.logOrderliness(dir, 10)), 10);
});
