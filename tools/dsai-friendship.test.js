'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const friendship = require('./dsai-friendship');

test('friendship log scores (v344)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-friendship-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(friendship.parseFriendshipRequest('friendship 9/10'),
    { action: 'log', score: 9 });
  assert.equal(friendship.weekAverage(friendship.logFriendship(dir, 10)), 10);
});
