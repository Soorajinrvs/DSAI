'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const splendour = require('./dsai-splendour');

test('splendour log scores (v668)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-splendour-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(splendour.parseSplendourRequest('splendour 9/10'),
    { action: 'log', score: 9 });
  assert.equal(splendour.weekAverage(splendour.logSplendour(dir, 10)), 10);
});
