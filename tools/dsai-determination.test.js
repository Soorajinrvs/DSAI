'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const determination = require('./dsai-determination');

test('determination log scores (v322)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-determination-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(determination.parseDeterminationRequest('determination 9/10'),
    { action: 'log', score: 9 });
  assert.equal(determination.weekAverage(determination.logDetermination(dir, 10)), 10);
});
