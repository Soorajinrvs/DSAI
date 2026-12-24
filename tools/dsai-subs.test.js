'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const subs = require('./dsai-subs');

test('subscriptions total monthly and yearly (v122)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-subs-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(subs.parseSubsRequest('add subscription Music $12.99/month'),
    { action: 'add', name: 'Music', monthly: 12.99 });
  subs.addSub(dir, 'Music', 12.99);
  const list = subs.addSub(dir, 'Cloud', 7.01);
  assert.match(subs.formatSubs(list), /\$20\.00\/month/);
});
