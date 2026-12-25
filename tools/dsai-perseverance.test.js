'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const perseverance = require('./dsai-perseverance');

test('perseverance log scores (v323)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-perseverance-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(perseverance.parsePerseveranceRequest('perseverance 9/10'),
    { action: 'log', score: 9 });
  assert.equal(perseverance.weekAverage(perseverance.logPerseverance(dir, 10)), 10);
});
