'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const planning = require('./dsai-planning');

test('planning log scores (v466)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-planning-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(planning.parsePlanningRequest('planning 9/10'),
    { action: 'log', score: 9 });
  assert.equal(planning.weekAverage(planning.logPlanning(dir, 10)), 10);
});
