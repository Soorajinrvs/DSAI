'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const motivation = require('./dsai-motivation');

test('motivation log scores (v207)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-motivation-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(motivation.parseMotivationRequest('motivation 8/10'),
    { action: 'log', score: 8 });
  assert.equal(
    motivation.weekAverage(motivation.logMotivation(dir, 9)), 9);
});
