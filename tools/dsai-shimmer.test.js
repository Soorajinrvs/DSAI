'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const shimmer = require('./dsai-shimmer');

test('shimmer log scores (v673)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-shimmer-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(shimmer.parseShimmerRequest('shimmer 9/10'),
    { action: 'log', score: 9 });
  assert.equal(shimmer.weekAverage(shimmer.logShimmer(dir, 10)), 10);
});
