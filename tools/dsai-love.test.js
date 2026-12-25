'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const love = require('./dsai-love');

test('love log scores (v247)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-love-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(love.parseLoveRequest('love 10/10'),
    { action: 'log', score: 10 });
  assert.equal(love.weekAverage(love.logLove(dir, 10)), 10);
});
