'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const appetite = require('./dsai-appetite');

test('appetite log scores (v218)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-appetite-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(appetite.parseAppetiteRequest('appetite 7/10'),
    { action: 'log', score: 7 });
  assert.equal(appetite.weekAverage(appetite.logAppetite(dir, 6)), 6);
});
