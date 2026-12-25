'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const thankfulness = require('./dsai-thankfulness');

test('thankfulness log scores (v354)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-thankfulness-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(thankfulness.parseThankfulnessRequest('thankfulness 9/10'),
    { action: 'log', score: 9 });
  assert.equal(thankfulness.weekAverage(thankfulness.logThankfulness(dir, 10)), 10);
});
