'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const cheerfulness = require('./dsai-cheerfulness');

test('cheerfulness log scores (v525)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-cheerfulness-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(cheerfulness.parseCheerfulnessRequest('cheerfulness 9/10'),
    { action: 'log', score: 9 });
  assert.equal(cheerfulness.weekAverage(cheerfulness.logCheerfulness(dir, 10)), 10);
});
