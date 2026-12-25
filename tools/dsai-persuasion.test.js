'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const persuasion = require('./dsai-persuasion');

test('persuasion log scores (v585)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-persuasion-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(persuasion.parsePersuasionRequest('persuasion 9/10'),
    { action: 'log', score: 9 });
  assert.equal(persuasion.weekAverage(persuasion.logPersuasion(dir, 10)), 10);
});
