'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const discovery = require('./dsai-discovery');

test('discovery log scores (v504)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-discovery-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(discovery.parseDiscoveryRequest('discovery 9/10'),
    { action: 'log', score: 9 });
  assert.equal(discovery.weekAverage(discovery.logDiscovery(dir, 10)), 10);
});
