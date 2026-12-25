'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const sacredness = require('./dsai-sacredness');

test('sacredness log scores (v481)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-sacredness-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(sacredness.parseSacrednessRequest('sacredness 9/10'),
    { action: 'log', score: 9 });
  assert.equal(sacredness.weekAverage(sacredness.logSacredness(dir, 10)), 10);
});
