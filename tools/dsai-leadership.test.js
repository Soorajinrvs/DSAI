'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const leadership = require('./dsai-leadership');

test('leadership log scores (v334)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-leadership-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(leadership.parseLeadershipRequest('leadership 9/10'),
    { action: 'log', score: 9 });
  assert.equal(leadership.weekAverage(leadership.logLeadership(dir, 10)), 10);
});
