'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const exploration = require('./dsai-exploration');

test('exploration log scores (v503)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-exploration-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(exploration.parseExplorationRequest('exploration 9/10'),
    { action: 'log', score: 9 });
  assert.equal(exploration.weekAverage(exploration.logExploration(dir, 10)), 10);
});
