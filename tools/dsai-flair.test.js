'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const flair = require('./dsai-flair');

test('flair log scores (v573)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-flair-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(flair.parseFlairRequest('flair 9/10'),
    { action: 'log', score: 9 });
  assert.equal(flair.weekAverage(flair.logFlair(dir, 10)), 10);
});
