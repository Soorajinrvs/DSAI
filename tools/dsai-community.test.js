'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const community = require('./dsai-community');

test('community log scores (v383)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-community-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(community.parseCommunityRequest('community 9/10'),
    { action: 'log', score: 9 });
  assert.equal(community.weekAverage(community.logCommunity(dir, 10)), 10);
});
