'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const ease = require('./dsai-ease');

test('ease log scores (v362)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-ease-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(ease.parseEaseRequest('ease 9/10'),
    { action: 'log', score: 9 });
  assert.equal(ease.weekAverage(ease.logEase(dir, 10)), 10);
});
