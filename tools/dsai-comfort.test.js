'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const comfort = require('./dsai-comfort');

test('comfort log scores (v361)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-comfort-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(comfort.parseComfortRequest('comfort 9/10'),
    { action: 'log', score: 9 });
  assert.equal(comfort.weekAverage(comfort.logComfort(dir, 10)), 10);
});
