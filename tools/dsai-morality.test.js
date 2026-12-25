'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const morality = require('./dsai-morality');

test('morality log scores (v489)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-morality-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(morality.parseMoralityRequest('morality 9/10'),
    { action: 'log', score: 9 });
  assert.equal(morality.weekAverage(morality.logMorality(dir, 10)), 10);
});
