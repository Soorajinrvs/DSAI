'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const virtue = require('./dsai-virtue');

test('virtue log scores (v486)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-virtue-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(virtue.parseVirtueRequest('virtue 9/10'),
    { action: 'log', score: 9 });
  assert.equal(virtue.weekAverage(virtue.logVirtue(dir, 10)), 10);
});
