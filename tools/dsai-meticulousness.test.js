'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const meticulousness = require('./dsai-meticulousness');

test('meticulousness log scores (v548)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-meticulousness-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(meticulousness.parseMeticulousnessRequest('meticulousness 9/10'),
    { action: 'log', score: 9 });
  assert.equal(meticulousness.weekAverage(meticulousness.logMeticulousness(dir, 10)), 10);
});
