'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const teamwork = require('./dsai-teamwork');

test('teamwork log scores (v333)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-teamwork-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(teamwork.parseTeamworkRequest('teamwork 9/10'),
    { action: 'log', score: 9 });
  assert.equal(teamwork.weekAverage(teamwork.logTeamwork(dir, 10)), 10);
});
