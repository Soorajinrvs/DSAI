'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const nobility = require('./dsai-nobility');

test('nobility log scores (v493)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-nobility-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(nobility.parseNobilityRequest('nobility 9/10'),
    { action: 'log', score: 9 });
  assert.equal(nobility.weekAverage(nobility.logNobility(dir, 10)), 10);
});
