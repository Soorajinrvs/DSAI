'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const willingness = require('./dsai-willingness');

test('willingness log scores (v539)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-willingness-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(willingness.parseWillingnessRequest('willingness 9/10'),
    { action: 'log', score: 9 });
  assert.equal(willingness.weekAverage(willingness.logWillingness(dir, 10)), 10);
});
