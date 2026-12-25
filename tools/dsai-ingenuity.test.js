'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const ingenuity = require('./dsai-ingenuity');

test('ingenuity log scores (v517)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-ingenuity-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(ingenuity.parseIngenuityRequest('ingenuity 9/10'),
    { action: 'log', score: 9 });
  assert.equal(ingenuity.weekAverage(ingenuity.logIngenuity(dir, 10)), 10);
});
