'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const homesickness = require('./dsai-homesickness');

test('homesickness log scores (v445)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-homesickness-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(homesickness.parseHomesicknessRequest('homesickness 9/10'),
    { action: 'log', score: 9 });
  assert.equal(homesickness.weekAverage(homesickness.logHomesickness(dir, 10)), 10);
});
