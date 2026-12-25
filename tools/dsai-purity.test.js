'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const purity = require('./dsai-purity');

test('purity log scores (v484)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-purity-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(purity.parsePurityRequest('purity 9/10'),
    { action: 'log', score: 9 });
  assert.equal(purity.weekAverage(purity.logPurity(dir, 10)), 10);
});
