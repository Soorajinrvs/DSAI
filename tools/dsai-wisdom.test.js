'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const wisdom = require('./dsai-wisdom');

test('wisdom log scores (v256)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-wisdom-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(wisdom.parseWisdomRequest('wisdom 8/10'),
    { action: 'log', score: 8 });
  assert.equal(wisdom.weekAverage(wisdom.logWisdom(dir, 9)), 9);
});
