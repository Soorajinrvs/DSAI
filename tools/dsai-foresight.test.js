'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const foresight = require('./dsai-foresight');

test('foresight log scores (v468)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-foresight-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(foresight.parseForesightRequest('foresight 9/10'),
    { action: 'log', score: 9 });
  assert.equal(foresight.weekAverage(foresight.logForesight(dir, 10)), 10);
});
