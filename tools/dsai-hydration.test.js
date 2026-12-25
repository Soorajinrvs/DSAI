'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const hydration = require('./dsai-hydration');

test('hydration log scores (v330)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-hydration-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(hydration.parseHydrationRequest('hydration 9/10'),
    { action: 'log', score: 9 });
  assert.equal(hydration.weekAverage(hydration.logHydration(dir, 10)), 10);
});
