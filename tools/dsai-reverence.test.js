'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const reverence = require('./dsai-reverence');

test('reverence log scores (v480)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-reverence-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(reverence.parseReverenceRequest('reverence 9/10'),
    { action: 'log', score: 9 });
  assert.equal(reverence.weekAverage(reverence.logReverence(dir, 10)), 10);
});
