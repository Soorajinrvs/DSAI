'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const satisfaction = require('./dsai-satisfaction');

test('satisfaction log scores (v356)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-satisfaction-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(satisfaction.parseSatisfactionRequest('satisfaction 9/10'),
    { action: 'log', score: 9 });
  assert.equal(satisfaction.weekAverage(satisfaction.logSatisfaction(dir, 10)), 10);
});
