'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const poise = require('./dsai-poise');

test('poise log scores (v577)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-poise-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(poise.parsePoiseRequest('poise 9/10'),
    { action: 'log', score: 9 });
  assert.equal(poise.weekAverage(poise.logPoise(dir, 10)), 10);
});
