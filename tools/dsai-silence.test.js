'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const silence = require('./dsai-silence');

test('silence log scores (v271)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-silence-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(silence.parseSilenceRequest('silence 9/10'),
    { action: 'log', score: 9 });
  assert.equal(silence.weekAverage(silence.logSilence(dir, 10)), 10);
});
